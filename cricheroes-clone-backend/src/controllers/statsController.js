const mongoose = require('mongoose');
const Match = require('../models/Match');
const Delivery = require('../models/Delivery');
const Player = require('../models/Player');
const PlayerStats = require('../models/PlayerStats');
const PointsTable = require('../models/PointsTable');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');

const PLAYER_POPULATE = { path: 'player', populate: { path: 'user', select: 'name profilePhotoUrl' } };

// Qualifying thresholds so tiny sample sizes don't top rate-based leaderboards
// (SRS 6.11 validation rules).
const MIN_BALLS_FACED_FOR_STRIKE_RATE = 10;
const MIN_BALLS_BOWLED_FOR_ECONOMY = 12; // 2 overs

// GET /api/players/:id/stats/career
const getPlayerCareerStats = catchAsync(async (req, res, next) => {
  const player = await Player.findById(req.params.id);
  if (!player) return next(new AppError('Player not found.', 404));

  let stats = await PlayerStats.findOne({ player: player._id });
  if (!stats) stats = await PlayerStats.create({ player: player._id });

  return ok(res, { stats });
});

// GET /api/players/:id/stats/tournament/:tournamentId
const getPlayerTournamentStats = catchAsync(async (req, res, next) => {
  const { id, tournamentId } = req.params;
  const player = await Player.findById(id);
  if (!player) return next(new AppError('Player not found.', 404));

  const matchIds = (
    await Match.find({ tournament: tournamentId, status: 'Completed' }).select('_id').lean()
  ).map((m) => m._id);

  const pid = new mongoose.Types.ObjectId(id);
  const baseFilter = { match: { $in: matchIds }, isUndone: false };

  const [batting] = await Delivery.aggregate([
    { $match: { ...baseFilter, striker: pid } },
    {
      $group: {
        _id: null,
        runs: { $sum: '$runsOffBat' },
        ballsFaced: { $sum: { $cond: ['$isLegal', 1, 0] } },
        fours: { $sum: { $cond: [{ $and: [{ $eq: ['$runsOffBat', 4] }, { $eq: ['$extraType', 'None'] }] }, 1, 0] } },
        sixes: { $sum: { $cond: [{ $and: [{ $eq: ['$runsOffBat', 6] }, { $eq: ['$extraType', 'None'] }] }, 1, 0] } },
      },
    },
  ]);

  const [bowling] = await Delivery.aggregate([
    { $match: { ...baseFilter, bowler: pid } },
    {
      $group: {
        _id: null,
        ballsBowled: { $sum: { $cond: ['$isLegal', 1, 0] } },
        runsConceded: {
          $sum: { $add: ['$runsOffBat', { $cond: [{ $in: ['$extraType', ['Wide', 'NoBall']] }, '$extraRuns', 0] }] },
        },
        wickets: {
          $sum: { $cond: [{ $and: [{ $eq: ['$isWicket', true] }, { $ne: ['$dismissalType', 'RunOut'] }] }, 1, 0] },
        },
      },
    },
  ]);

  return ok(res, {
    stats: {
      tournamentId,
      batting: batting || { runs: 0, ballsFaced: 0, fours: 0, sixes: 0 },
      bowling: bowling || { ballsBowled: 0, runsConceded: 0, wickets: 0 },
    },
  });
});

// GET /api/players/:id/stats/form
const getPlayerForm = catchAsync(async (req, res, next) => {
  const player = await Player.findById(req.params.id);
  if (!player) return next(new AppError('Player not found.', 404));

  const stats = await PlayerStats.findOne({ player: player._id });
  const form = stats?.recentForm || [];
  const last5 = form.slice(-5);
  const last10 = form.slice(-10);
  const avg = (arr, key) => (arr.length ? +(arr.reduce((s, f) => s + (f[key] || 0), 0) / arr.length).toFixed(2) : 0);

  return ok(res, {
    form,
    summary: {
      last5AvgRuns: avg(last5, 'runs'),
      last10AvgRuns: avg(last10, 'runs'),
      last5AvgWickets: avg(last5, 'wickets'),
      last10AvgWickets: avg(last10, 'wickets'),
    },
  });
});

// GET /api/tournaments/:id/points-table
const getPointsTable = catchAsync(async (req, res) => {
  const table = await PointsTable.findOne({ tournament: req.params.id }).populate(
    'rows.team',
    'name shortCode logoUrl'
  );
  return ok(res, { table: table?.rows || [] });
});

