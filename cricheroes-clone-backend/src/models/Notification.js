const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'JoinRequest',
  'JoinRequestApproved',
  'JoinRequestRejected',
  'MatchReminder',
  'Milestone',
  'TournamentPublished',
  'FixtureUpdated',
  'TeamApplicationApproved',
  'TeamApplicationRejected',
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    message: { type: String, required: true },
    relatedEntity: {
      entityType: { type: String, default: null },
      entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
