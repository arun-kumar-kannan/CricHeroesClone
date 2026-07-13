const Player = require('../models/Player');
const Team = require('../models/Team');
const Tournament = require('../models/Tournament');
const Match = require('../models/Match');
const TeamJoinRequest = require('../models/TeamJoinRequest');
const TournamentTeam = require('../models/TournamentTeam');
const Notification = require('../models/Notification');
const PlayerStats = require('../models/PlayerStats');
const User = require('../models/User');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');

/**
 * Section 6.2: each dashboard aggregates everything its role needs in one
 * round trip. `req.user.role` must match the requested dashboard, enforced
 * by requireRole([...]) at the route level, mirroring the SRS's own
 * "role in JWT must match the requested dashboard endpoint" rule.
 */

// GET /api/dashboard/player
const getPlayerDashboard = catchAsync(async (req, res, next) => {
  const player = await Player.findOne({ user: req.user._id });
  if (!player) return next(new AppError('Player profile not found for this account.', 404));

  const [upcomingMatches, stats, notifications] = await Promise.all([
    Match.find({
      $or: [{ 'squads.teamA': player._id }, { 'squads.teamB': player._id }],
      status: { $in: ['Scheduled', 'Toss', 'Live'] },
    })
      .sort({ scheduledAt: 1 })
      .limit(5)
      .populate('teamA teamB', 'name shortCode logoUrl'),
    PlayerStats.findOne({ player: player._id }),
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5),
  ]);

  return ok(res, {
    dashboard: {
      player,
      upcomingMatches,
      recentForm: stats?.recentForm?.slice(-5) || [],
      notifications,
    },
  });
});

// GET /api/dashboard/team
const getTeamDashboard = catchAsync(async (req, res) => {
  const teams = await Team.find({ manager: req.user._id }).populate({
    path: 'players',
    populate: { path: 'user', select: 'name profilePhotoUrl' },
  });
  const teamIds = teams.map((t) => t._id);

  const [upcomingFixtures, pendingJoinRequests] = await Promise.all([
    Match.find({ $or: [{ teamA: { $in: teamIds } }, { teamB: { $in: teamIds } }], status: { $ne: 'Completed' } })
      .sort({ scheduledAt: 1 })
      .limit(10)
      .populate('teamA teamB', 'name shortCode logoUrl'),
    TeamJoinRequest.find({ team: { $in: teamIds }, status: 'pending' }).populate({
      path: 'player',
      populate: { path: 'user', select: 'name' },
    }),
  ]);

  return ok(res, { dashboard: { teams, upcomingFixtures, pendingJoinRequests } });
});

// GET /api/dashboard/organizer
const getOrganizerDashboard = catchAsync(async (req, res) => {
  const tournaments = await Tournament.find({ organizer: req.user._id }).sort({ createdAt: -1 });
  const tournamentIds = tournaments.map((t) => t._id);

  const [pendingApprovals, matchesNeedingScorer] = await Promise.all([
    TournamentTeam.find({ tournament: { $in: tournamentIds }, status: 'pending' }).populate(
      'team',
      'name shortCode'
    ),
    Match.find({ tournament: { $in: tournamentIds }, status: 'Scheduled', scorer: null })
      .sort({ scheduledAt: 1 })
      .limit(10)
      .populate('teamA teamB', 'name shortCode'),
  ]);

  return ok(res, {
    dashboard: {
      activeTournaments: tournaments.filter((t) => t.isPublished),
      allTournaments: tournaments,
      pendingApprovals,
      matchesNeedingScorer,
    },
  });
});

// GET /api/dashboard/scorer
const getScorerDashboard = catchAsync(async (req, res) => {
  const assignedMatches = await Match.find({
    scorer: req.user._id,
    status: { $in: ['Scheduled', 'Toss', 'Live', 'InningsBreak'] },
  })
    .sort({ scheduledAt: 1 })
    .populate('teamA teamB', 'name shortCode logoUrl')
    .populate('tournament', 'name');

  return ok(res, { dashboard: { assignedMatches } });
});

// GET /api/dashboard/admin
const getAdminDashboard = catchAsync(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [totalUsers, activeTournaments, matchesToday, openReportsCount] = await Promise.all([
    User.countDocuments(),
    Tournament.countDocuments({ isPublished: true }),
    Match.countDocuments({ scheduledAt: { $gte: startOfToday } }),
    require('../models/Report').countDocuments({ status: 'open' }),
  ]);

  return ok(res, {
    dashboard: { kpis: { totalUsers, activeTournaments, matchesToday, openReportsCount } },
  });
});

module.exports = {
  getPlayerDashboard,
  getTeamDashboard,
  getOrganizerDashboard,
  getScorerDashboard,
  getAdminDashboard,
};