const buildTournamentLeaderboard = async (tournamentId, type) => {
  const matchIds = (
    await Match.find({ tournament: tournamentId, status: 'Completed' }).select('_id').lean()
  ).map((m) => m._id);
  const base = { match: { $in: matchIds }, isUndone: false };

  switch (type) {
    case 'runs':
      return Delivery.aggregate([
        { $match: base },
        { $group: { _id: '$striker', value: { $sum: '$runsOffBat' } } },
        { $sort: { value: -1 } },
        { $limit: 20 },
      ]);
    case 'fours':
      return Delivery.aggregate([
        { $match: { ...base, extraType: 'None', runsOffBat: 4 } },
        { $group: { _id: '$striker', value: { $sum: 1 } } },
        { $sort: { value: -1 } },
        { $limit: 20 },
      ]);
    case 'sixes':
      return Delivery.aggregate([
        { $match: { ...base, extraType: 'None', runsOffBat: 6 } },
        { $group: { _id: '$striker', value: { $sum: 1 } } },
        { $sort: { value: -1 } },
        { $limit: 20 },
      ]);
    case 'wickets':
      return Delivery.aggregate([
        { $match: { ...base, isWicket: true, dismissalType: { $ne: 'RunOut' } } },
        { $group: { _id: '$bowler', value: { $sum: 1 } } },
        { $sort: { value: -1 } },
        { $limit: 20 },
      ]);
    case 'catches':
      return Delivery.aggregate([
        { $match: { ...base, dismissalType: 'Caught' } },
        { $group: { _id: { $arrayElemAt: ['$fielders', 0] }, value: { $sum: 1 } } },
        { $match: { _id: { $ne: null } } },
        { $sort: { value: -1 } },
        { $limit: 20 },
      ]);
    case 'strikeRate':
      return Delivery.aggregate([
        { $match: base },
        {
          $group: {
            _id: '$striker',
            runs: { $sum: '$runsOffBat' },
            balls: { $sum: { $cond: ['$isLegal', 1, 0] } },
          },
        },
        { $match: { balls: { $gte: MIN_BALLS_FACED_FOR_STRIKE_RATE } } },
        { $addFields: { value: { $multiply: [{ $divide: ['$runs', '$balls'] }, 100] } } },
        { $sort: { value: -1 } },
        { $limit: 20 },
      ]);
    case 'economy':
      return Delivery.aggregate([
        { $match: base },
        {
          $group: {
            _id: '$bowler',
            runsConceded: {
              $sum: { $add: ['$runsOffBat', { $cond: [{ $in: ['$extraType', ['Wide', 'NoBall']] }, '$extraRuns', 0] }] },
            },
            balls: { $sum: { $cond: ['$isLegal', 1, 0] } },
          },
        },
        { $match: { balls: { $gte: MIN_BALLS_BOWLED_FOR_ECONOMY } } },
        { $addFields: { value: { $divide: ['$runsConceded', { $divide: ['$balls', 6] }] } } },
        { $sort: { value: 1 } }, // lower economy is better
        { $limit: 20 },
      ]);
    default:
      throw new AppError(`Unsupported leaderboard type: ${type}`, 400);
  }
};

const populateLeaderboard = async (rows) => {
  const playerIds = rows.map((r) => r._id).filter(Boolean);
  const players = await Player.find({ _id: { $in: playerIds } }).populate('user', 'name profilePhotoUrl');
  const byId = new Map(players.map((p) => [p._id.toString(), p]));
  return rows
    .filter((r) => r._id && byId.has(r._id.toString()))
    .map((r) => ({ player: byId.get(r._id.toString()), value: +Number(r.value).toFixed(2) }));
};

// GET /api/tournaments/:id/leaderboard?type=
const getTournamentLeaderboard = catchAsync(async (req, res, next) => {
  const { type = 'runs' } = req.query;
  try {
    const rows = await buildTournamentLeaderboard(req.params.id, type);
    const leaders = await populateLeaderboard(rows);
    return ok(res, { leaders });
  } catch (err) {
    return next(err);
  }
});

// GET /api/leaderboard/global?type=
const getGlobalLeaderboard = catchAsync(async (req, res, next) => {
  const { type = 'runs' } = req.query;

  const sortFieldByType = {
    runs: { field: 'runs', order: -1 },
    wickets: { field: 'wickets', order: -1 },
    fours: { field: 'fours', order: -1 },
    sixes: { field: 'sixes', order: -1 },
    catches: { field: 'catches', order: -1 },
  };

  if (sortFieldByType[type]) {
    const { field, order } = sortFieldByType[type];
    const stats = await PlayerStats.find()
      .sort({ [field]: order })
      .limit(20)
      .populate(PLAYER_POPULATE);
    return ok(res, { leaders: stats.map((s) => ({ player: s.player, value: s[field] })) });
  }

  if (type === 'strikeRate') {
    const stats = await PlayerStats.find({ ballsFaced: { $gte: MIN_BALLS_FACED_FOR_STRIKE_RATE } }).populate(
      PLAYER_POPULATE
    );
    const leaders = stats
      .map((s) => ({ player: s.player, value: s.strikeRate }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 20);
    return ok(res, { leaders });
  }

  if (type === 'economy') {
    const stats = await PlayerStats.find({ ballsBowled: { $gte: MIN_BALLS_BOWLED_FOR_ECONOMY } }).populate(
      PLAYER_POPULATE
    );
    const leaders = stats
      .map((s) => ({ player: s.player, value: s.economy }))
      .sort((a, b) => a.value - b.value)
      .slice(0, 20);
    return ok(res, { leaders });
  }

  if (type === 'battingAverage') {
    const stats = await PlayerStats.find({ timesOut: { $gt: 0 } }).populate(PLAYER_POPULATE);
    const leaders = stats
      .map((s) => ({ player: s.player, value: s.battingAverage }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 20);
    return ok(res, { leaders });
  }

  if (type === 'bowlingAverage') {
    const stats = await PlayerStats.find({ wickets: { $gt: 0 } }).populate(PLAYER_POPULATE);
    const leaders = stats
      .filter((s) => s.bowlingAverage !== null)
      .map((s) => ({ player: s.player, value: s.bowlingAverage }))
      .sort((a, b) => a.value - b.value)
      .slice(0, 20);
    return ok(res, { leaders });
  }

  return next(new AppError(`Unsupported leaderboard type: ${type}`, 400));
});

module.exports = {
  getPlayerCareerStats,
  getPlayerTournamentStats,
  getPlayerForm,
  getPointsTable,
  getTournamentLeaderboard,
  getGlobalLeaderboard,
};
