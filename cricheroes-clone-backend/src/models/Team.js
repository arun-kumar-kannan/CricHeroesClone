const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortCode: { type: String, required: true, uppercase: true, maxlength: 4, trim: true },
    logoUrl: { type: String, default: '' },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    homeGround: { type: String, default: '' },
    players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
    captain: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    viceCaptain: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
  },
  { timestamps: true }
);

teamSchema.index({ name: 'text', shortCode: 'text' });

module.exports = mongoose.model('Team', teamSchema);
