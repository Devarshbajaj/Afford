const NotificationService = require('../services/NotificationService');
const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../../logs');

/**
 * Notification Controller
 * Handles HTTP requests for notification operations
 */
class NotificationController {
  /**
   * Create and broadcast a notification
   */
  async createAndBroadcast(req, res, io) {
    const startTime = Date.now();
    
    try {
      console.log('[CONTROLLER] POST /api/notifications - Creating notification');
      
      const service = new NotificationService();
      const notification = await service.createNotification(
        req.body,
        req.user.user_id,
        req.user.role
      );
      
      // Broadcast to connected users
      const broadcastResult = await service.broadcastNotification(notification._id, io);
      
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ✅ Notification created and broadcast - ${duration}ms`);
      
      fs.appendFileSync(
        path.join(logsDir, 'controller.log'),
        JSON.stringify({
          timestamp: new Date().toISOString(),
          controller: 'NotificationController',
          action: 'createAndBroadcast',
          notification_id: notification._id,
          status: 'SUCCESS',
          duration_ms: duration,
        }) + '\n'
      );
      
      res.status(201).json({
        message: 'Notification sent successfully',
        notification,
        broadcast: broadcastResult,
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ❌ Error: ${error.message} - ${duration}ms`);
      
      fs.appendFileSync(
        path.join(logsDir, 'controller.log'),
        JSON.stringify({
          timestamp: new Date().toISOString(),
          controller: 'NotificationController',
          action: 'createAndBroadcast',
          error: error.message,
          status: 'FAILURE',
          duration_ms: duration,
        }) + '\n'
      );

      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get all notifications
   */
  async getNotifications(req, res) {
    const startTime = Date.now();
    
    try {
      console.log('[CONTROLLER] GET /api/notifications - Fetching notifications');
      
      const Notification = require('../models/Notification');
      const limit = parseInt(req.query.limit) || 50;
      const skip = parseInt(req.query.skip) || 0;

      const notifications = await Notification.find({ status: 'published' })
        .sort({ published_at: -1 })
        .limit(limit)
        .skip(skip);

      const total = await Notification.countDocuments({ status: 'published' });

      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ✅ Retrieved ${notifications.length} notifications - ${duration}ms`);
      
      res.status(200).json({
        notifications,
        total,
        limit,
        skip,
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ❌ Error: ${error.message} - ${duration}ms`);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get user notifications
   */
  async getUserNotifications(req, res) {
    const startTime = Date.now();
    
    try {
      console.log('[CONTROLLER] GET /api/user/notifications');
      
      const service = new NotificationService();
      const notifications = await service.getUserNotifications(
        req.user.user_id,
        parseInt(req.query.limit) || 50,
        parseInt(req.query.skip) || 0
      );

      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ✅ Retrieved user notifications - ${duration}ms`);
      
      res.status(200).json({ notifications });
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ❌ Error: ${error.message} - ${duration}ms`);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(req, res) {
    const startTime = Date.now();
    
    try {
      console.log(`[CONTROLLER] PUT /api/notifications/${req.params.id}/read`);
      
      const service = new NotificationService();
      const result = await service.markAsRead(req.params.id, req.user.user_id);

      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ✅ Marked as read - ${duration}ms`);
      
      res.status(200).json({
        message: 'Marked as read',
        result,
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ❌ Error: ${error.message} - ${duration}ms`);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get notification by ID
   */
  async getNotificationById(req, res) {
    const startTime = Date.now();
    
    try {
      console.log(`[CONTROLLER] GET /api/notifications/${req.params.id}`);
      
      const Notification = require('../models/Notification');
      const notification = await Notification.findById(req.params.id);

      if (!notification) {
        return res.status(404).json({ error: 'Notification not found' });
      }

      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ✅ Retrieved notification - ${duration}ms`);
      
      res.status(200).json({ notification });
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] ❌ Error: ${error.message} - ${duration}ms`);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = NotificationController;
