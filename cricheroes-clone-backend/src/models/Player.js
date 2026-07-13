const mongoose = require('mongoose');

const BATTING_STYLES = ['Right-hand', 'Left-hand'];
const BOWLING_STYLES = [
  'Right-arm fast',
  'Right-arm spin',
  'Left-arm fast',
  'Left-arm spin',
  'None',
];

const playerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    dob: { type: Date },
    battingStyle: { type: String, enum: BATTING_STYLES, default: 'Right-hand' },
    bowlingStyle: { type: String, enum: BOWLING_STYLES, default: 'None' },
    jerseyNumber: { type: Number },
    role: {
      type: String,
      enum: ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper'],
      default: 'Batter',
    },
    teams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Player', playerSchema);
module.exports.BATTING_STYLES = BATTING_STYLES;
module.exports.BOWLING_STYLES = BOWLING_STYLES;
