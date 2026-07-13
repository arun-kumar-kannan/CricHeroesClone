const mongoose = require('mongoose');

const rowSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    played: { type: Number, default: 0 },
    won: { type: Number, default: 0 },
    lost: { type: Number, default: 0 },
    tied: { type: Number, default: 0 },
    noResult: { type: Number, default: 0 },
    points: { type: Number, default: 0 },
    runsFor: { type: Number, default: 0 },
    oversFor: { type: Number, default: 0 },
    runsAgainst: { type: Number, default: 0 },
    oversAgainst: { type: Number, default: 0 },
    nrr: { type: Number, default: 0 },
  },
  { _id: false }
);

const pointsTableSchema = new mongoose.Schema(
  {
    tournament: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tournament',
      required: true,
      unique: true,
    },
    rows: [rowSchema],
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

module.exports = mongoose.model('PointsTable', pointsTableSchema);
