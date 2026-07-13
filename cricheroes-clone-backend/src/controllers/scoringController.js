const Match = require('../models/Match');
const Delivery = require('../models/Delivery');
const Team = require('../models/Team');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');
const scoringEngine = require('../services/scoringEngine');
const { deriveAutomaticResult } = require('./matchController');
const { finalizeMatchStats } = require('../services/statsAggregator');
const { notifyUsers } = require('../services/notificationService');

const isAssignedScorerOrAdmin = (match, user) =>
  user.role === 'admin' || (match.scorer && match.scorer.toString() === user._id.toString());

const currentInningsKey = (match) => (match.currentInnings === 2 ? 'innings2' : 'innings1');

const emitToMatch = (matchId, event, payload) => {
  try {
    const { getIO } = require('../config/socket');
    getIO().to(`match:${matchId}`).emit(event, payload);
  } catch (err) {
    /* Socket.IO not initialized (e.g. tests) — safe to skip. */
  }
};

// PUT /api/matches/:id/batsmen
const setBatsmen = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!isAssignedScorerOrAdmin(match, req.user)) {
    return next(new AppError('Only the assigned scorer or an admin can set the batsmen.', 403));
  }
  if (!['Live', 'InningsBreak'].includes(match.status)) {
    return next(new AppError(`Cannot set batsmen while match status is "${match.status}".`, 400));
  }

  const { striker, nonStriker } = req.body;
  if (striker === nonStriker) {
    return next(new AppError('striker and nonStriker must be different players.', 400));
  }

  // Transition out of the innings break into the second innings on the
  // scorer's first action for the new innings.
  if (match.status === 'InningsBreak') {
    match.status = 'Live';
    match.currentInnings = 2;
  }

  const inningsKey = currentInningsKey(match);
  const battingTeamId = match[inningsKey].battingTeam;
  const battingTeam = battingTeamId?.toString() === match.teamA.toString() ? 'teamA' : 'teamB';
  const roster = (match.squads[battingTeam] || []).map((p) => p.toString());

  if (!roster.includes(striker) || !roster.includes(nonStriker)) {
    return next(new AppError('Both batsmen must be part of the batting team\'s playing XI.', 400));
  }

  match[inningsKey].strikerId = striker;
  match[inningsKey].nonStrikerId = nonStriker;
  await match.save();

  emitToMatch(match._id, 'ball:update', { matchState: match });
  return ok(res, { match });
});

// PUT /api/matches/:id/bowler
const setBowler = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!isAssignedScorerOrAdmin(match, req.user)) {
    return next(new AppError('Only the assigned scorer or an admin can set the bowler.', 403));
  }
  if (match.status !== 'Live') {
    return next(new AppError('Match must be Live to set the bowler.', 400));
  }

  const { bowlerId } = req.body;
  const inningsKey = currentInningsKey(match);
  const innings = match[inningsKey];

  if (innings.previousBowlerId && innings.previousBowlerId.toString() === bowlerId) {
    return next(new AppError('The same bowler cannot bowl two consecutive overs.', 400));
  }

  const bowlingTeamId = innings.bowlingTeam;
  const bowlingTeam = bowlingTeamId?.toString() === match.teamA.toString() ? 'teamA' : 'teamB';
  const roster = (match.squads[bowlingTeam] || []).map((p) => p.toString());
  if (!roster.includes(bowlerId)) {
    return next(new AppError('Bowler must be part of the bowling team\'s playing XI.', 400));
  }

  innings.currentBowlerId = bowlerId;
  await match.save();

  emitToMatch(match._id, 'ball:update', { matchState: match });
  return ok(res, { match });
});

