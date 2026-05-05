const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../../logs');

/**
 * Notification Service
 * Handles all business logic for notifications
 */
class NotificationService {
  /**
   * Create a new notification
   */
  async createNotification(data, senderId, senderRole = 'admin') {
    const startTime = Date.now();
    
    try {
      const Notification = require('../models/Notification');
      
      const notification = new Notification({
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority || 'medium',
        sender_id: senderId,
        sender_role: senderRole,
        target_audience: data.target_audience,
        content: data.content,
        status: 'published',
        published_at: new Date(),
      });

      await notification.save();
      const duration = Date.now() - startTime;
      
      console.log(`[SERVICE] ✅ Notification created: ${notification._id} - ${duration}ms`);
      
      fs.appendFileSync(
        path.join(logsDir, 'service.log'),
        JSON.stringify({
          timestamp: new Date().toISOString(),
          service: 'NotificationService',
          action: 'createNotification',
          notification_id: notification._id,
          duration_ms: duration,
          status: 'SUCCESS',
        }) + '\n'
      );
      
      return notification;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] ❌ Error creating notification - ${duration}ms - ${error.message}`);
      
      fs.appendFileSync(
        path.join(logsDir, 'service.log'),
        JSON.stringify({
          timestamp: new Date().toISOString(),
          service: 'NotificationService',
          action: 'createNotification',
          error: error.message,
          duration_ms: duration,
          status: 'FAILURE',
        }) + '\n'
      );

      throw error;
    }
  }

  /**
   * Broadcast notification to target users via Socket.io
   */
  async broadcastNotification(notificationId, io) {
    const startTime = Date.now();
    
    try {
      const Notification = require('../models/Notification');
      const NotificationReadStatus = require('../models/NotificationReadStatus');
      
      const notification = await Notification.findById(notificationId);
      const targetUsers = await this.getTargetUsers(notification.target_audience);

      // Create read status records for each target user
      const readStatusRecords = targetUsers.map(userId => ({
        notification_id: notificationId,
        user_id: userId,
        is_read: false,
      }));

      await NotificationReadStatus.insertMany(readStatusRecords);

      // Emit via Socket.io to category room
      io.to(notification.category).emit('new_notification', {
        id: notification._id,
        title: notification.title,
        description: notification.description,
        category: notification.category,
        priority: notification.priority,
        published_at: notification.published_at,
        content: notification.content,
      });

      const duration = Date.now() - startTime;
      
      console.log(`[SERVICE] ✅ Notification broadcast to ${targetUsers.length} users - ${duration}ms`);
      
      fs.appendFileSync(
        path.join(logsDir, 'service.log'),
        JSON.stringify({
          timestamp: new Date().toISOString(),
          service: 'NotificationService',
          action: 'broadcastNotification',
          notification_id: notificationId,
          users_notified: targetUsers.length,
          duration_ms: duration,
          status: 'SUCCESS',
        }) + '\n'
      );
      
      return { success: true, usersNotified: targetUsers.length };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] ❌ Error broadcasting - ${duration}ms - ${error.message}`);
      
      fs.appendFileSync(
        path.join(logsDir, 'service.log'),
        JSON.stringify({
          timestamp: new Date().toISOString(),
          service: 'NotificationService',
          action: 'broadcastNotification',
          notification_id: notificationId,
          error: error.message,
          duration_ms: duration,
          status: 'FAILURE',
        }) + '\n'
      );

      throw error;
    }
  }

  /**
   * Get target users based on audience criteria
   */
  async getTargetUsers(targetAudience) {
    const startTime = Date.now();
    
    try {
      const User = require('../models/User');
      
      const query = { is_active: true, email_verified: true };

      if (targetAudience.years && targetAudience.years.length > 0) {
        query.year = { $in: targetAudience.years };
      }

      if (targetAudience.branches && targetAudience.branches.length > 0) {
        query.branch = { $in: targetAudience.branches };
      }

      const users = await User.find(query).select('_id');
      const userIds = users.map(u => u._id);
      
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] ✅ Retrieved ${userIds.length} target users - ${duration}ms`);
      
      return userIds;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] ❌ Error getting target users - ${duration}ms - ${error.message}`);
      throw error;
    }
  }

  /**
   * Mark notification as read by user
   */
  async markAsRead(notificationId, userId) {
    const startTime = Date.now();
    
    try {
      const NotificationReadStatus = require('../models/NotificationReadStatus');
      
      const readStatus = await NotificationReadStatus.findOneAndUpdate(
        { notification_id: notificationId, user_id: userId },
        {
          is_read: true,
          read_at: new Date(),
          $inc: { opened_count: 1 },
          last_opened_at: new Date(),
        },
        { new: true }
      );

      const duration = Date.now() - startTime;
      console.log(`[SERVICE] ✅ Notification marked as read - ${duration}ms`);
      
      return readStatus;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] ❌ Error marking as read - ${duration}ms - ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all notifications for a user
   */
  async getUserNotifications(userId, limit = 50, skip = 0) {
    const startTime = Date.now();
    
    try {
      const Notification = require('../models/Notification');
      const NotificationReadStatus = require('../models/NotificationReadStatus');
      
      const readStatuses = await NotificationReadStatus.find({ user_id: userId })
        .select('notification_id is_read read_at');

      const notificationIds = readStatuses.map(rs => rs.notification_id);
      
      const notifications = await Notification.find({ _id: { $in: notificationIds }, status: 'published' })
        .sort({ published_at: -1 })
        .limit(limit)
        .skip(skip);

      const duration = Date.now() - startTime;
      console.log(`[SERVICE] ✅ Retrieved ${notifications.length} notifications for user - ${duration}ms`);
      
      return notifications;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] ❌ Error fetching notifications - ${duration}ms - ${error.message}`);
      throw error;
    }
  }
}

module.exports = NotificationService;
