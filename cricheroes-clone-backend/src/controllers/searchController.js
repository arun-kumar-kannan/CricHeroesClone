const User = require('../models/User');
const Player = require('../models/Player');
const Team = require('../models/Team');
const Tournament = require('../models/Tournament');
const Match = require('../models/Match');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');

const RESULTS_PER_TYPE = 20;

const searchPlayersByQuery = async (q) => {
  const users = await User.find(
    { $text: { $search: q }, role: 'player' },
    { score: { $meta: 'textScore' } }
  )
    .sort({ score: { $meta: 'textScore' } })
    .limit(RESULTS_PER_TYPE)
    .select('_id name profilePhotoUrl');
  const players = await Player.find({ user: { $in: users.map((u) => u._id) } }).populate(
    'user',
    'name profilePhotoUrl'
  );
  return players;
};

const searchTeamsByQuery = (q) =>
  Team.find({ $text: { $search: q } }, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .limit(RESULTS_PER_TYPE)
    .select('name shortCode logoUrl homeGround');

const searchTournamentsByQuery = (q) =>
  Tournament.find({ $text: { $search: q } }, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .limit(RESULTS_PER_TYPE)
    .select('name format startDate endDate isPublished bannerUrl');

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const searchMatchesByQuery = async (q) => {
  // Matches don't carry free text worth indexing directly — search by venue,
  // or by team name and resolve to their fixtures.
  const teams = await Team.find({ $text: { $search: q } }).select('_id');
  const teamIds = teams.map((t) => t._id);
  return Match.find({
    $or: [
      { venue: new RegExp(escapeRegExp(q), 'i') },
      { teamA: { $in: teamIds } },
      { teamB: { $in: teamIds } },
    ],
  })
    .sort({ scheduledAt: -1 })
    .limit(RESULTS_PER_TYPE)
    .populate('teamA teamB', 'name shortCode');
};

// GET /api/search?query=&type=
const globalSearch = catchAsync(async (req, res) => {
  const { query, type } = req.query;

  if (type === 'Player') {
    return ok(res, { results: await searchPlayersByQuery(query) });
  }
  if (type === 'Team') {
    return ok(res, { results: await searchTeamsByQuery(query) });
  }
  if (type === 'Tournament') {
    return ok(res, { results: await searchTournamentsByQuery(query) });
  }
  if (type === 'Match') {
    return ok(res, { results: await searchMatchesByQuery(query) });
  }

  const [players, teams, tournaments, matches] = await Promise.all([
    searchPlayersByQuery(query),
    searchTeamsByQuery(query),
    searchTournamentsByQuery(query),
    searchMatchesByQuery(query),
  ]);

  return ok(res, { results: { players, teams, tournaments, matches } });
});

module.exports = { globalSearch };
