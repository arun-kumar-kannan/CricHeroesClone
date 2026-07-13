const Match = require('../models/Match');
const Scorecard = require('../models/Scorecard');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');
const { buildScorecardCache } = require('../services/statsAggregator');

/**
 * Scorecards are derived from `deliveries` (SRS 6.8). For a COMPLETED match
 * the cache built by `finalizeMatchStats` is authoritative and reused as-is
 * (SRS 17: cache scorecards for completed matches instead of recomputing on
 * every request). For a match still in progress, there is no stable cache to
 * reuse yet, so we rebuild the projection live on every read.
 */
const getScorecardOrNotFound = async (matchId, next) => {
  const match = await Match.findById(matchId);
  if (!match) {
    next(new AppError('Match not found.', 404));
    return null;
  }

  if (match.status === 'Completed' && match.statsFinalized) {
    const cached = await Scorecard.findOne({ match: matchId });
    if (cached) return cached;
  }

  return buildScorecardCache(matchId);
};

// GET /api/matches/:id/scorecard
const getFullScorecard = catchAsync(async (req, res, next) => {
  const scorecard = await getScorecardOrNotFound(req.params.id, next);
  if (!scorecard) return;
  return ok(res, { scorecard });
});

// GET /api/matches/:id/scorecard/batting
const getBattingCard = catchAsync(async (req, res, next) => {
  const scorecard = await getScorecardOrNotFound(req.params.id, next);
  if (!scorecard) return;
  return ok(res, {
    battingCard: {
      innings1: scorecard.innings1.battingCard,
      innings2: scorecard.innings2.battingCard,
    },
  });
});

// GET /api/matches/:id/scorecard/bowling
const getBowlingCard = catchAsync(async (req, res, next) => {
  const scorecard = await getScorecardOrNotFound(req.params.id, next);
  if (!scorecard) return;
  return ok(res, {
    bowlingCard: {
      innings1: scorecard.innings1.bowlingCard,
      innings2: scorecard.innings2.bowlingCard,
    },
  });
});

// GET /api/matches/:id/scorecard/graph
const getGraphData = catchAsync(async (req, res, next) => {
  const scorecard = await getScorecardOrNotFound(req.params.id, next);
  if (!scorecard) return;
  return ok(res, { graphData: scorecard.graphData });
});

module.exports = { getFullScorecard, getBattingCard, getBowlingCard, getGraphData };
