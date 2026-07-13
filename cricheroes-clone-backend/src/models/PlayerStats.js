const mongoose = require('mongoose');

const playerStatsSchema = new mongoose.Schema(
  {
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true, unique: true },
    matchesPlayed: { type: Number, default: 0 },

    // Batting aggregates
    runs: { type: Number, default: 0 },
    ballsFaced: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },
    timesOut: { type: Number, default: 0 },
    highestScore: { type: Number, default: 0 },

    // Bowling aggregates
    wickets: { type: Number, default: 0 },
    ballsBowled: { type: Number, default: 0 },
    runsConceded: { type: Number, default: 0 },
    bestBowlingWickets: { type: Number, default: 0 },
    bestBowlingRuns: { type: Number, default: null },

    // Fielding aggregates
    catches: { type: Number, default: 0 },
    stumpings: { type: Number, default: 0 },
    runOuts: { type: Number, default: 0 },

    // Milestones
    fifties: { type: Number, default: 0 },
    hundreds: { type: Number, default: 0 },
    fiveWicketHauls: { type: Number, default: 0 },

    // Recent form: last N match summaries (most recent first)
    recentForm: [
      {
        match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match' },
        runs: Number,
        wickets: Number,
        date: Date,
      },
    ],
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

playerStatsSchema.virtual('battingAverage').get(function battingAverage() {
  return this.timesOut > 0 ? +(this.runs / this.timesOut).toFixed(2) : this.runs > 0 ? this.runs : 0;
});

playerStatsSchema.virtual('strikeRate').get(function strikeRate() {
  return this.ballsFaced > 0 ? +((this.runs / this.ballsFaced) * 100).toFixed(2) : 0;
});

playerStatsSchema.virtual('bowlingAverage').get(function bowlingAverage() {
  return this.wickets > 0 ? +(this.runsConceded / this.wickets).toFixed(2) : null;
});

playerStatsSchema.virtual('economy').get(function economy() {
  const overs = this.ballsBowled / 6;
  return overs > 0 ? +(this.runsConceded / overs).toFixed(2) : 0;
});

playerStatsSchema.set('toJSON', { virtuals: true });
playerStatsSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('PlayerStats', playerStatsSchema);
