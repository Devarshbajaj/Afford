const mongoose = require('mongoose');

/**
 * User Model
 * Stores user information (students, admins, faculty)
 */
const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false, // Don't include in queries by default
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  college_id: {
    type: String,
    unique: true,
    sparse: true,
  },
  year: Number, // 1-4 for students
  branch: String, // CS, EC, ME, etc.
  role: {
    type: String,
    enum: ['student', 'admin', 'faculty', 'system'],
    default: 'student',
  },
  preferences: {
    notification_categories: {
      type: [String],
      default: ['placement', 'event', 'result'],
    },
    email_notifications: { type: Boolean, default: true },
    push_notifications: { type: Boolean, default: true },
    sms_notifications: { type: Boolean, default: false },
    email_digest_frequency: {
      type: String,
      enum: ['instant', 'daily', 'weekly', 'none'],
      default: 'daily',
    },
  },
  is_active: { type: Boolean, default: true },
  email_verified: { type: Boolean, default: false },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  last_login: Date,
  deleted_at: Date,
});

// Indexes
UserSchema.index({ email: 1 });
UserSchema.index({ college_id: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ year: 1, branch: 1 });

module.exports = mongoose.model('User', UserSchema);
