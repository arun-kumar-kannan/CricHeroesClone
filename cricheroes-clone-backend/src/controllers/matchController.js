const Match = require('../models/Match');
const Team = require('../models/Team');
const AuditLog = require('../models/AuditLog');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok, created } = require('../utils/apiResponse');
const { finalizeMatchStats } = require('../services/statsAggregator');
const { notifyUsers } = require('../services/notificationService');

const canManageMatch = (match, user) =>
  user.role === 'admin' ||
  (match.scorer && match.scorer.toString() === user._id.toString()) ||
  (match.tournament && user.role === 'organizer');

/**
 * Works out a result automatically once both innings are complete, when it's
 * unambiguous from the score (a chase succeeding/failing, or a tie). Left
 * `null` when the organizer/scorer still needs to enter it manually
 * (e.g. an abandoned match).
 */
const deriveAutomaticResult = (match) => {
  const { innings1, innings2 } = match;
  if (!innings1.isComplete || !innings2.isComplete) return null;

  if (innings2.score > innings1.score) {
    const battingSquadSize =
      innings2.battingTeam?.toString() === match.teamA.toString()
        ? match.squads.teamA.length
        : match.squads.teamB.length;
    const wicketsInHand = Math.max(0, battingSquadSize - 1 - innings2.wickets);
    return {
      winner: innings2.battingTeam,
      margin: `${wicketsInHand} wicket${wicketsInHand === 1 ? '' : 's'}`,
      isTie: false,
      isNoResult: false,
    };
  }
  if (innings2.score < innings1.score) {
    const runMargin = innings1.score - innings2.score;
    return {
      winner: innings1.battingTeam,
      margin: `${runMargin} run${runMargin === 1 ? '' : 's'}`,
      isTie: false,
      isNoResult: false,
    };
  }
  return { winner: null, margin: 'Match tied', isTie: true, isNoResult: false };
};

// POST /api/matches
const createMatch = catchAsync(async (req, res, next) => {
  const { teamA, teamB, venue, scheduledAt, oversPerInnings, tournament } = req.body;
  if (teamA === teamB) {
    return next(new AppError('teamA and teamB must be different teams.', 400));
  }
  const teams = await Team.find({ _id: { $in: [teamA, teamB] } });
  if (teams.length !== 2) return next(new AppError('One or both teams were not found.', 404));

  const match = await Match.create({
    teamA,
    teamB,
    venue,
    scheduledAt,
    oversPerInnings: oversPerInnings || 20,
    tournament: tournament || null,
  });

  return created(res, { match });
});

// GET /api/matches/:id
const getMatch = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id)
    .populate('teamA teamB', 'name shortCode logoUrl')
    .populate('tournament', 'name format oversPerInnings')
    .populate('scorer umpires', 'name')
    .populate('squads.teamA squads.teamB', 'jerseyNumber user')
    .populate('result.winner', 'name shortCode')
    .populate('result.manOfTheMatch');
  if (!match) return next(new AppError('Match not found.', 404));
  return ok(res, { match });
});

// PUT /api/matches/:id
const updateMatch = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!canManageMatch(match, req.user)) {
    return next(new AppError('You do not have permission to update this match.', 403));
  }

  const { venue, scheduledAt, scorer, umpires } = req.body;
  if (venue !== undefined) match.venue = venue;
  if (scheduledAt !== undefined) match.scheduledAt = scheduledAt;
  if (scorer !== undefined) match.scorer = scorer;
  if (umpires !== undefined) match.umpires = umpires;
  await match.save();

  return ok(res, { match });
});

// PUT /api/matches/:id/toss
const setToss = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!canManageMatch(match, req.user)) {
    return next(new AppError('Only the assigned scorer or an admin can enter the toss.', 403));
  }

  const { winnerTeamId, decision } = req.body;
  if (![match.teamA.toString(), match.teamB.toString()].includes(winnerTeamId)) {
    return next(new AppError('winnerTeamId must be one of the two teams in this match.', 400));
  }

  match.toss = { winner: winnerTeamId, decision };
  match.status = 'Toss';
  await match.save();

  return ok(res, { match });
});

