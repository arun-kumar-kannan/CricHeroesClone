const Player = require('../models/Player');
const User = require('../models/User');
const Team = require('../models/Team');
const Match = require('../models/Match');
const PlayerStats = require('../models/PlayerStats');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');

const PLAYER_POPULATE = { path: 'user', select: 'name email profilePhotoUrl phone role status' };

// GET /api/players/:id
const getPlayer = catchAsync(async (req, res, next) => {
  const player = await Player.findById(req.params.id).populate(PLAYER_POPULATE).populate('teams', 'name shortCode logoUrl');
  if (!player) return next(new AppError('Player not found.', 404));
  return ok(res, { player });
});

// PUT /api/players/:id
const updatePlayer = catchAsync(async (req, res, next) => {
  const player = await Player.findById(req.params.id);
  if (!player) return next(new AppError('Player not found.', 404));

  // Self-or-admin enforced at the route level using the linked user id.
  if (req.user.role !== 'admin' && player.user.toString() !== req.user._id.toString()) {
    return next(new AppError('You can only edit your own player profile.', 403));
  }

  const { battingStyle, bowlingStyle, jerseyNumber, dob, role } = req.body;

  if (jerseyNumber !== undefined && player.teams.length > 0) {
    // Enforce jersey-number uniqueness within each team the player belongs to.
    const teams = await Team.find({ _id: { $in: player.teams } }).populate('players', 'jerseyNumber');
    for (const team of teams) {
      const clash = team.players.find(
        (p) => p._id.toString() !== player._id.toString() && p.jerseyNumber === jerseyNumber
      );
      if (clash) {
        return next(
          new AppError(`Jersey number ${jerseyNumber} is already taken on team ${team.name}.`, 409)
        );
      }
    }
  }

  if (battingStyle !== undefined) player.battingStyle = battingStyle;
  if (bowlingStyle !== undefined) player.bowlingStyle = bowlingStyle;
  if (jerseyNumber !== undefined) player.jerseyNumber = jerseyNumber;
  if (dob !== undefined) player.dob = dob;
  if (role !== undefined) player.role = role;

  await player.save();
  await player.populate(PLAYER_POPULATE);

  return ok(res, { player });
});

// POST /api/players/:id/photo
const uploadPlayerPhoto = catchAsync(async (req, res, next) => {
  const player = await Player.findById(req.params.id);
  if (!player) return next(new AppError('Player not found.', 404));

  if (req.user.role !== 'admin' && player.user.toString() !== req.user._id.toString()) {
    return next(new AppError('You can only edit your own player profile.', 403));
  }

  if (!req.file) return next(new AppError('No photo file was uploaded.', 400));

  const photoUrl = req.file.path || req.file.secure_url;
  await User.findByIdAndUpdate(player.user, { profilePhotoUrl: photoUrl });

  return ok(res, { photoUrl });
});

// GET /api/players/:id/stats
const getPlayerStats = catchAsync(async (req, res, next) => {
  const player = await Player.findById(req.params.id);
  if (!player) return next(new AppError('Player not found.', 404));

  let stats = await PlayerStats.findOne({ player: player._id });
  if (!stats) {
    stats = await PlayerStats.create({ player: player._id });
  }

  return ok(res, { stats });
});

// GET /api/players/:id/matches
const getPlayerMatches = catchAsync(async (req, res, next) => {
  const player = await Player.findById(req.params.id);
  if (!player) return next(new AppError('Player not found.', 404));

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);

  const filter = {
    $or: [{ 'squads.teamA': player._id }, { 'squads.teamB': player._id }],
  };

  const [matches, total] = await Promise.all([
    Match.find(filter)
      .sort({ scheduledAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('teamA teamB', 'name shortCode logoUrl')
      .populate('tournament', 'name'),
    Match.countDocuments(filter),
  ]);

  return ok(res, { matches, total, page, limit });
});

// GET /api/players/search?query=
const searchPlayers = catchAsync(async (req, res) => {
  const { query } = req.query;
  const users = await User.find(
    { $text: { $search: query }, role: { $in: ['player'] } },
    { score: { $meta: 'textScore' } }
  )
    .sort({ score: { $meta: 'textScore' } })
    .limit(20)
    .select('_id name email profilePhotoUrl');

  const userIds = users.map((u) => u._id);
  const players = await Player.find({ user: { $in: userIds } }).populate(PLAYER_POPULATE);

  // Preserve the relevance order returned by the text search.
  const byUserId = new Map(players.map((p) => [p.user._id.toString(), p]));
  const ordered = userIds.map((id) => byUserId.get(id.toString())).filter(Boolean);

  return ok(res, { players: ordered });
});

module.exports = {
  getPlayer,
  updatePlayer,
  uploadPlayerPhoto,
  getPlayerStats,
  getPlayerMatches,
  searchPlayers,
};
