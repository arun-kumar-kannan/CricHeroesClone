const mongoose = require('mongoose');

const MATCH_STATUSES = [
  'Scheduled',
  'Toss',
  'Live',
  'InningsBreak',
  'Completed',
  'Abandoned',
];

const inningsStateSchema = new mongoose.Schema(
  {
    battingTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    bowlingTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    score: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    overs: { type: Number, default: 0 }, // completed legal balls / 6, decimal display form
    legalBallsBowled: { type: Number, default: 0 },
    strikerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    nonStrikerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    currentBowlerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    previousBowlerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    target: { type: Number, default: null },
    recentBalls: [{ type: String }], // last N ball outcomes for UI ('1','4','W','Wd','0'...)
    isComplete: { type: Boolean, default: false },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', default: null },
    teamA: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    teamB: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    venue: { type: String, required: true },
    scheduledAt: { type: Date, required: true },
    oversPerInnings: { type: Number, default: 20 },
    status: { type: String, enum: MATCH_STATUSES, default: 'Scheduled', index: true },
    round: { type: String, default: '' }, // e.g. 'League', 'Semifinal', 'Final' for bracket display
    toss: {
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      decision: { type: String, enum: ['Bat', 'Bowl', null], default: null },
    },
    squads: {
      teamA: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
      teamB: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
    },
    scorer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    umpires: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    currentInnings: { type: Number, enum: [0, 1, 2], default: 0 },
    innings1: { type: inningsStateSchema, default: () => ({}) },
    innings2: { type: inningsStateSchema, default: () => ({}) },
    result: {
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      margin: { type: String, default: '' },
      manOfTheMatch: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
      isTie: { type: Boolean, default: false },
      isNoResult: { type: Boolean, default: false },
    },
    lastDeliveryAt: { type: Date, default: null }, // used for undo grace-window checks
    statsFinalized: { type: Boolean, default: false }, // guards against double-counting stats aggregation
  },
  { timestamps: true }
);

matchSchema.index({ tournament: 1, status: 1 });
matchSchema.index({ scheduledAt: 1 });

module.exports = mongoose.model('Match', matchSchema);
module.exports.MATCH_STATUSES = MATCH_STATUSES;
