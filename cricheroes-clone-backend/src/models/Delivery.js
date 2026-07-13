const mongoose = require('mongoose');

const EXTRA_TYPES = ['None', 'Wide', 'NoBall', 'Bye', 'LegBye'];
const DISMISSAL_TYPES = [
  'Bowled',
  'Caught',
  'RunOut',
  'LBW',
  'Stumped',
  'HitWicket',
  'Other',
];

const deliverySchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true, index: true },
    innings: { type: Number, enum: [1, 2], required: true },
    over: { type: Number, required: true }, // 0-indexed over number
    ballInOver: { type: Number, required: true, min: 1, max: 6 }, // legal-ball position within the over
    battingTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    bowlingTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    bowler: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    striker: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    nonStriker: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    runsOffBat: { type: Number, min: 0, max: 6, default: 0 },
    extraType: { type: String, enum: EXTRA_TYPES, default: 'None' },
    extraRuns: { type: Number, default: 0, min: 0 },
    isWicket: { type: Boolean, default: false },
    dismissalType: { type: String, enum: [...DISMISSAL_TYPES, null], default: null },
    dismissedPlayer: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    fielders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
    isLegal: { type: Boolean, default: true }, // false for wide/no-ball (doesn't consume a legal ball)
    totalRuns: { type: Number, default: 0 }, // runsOffBat + extraRuns, convenience field
    scoredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isUndone: { type: Boolean, default: false }, // soft-mark instead of hard delete, kept for audit
  },
  { timestamps: true }
);

deliverySchema.index({ match: 1, innings: 1, over: 1 });
deliverySchema.index({ match: 1, createdAt: -1 });

module.exports = mongoose.model('Delivery', deliverySchema);
module.exports.EXTRA_TYPES = EXTRA_TYPES;
module.exports.DISMISSAL_TYPES = DISMISSAL_TYPES;
