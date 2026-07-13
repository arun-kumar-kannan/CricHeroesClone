const mongoose = require('mongoose');

const bracketNodeSchema = new mongoose.Schema(
  {
    round: { type: Number, required: true }, // 1 = first round, increasing towards the final
    position: { type: Number, required: true }, // slot index within the round
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', default: null },
    teamA: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    teamB: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    isBye: { type: Boolean, default: false },
    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
  },
  { _id: false }
);

const tournamentBracketSchema = new mongoose.Schema(
  {
    tournament: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tournament',
      required: true,
      unique: true,
    },
    totalRounds: { type: Number, required: true },
    nodes: [bracketNodeSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('TournamentBracket', tournamentBracketSchema);
