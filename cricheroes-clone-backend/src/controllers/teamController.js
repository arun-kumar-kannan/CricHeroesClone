const mongoose = require('mongoose');
const Team = require('../models/Team');
const Player = require('../models/Player');
const TeamJoinRequest = require('../models/TeamJoinRequest');
const TeamStats = require('../models/TeamStats');
const Match = require('../models/Match');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok, created } = require('../utils/apiResponse');
const { notifyUser } = require('../services/notificationService');

const TEAM_ROSTER_HARD_CAP = 30; // sanity ceiling on a club's overall roster (separate from a per-tournament playing-squad cap)

const isManagerOrAdmin = (team, user) =>
  user.role === 'admin' || team.manager.toString() === user._id.toString();

// POST /api/teams
const createTeam = catchAsync(async (req, res) => {
  const { name, shortCode, homeGround } = req.body;
  const team = await Team.create({
    name,
    shortCode: shortCode.toUpperCase(),
    homeGround,
    manager: req.user._id,
  });
  return created(res, { team });
});

// GET /api/teams/:id
const getTeam = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id)
    .populate('manager', 'name email')
    .populate({
      path: 'players',
      populate: { path: 'user', select: 'name profilePhotoUrl' },
    })
    .populate('captain viceCaptain');
  if (!team) return next(new AppError('Team not found.', 404));
  return ok(res, { team });
});

// PUT /api/teams/:id
const updateTeam = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));
  if (!isManagerOrAdmin(team, req.user)) {
    return next(new AppError('Only the team manager or an admin can update this team.', 403));
  }

  const { name, homeGround } = req.body;
  if (name !== undefined) team.name = name;
  if (homeGround !== undefined) team.homeGround = homeGround;
  await team.save();

  return ok(res, { team });
});

// DELETE /api/teams/:id
const deleteTeam = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));
  if (!isManagerOrAdmin(team, req.user)) {
    return next(new AppError('Only the team manager or an admin can delete this team.', 403));
  }
  await team.deleteOne();
  return ok(res, { message: 'Team deleted.' });
});

// POST /api/teams/:id/logo
const uploadTeamLogo = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));
  if (!isManagerOrAdmin(team, req.user)) {
    return next(new AppError('Only the team manager or an admin can update the logo.', 403));
  }
  if (!req.file) return next(new AppError('No logo file was uploaded.', 400));

  team.logoUrl = req.file.path || req.file.secure_url;
  await team.save();
  return ok(res, { logoUrl: team.logoUrl });
});

// POST /api/teams/:id/players  — direct add (manager already knows/has the player's consent, e.g. offline)
const addPlayer = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));
  if (!isManagerOrAdmin(team, req.user)) {
    return next(new AppError('Only the team manager or an admin can add players.', 403));
  }

  const { playerId } = req.body;
  const player = await Player.findById(playerId);
  if (!player) return next(new AppError('Player not found.', 404));

  if (team.players.some((p) => p.toString() === playerId)) {
    return next(new AppError('This player is already on the team.', 409));
  }
  if (team.players.length >= TEAM_ROSTER_HARD_CAP) {
    return next(new AppError(`Team roster cannot exceed ${TEAM_ROSTER_HARD_CAP} players.`, 400));
  }

  team.players.push(player._id);
  player.teams.push(team._id);
  await Promise.all([team.save(), player.save()]);

  await notifyUser({
    userId: player.user,
    type: 'JoinRequestApproved',
    message: `You've been added to ${team.name}.`,
    entityType: 'Team',
    entityId: team._id,
  });

  return ok(res, { team });
});

// DELETE /api/teams/:id/players/:playerId
const removePlayer = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));
  if (!isManagerOrAdmin(team, req.user)) {
    return next(new AppError('Only the team manager or an admin can remove players.', 403));
  }

  const { playerId } = req.params;
  team.players = team.players.filter((p) => p.toString() !== playerId);
  if (team.captain?.toString() === playerId) team.captain = null;
  if (team.viceCaptain?.toString() === playerId) team.viceCaptain = null;
  await team.save();

  await Player.findByIdAndUpdate(playerId, { $pull: { teams: team._id } });

  return ok(res, { team });
});

// PUT /api/teams/:id/captain
const setCaptain = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));
  if (!isManagerOrAdmin(team, req.user)) {
    return next(new AppError('Only the team manager or an admin can set captaincy.', 403));
  }

  const { captainId, viceCaptainId } = req.body;
  if (captainId && viceCaptainId && captainId === viceCaptainId) {
    return next(new AppError('Captain and vice-captain must be different players.', 400));
  }
  const rosterIds = team.players.map((p) => p.toString());
  if (captainId && !rosterIds.includes(captainId)) {
    return next(new AppError('Captain must be a member of the squad.', 400));
  }
  if (viceCaptainId && !rosterIds.includes(viceCaptainId)) {
    return next(new AppError('Vice-captain must be a member of the squad.', 400));
  }

  if (captainId !== undefined) team.captain = captainId || null;
  if (viceCaptainId !== undefined) team.viceCaptain = viceCaptainId || null;
  await team.save();

  return ok(res, { team });
});