// POST /api/matches/:id/deliveries
const recordDelivery = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!isAssignedScorerOrAdmin(match, req.user)) {
    return next(new AppError('Only the assigned scorer or an admin may post deliveries for this match.', 403));
  }
  if (match.status !== 'Live') {
    return next(new AppError('Match must be Live to record a delivery.', 400));
  }

  const inningsNumber = match.currentInnings;
  const inningsKey = currentInningsKey(match);

  const strikerBefore = match[inningsKey].strikerId;
  const bowlerBefore = match[inningsKey].currentBowlerId;

  const { delivery, match: updatedMatch, events } = await scoringEngine.recordDelivery(
    match,
    inningsKey,
    inningsNumber,
    req.body,
    req.user._id
  );

  const milestones = [];
  if (strikerBefore) {
    const postRuns = await Delivery.aggregate([
      { $match: { match: match._id, innings: inningsNumber, striker: strikerBefore, isUndone: false } },
      { $group: { _id: null, runs: { $sum: '$runsOffBat' } } },
    ]);
    const post = postRuns[0]?.runs || 0;
    const pre = post - delivery.runsOffBat;
    if (pre < 100 && post >= 100) milestones.push({ playerId: strikerBefore, milestoneType: 'hundred' });
    else if (pre < 50 && post >= 50) milestones.push({ playerId: strikerBefore, milestoneType: 'fifty' });
  }
  if (bowlerBefore) {
    const postWkts = await Delivery.aggregate([
      {
        $match: {
          match: match._id,
          innings: inningsNumber,
          bowler: bowlerBefore,
          isWicket: true,
          dismissalType: { $ne: 'RunOut' },
          isUndone: false,
        },
      },
      { $count: 'wickets' },
    ]);
    const post = postWkts[0]?.wickets || 0;
    const pre = post - (delivery.isWicket && delivery.dismissalType !== 'RunOut' ? 1 : 0);
    if (pre < 5 && post >= 5) milestones.push({ playerId: bowlerBefore, milestoneType: 'five-wicket-haul' });
  }

  // Handle innings/match-level transitions triggered by this ball.
  if (events.inningsComplete) {
    if (inningsNumber === 1) {
      updatedMatch.status = 'InningsBreak';
      const inn2 = updatedMatch.innings2;
      inn2.battingTeam = updatedMatch.innings1.bowlingTeam;
      inn2.bowlingTeam = updatedMatch.innings1.battingTeam;
      inn2.target = updatedMatch.innings1.score + 1;
      emitToMatch(match._id, 'innings:complete', {
        inningsSummary: { innings: 1, score: updatedMatch.innings1.score, wickets: updatedMatch.innings1.wickets },
      });
    } else {
      const autoResult = deriveAutomaticResult(updatedMatch);
      if (autoResult) {
        updatedMatch.result = { ...updatedMatch.result, ...autoResult };
        updatedMatch.status = 'Completed';
      } else {
        updatedMatch.status = 'InningsBreak'; // awaiting manual result entry (e.g. ambiguous/abandoned)
      }
      emitToMatch(match._id, 'innings:complete', {
        inningsSummary: { innings: 2, score: updatedMatch.innings2.score, wickets: updatedMatch.innings2.wickets },
      });
    }
  }

  await updatedMatch.save();

  if (updatedMatch.status === 'Completed' && !updatedMatch.statsFinalized) {
    await finalizeMatchStats(updatedMatch);
    emitToMatch(match._id, 'match:complete', { result: updatedMatch.result });
  }

  for (const m of milestones) {
    emitToMatch(match._id, 'milestone:reached', m);
  }

  emitToMatch(match._id, 'ball:update', { matchState: updatedMatch, lastDelivery: delivery });
  if (events.overComplete) {
    emitToMatch(match._id, 'over:complete', { matchState: updatedMatch });
  }

  return ok(res, { delivery, matchState: updatedMatch });
});

// DELETE /api/matches/:id/deliveries/last
const undoLastDelivery = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id);
  if (!match) return next(new AppError('Match not found.', 404));
  if (!isAssignedScorerOrAdmin(match, req.user)) {
    return next(new AppError('Only the assigned scorer or an admin may undo a delivery.', 403));
  }

  const inningsKey = currentInningsKey(match);
  const { match: updatedMatch } = await scoringEngine.undoLastDelivery(match, inningsKey, match.currentInnings);
  await updatedMatch.save();

  emitToMatch(match._id, 'ball:update', { matchState: updatedMatch, undone: true });
  return ok(res, { matchState: updatedMatch });
});

// GET /api/matches/:id/live
const getLiveState = catchAsync(async (req, res, next) => {
  const match = await Match.findById(req.params.id)
    .populate('teamA teamB', 'name shortCode logoUrl')
    .populate('innings1.strikerId innings1.nonStrikerId innings1.currentBowlerId')
    .populate('innings2.strikerId innings2.nonStrikerId innings2.currentBowlerId');
  if (!match) return next(new AppError('Match not found.', 404));

  return ok(res, {
    matchState: {
      status: match.status,
      currentInnings: match.currentInnings,
      teamA: match.teamA,
      teamB: match.teamB,
      innings1: match.innings1,
      innings2: match.innings2,
      result: match.result,
    },
  });
});

module.exports = {
  setBatsmen,
  setBowler,
  recordDelivery,
  undoLastDelivery,
  getLiveState,
};
