const mongoose = require('mongoose');

const teamStatsSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true, unique: true },
    matchesPlayed: { type: Number, default: 0 },
    won: { type: Number, default: 0 },
    lost: { type: Number, default: 0 },
    tied: { type: Number, default: 0 },
    noResult: { type: Number, default: 0 },
    highestTotal: { type: Number, default: 0 },
    lowestTotal: { type: Number, default: null },
    headToHead: [
      {
        opponent: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
        played: Number,
        won: Number,
        lost: Number,
        tied: Number,
      },
    ],
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

module.exports = mongoose.model('TeamStats', teamStatsSchema);
