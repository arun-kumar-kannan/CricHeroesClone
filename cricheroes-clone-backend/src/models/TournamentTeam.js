const mongoose = require('mongoose');

const tournamentTeamSchema = new mongoose.Schema(
  {
    tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  },
  { timestamps: { createdAt: 'appliedAt', updatedAt: true } }
);

tournamentTeamSchema.index({ tournament: 1, team: 1 }, { unique: true });

module.exports = mongoose.model('TournamentTeam', tournamentTeamSchema);