// PUT /api/matches/:id/squad
const setSquad = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!canManageMatch(match, req.user)) {
    return next(new AppError('You do not have permission to set the squad.', 403));
  }

  const { teamId, playingXI } = req.body;
  const isTeamA = teamId === match.teamA.toString();
  const isTeamB = teamId === match.teamB.toString();
  if (!isTeamA && !isTeamB) {
    return next(new AppError('teamId must be one of the two teams in this match.', 400));
  }

  const team = await Team.findById(teamId);
  if (!team) return next(new AppError('Team not found.', 404));

  const rosterIds = team.players.map((p) => p.toString());
  const invalid = playingXI.filter((pid) => !rosterIds.includes(pid));
  if (invalid.length) {
    return next(new AppError('playingXI must only contain players registered on the team roster.', 400));
  }

  const expectedSize = 11; // could be sourced from tournament.minSquadSize if desired
  if (playingXI.length !== expectedSize) {
    return next(new AppError(`playingXI must contain exactly ${expectedSize} players.`, 400));
  }

  if (isTeamA) match.squads.teamA = playingXI;
  else match.squads.teamB = playingXI;

  await match.save();
  return ok(res, { match });
});

// PUT /api/matches/:id/start
const startMatch = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!canManageMatch(match, req.user)) {
    return next(new AppError('Only the assigned scorer or an admin can start the match.', 403));
  }

  if (!match.toss.winner || !match.toss.decision) {
    return next(new AppError('Enter the toss result before starting the match.', 400));
  }
  if (!match.squads.teamA.length || !match.squads.teamB.length) {
    return next(new AppError('Match cannot start without both squads submitted.', 400));
  }
  if (match.status !== 'Toss') {
    return next(new AppError(`Match cannot be started from status "${match.status}".`, 400));
  }

  const battingFirst =
    match.toss.decision === 'Bat'
      ? match.toss.winner
      : match.teamA.toString() === match.toss.winner.toString()
      ? match.teamB
      : match.teamA;
  const bowlingFirst = battingFirst.toString() === match.teamA.toString() ? match.teamB : match.teamA;

  match.innings1.battingTeam = battingFirst;
  match.innings1.bowlingTeam = bowlingFirst;
  match.currentInnings = 1;
  match.status = 'Live';
  await match.save();

  return ok(res, { match });
});

// PUT /api/matches/:id/result
const setResult = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!canManageMatch(match, req.user)) {
    return next(new AppError('You do not have permission to finalize this match result.', 403));
  }

  const wasAlreadyFinalized = match.statsFinalized;
  const { winnerTeamId, margin, manOfTheMatch, isTie, isNoResult } = req.body;

  match.result = {
    winner: isNoResult ? null : isTie ? null : winnerTeamId || match.result.winner,
    margin: margin ?? match.result.margin,
    manOfTheMatch: manOfTheMatch ?? match.result.manOfTheMatch,
    isTie: Boolean(isTie),
    isNoResult: Boolean(isNoResult),
  };
  match.status = 'Completed';
  await match.save();

  await finalizeMatchStats(match);

  if (wasAlreadyFinalized) {
    await AuditLog.create({
      actor: req.user._id,
      action: 'MATCH_RESULT_CORRECTED',
      targetType: 'Match',
      targetId: match._id,
      metadata: { newResult: match.result },
    });
  }

  try {
    const { getIO } = require('../config/socket');
    getIO().to(`match:${match._id}`).emit('match:complete', { result: match.result });
  } catch (err) {
    /* Socket.IO not initialized — safe to ignore outside a running server. */
  }

  await notifyUsers([match.scorer].filter(Boolean), {
    type: 'FixtureUpdated',
    message: 'Match result has been finalized.',
    entityType: 'Match',
    entityId: match._id,
  });

  return ok(res, { match });
});

// GET /api/matches?tournament=&status=
const listMatches = catchAsync(async (req, res) => {
  const { tournament, status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (tournament) filter.tournament = tournament;
  if (status) filter.status = status;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, parseInt(limit, 10) || 20);

  const [matches, total] = await Promise.all([
    Match.find(filter)
      .sort({ scheduledAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('teamA teamB', 'name shortCode logoUrl')
      .populate('tournament', 'name'),
    Match.countDocuments(filter),
  ]);

  return ok(res, { matches, total, page: pageNum, limit: limitNum });
});

module.exports = {
  createMatch,
  getMatch,
  updateMatch,
  setToss,
  setSquad,
  startMatch,
  setResult,
  listMatches,
  deriveAutomaticResult,
  canManageMatch,
};