// GET /api/teams/:id/stats
const getTeamStats = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));

  let stats = await TeamStats.findOne({ team: team._id }).populate('headToHead.opponent', 'name shortCode');
  if (!stats) stats = await TeamStats.create({ team: team._id });

  return ok(res, { stats });
});

// GET /api/teams/:id/stats/head-to-head/:opponentId
const getHeadToHead = catchAsync(async (req, res, next) => {
  const { id, opponentId } = req.params;
  const stats = await TeamStats.findOne({ team: id });
  const record = stats?.headToHead.find((h) => h.opponent.toString() === opponentId);

  if (!record) {
    // Empty-state, not an error, per SRS 6.13 validation rules.
    return ok(res, { record: { opponent: opponentId, played: 0, won: 0, lost: 0, tied: 0 } });
  }
  return ok(res, { record });
});

// GET /api/teams/:id/fixtures
const getTeamFixtures = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));

  const matches = await Match.find({ $or: [{ teamA: team._id }, { teamB: team._id }] })
    .sort({ scheduledAt: 1 })
    .populate('teamA teamB', 'name shortCode logoUrl')
    .populate('tournament', 'name');

  return ok(res, { fixtures: matches });
});

// POST /api/teams/:id/join-requests  (player-initiated, or manager-initiated invite)
const createJoinRequest = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));

  const { playerId } = req.body;
  const player = await Player.findById(playerId).populate('user', 'name');
  if (!player) return next(new AppError('Player not found.', 404));

  const isManager = team.manager.toString() === req.user._id.toString();
  const isSelfPlayer = player.user._id.toString() === req.user._id.toString();
  if (!isManager && !isSelfPlayer && req.user.role !== 'admin') {
    return next(
      new AppError('Only the player themself or the team manager may create this request.', 403)
    );
  }

  const existing = await TeamJoinRequest.findOne({ team: team._id, player: player._id, status: 'pending' });
  if (existing) {
    return next(new AppError('A pending join request already exists for this player and team.', 409));
  }

  const request = await TeamJoinRequest.create({
    team: team._id,
    player: player._id,
    initiatedBy: isManager ? 'manager' : 'player',
    status: 'pending',
  });

  const notifyTargetUserId = isManager ? player.user._id : team.manager;
  await notifyUser({
    userId: notifyTargetUserId,
    type: 'JoinRequest',
    message: isManager
      ? `${team.name} invited you to join their squad.`
      : `${player.user.name} requested to join ${team.name}.`,
    entityType: 'TeamJoinRequest',
    entityId: request._id,
  });

  return created(res, { request });
});

// PUT /api/teams/:id/join-requests/:reqId
const respondJoinRequest = catchAsync(async (req, res, next) => {
  const team = await Team.findById(req.params.id);
  if (!team) return next(new AppError('Team not found.', 404));

  const request = await TeamJoinRequest.findOne({ _id: req.params.reqId, team: team._id }).populate({
    path: 'player',
    populate: { path: 'user', select: 'name' },
  });
  if (!request) return next(new AppError('Join request not found.', 404));
  if (request.status !== 'pending') {
    return next(new AppError('This join request has already been resolved.', 409));
  }

  const { status } = req.body; // 'approved' | 'rejected'

  // Whoever did NOT initiate the request is the one who must approve it —
  // e.g. a manager's invite is approved by the player, and a player's
  // request is approved by the manager.
  const isManager = team.manager.toString() === req.user._id.toString();
  const isTargetPlayer = request.player.user._id.toString() === req.user._id.toString();
  const canRespond =
    req.user.role === 'admin' ||
    (request.initiatedBy === 'manager' && isTargetPlayer) ||
    (request.initiatedBy === 'player' && isManager);

  if (!canRespond) {
    return next(new AppError('You are not authorized to respond to this join request.', 403));
  }

  request.status = status;
  await request.save();

  if (status === 'approved') {
    if (!team.players.some((p) => p.toString() === request.player._id.toString())) {
      team.players.push(request.player._id);
      await team.save();
    }
    const playerDoc = await Player.findById(request.player._id);
    if (!playerDoc.teams.some((t) => t.toString() === team._id.toString())) {
      playerDoc.teams.push(team._id);
      await playerDoc.save();
    }
  }

  const notifyTargetUserId = isTargetPlayer ? team.manager : request.player.user._id;
  await notifyUser({
    userId: notifyTargetUserId,
    type: status === 'approved' ? 'JoinRequestApproved' : 'JoinRequestRejected',
    message: `Join request for ${request.player.user.name} on ${team.name} was ${status}.`,
    entityType: 'TeamJoinRequest',
    entityId: request._id,
  });

  return ok(res, { request });
});

module.exports = {
  createTeam,
  getTeam,
  updateTeam,
  deleteTeam,
  uploadTeamLogo,
  addPlayer,
  removePlayer,
  setCaptain,
  getTeamStats,
  getHeadToHead,
  getTeamFixtures,
  createJoinRequest,
  respondJoinRequest,
};
