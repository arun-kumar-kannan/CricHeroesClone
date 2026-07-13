const mongoose = require('mongoose');

const FORMATS = ['Knockout', 'League', 'GroupKnockout'];
const SPORT_VARIANTS = ['Leather', 'Tennis'];

const tournamentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    format: { type: String, enum: FORMATS, required: true },
    sportVariant: { type: String, enum: SPORT_VARIANTS, default: 'Tennis' },
    oversPerInnings: { type: Number, min: 1, max: 50, required: true },
    powerplayOvers: { type: Number, default: 0 },
    pointsSystem: {
      win: { type: Number, default: 2 },
      loss: { type: Number, default: 0 },
      tie: { type: Number, default: 1 },
      noResult: { type: Number, default: 1 },
    },
    maxSquadSize: { type: Number, default: 18 },
    minSquadSize: { type: Number, default: 11 },
    venues: [{ type: String }],
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    bannerUrl: { type: String, default: '' },
    isPublished: { type: Boolean, default: false, index: true },
    registrationOpen: { type: Boolean, default: true },
    fixturesGenerated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

tournamentSchema.index({ name: 'text' });

tournamentSchema.pre('validate', function validateDateRange(next) {
  if (this.startDate && this.endDate && this.startDate >= this.endDate) {
    return next(new Error('startDate must be strictly before endDate.'));
  }
  next();
});

module.exports = mongoose.model('Tournament', tournamentSchema);
module.exports.FORMATS = FORMATS;
module.exports.SPORT_VARIANTS = SPORT_VARIANTS;

// Minimum team counts required per format before fixtures may be generated.
module.exports.MIN_TEAMS_BY_FORMAT = {
  Knockout: 4,
  League: 3,
  GroupKnockout: 8,
};
