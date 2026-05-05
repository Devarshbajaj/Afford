const mongoose = require('mongoose');

/**
 * Notification Model
 * Stores all notifications sent through the platform
 */
const NotificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Notification title is required'],
    trim: true,
    maxlength: 200,
  },
  description: {
    type: String,
    required: [true, 'Notification description is required'],
    maxlength: 1000,
  },
  category: {
    type: String,
    enum: ['placement', 'event', 'result', 'general'],
    required: [true, 'Category is required'],
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  sender_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Sender ID is required'],
  },
  sender_role: {
    type: String,
    enum: ['admin', 'faculty', 'system'],
    required: true,
  },
  target_audience: {
    years: [Number],
    branches: [String],
    user_ids: [mongoose.Schema.Types.ObjectId],
  },
  content: {
    body: String,
    image_url: String,
    action_url: String,
    attachments: [String],
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'published', 'archived'],
    default: 'draft',
  },
  scheduled_time: Date,
  published_at: Date,
  expires_at: Date,
  delivery_status: {
    total_recipients: { type: Number, default: 0 },
    delivered: { type: Number, default: 0 },
    opened: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
  updated_at: {
    type: Date,
    default: Date.now,
  },
  deleted_at: Date,
});

// Indexes for faster queries
NotificationSchema.index({ category: 1, published_at: -1 });
NotificationSchema.index({ sender_id: 1 });
NotificationSchema.index({ status: 1 });
NotificationSchema.index({ created_at: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
