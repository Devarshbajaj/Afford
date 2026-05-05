const mongoose = require('mongoose');

/**
 * NotificationReadStatus Model
 * Tracks which users have read which notifications
 */
const NotificationReadStatusSchema = new mongoose.Schema({
  notification_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Notification',
    required: true,
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  is_read: { type: Boolean, default: false },
  read_at: Date,
  opened_count: { type: Number, default: 0 },
  last_opened_at: Date,
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

// Composite index for fast lookups
NotificationReadStatusSchema.index({ notification_id: 1, user_id: 1 }, { unique: true });
NotificationReadStatusSchema.index({ user_id: 1, created_at: -1 });

module.exports = mongoose.model('NotificationReadStatus', NotificationReadStatusSchema);
