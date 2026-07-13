const mongoose = require('mongoose');

/**
 * Cached, precomputed scorecard for a COMPLETED match, so repeated reads don't
 * have to re-run the deliveries aggregation every time (see Section 6.8 / 17
 * of the SRS — performance optimization via caching with event-based invalidation).
 * Recomputed and overwritten whenever the match result is finalized or corrected.
 */
const scorecardSchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true, unique: true },
    innings1: { type: mongoose.Schema.Types.Mixed, default: null },
    innings2: { type: mongoose.Schema.Types.Mixed, default: null },
    graphData: { type: mongoose.Schema.Types.Mixed, default: null },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

module.exports = mongoose.model('Scorecard', scorecardSchema);
