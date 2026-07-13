const mongoose = require('mongoose');

const teamJoinRequestSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    initiatedBy: { type: String, enum: ['player', 'manager'], required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

teamJoinRequestSchema.index({ team: 1, status: 1 });

module.exports = mongoose.model('TeamJoinRequest', teamJoinRequestSchema);
