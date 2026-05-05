require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

// Initialize Express and Socket.io
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logger Middleware
const loggerMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  const originalSend = res.send;
  res.send = function (data) {
    const duration = Date.now() - startTime;
    const logEntry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration_ms: duration,
      ip: req.ip,
    };

    console.log(
      `[${logEntry.timestamp}] ${logEntry.method} ${logEntry.path} ${logEntry.statusCode} ${duration}ms`
    );

    // Write to file
    fs.appendFileSync(
      path.join(logsDir, 'access.log'),
      JSON.stringify(logEntry) + '\n'
    );

    return originalSend.call(this, data);
  };

  next();
};

app.use(loggerMiddleware);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});
app.use(limiter);

// ============ IN-MEMORY DATABASE (No MongoDB Needed) ============
const inMemoryDB = {
  notifications: [],
  students: [],
  nextId: 1,
};

console.log('[DB] ✅ In-Memory Database initialized (no MongoDB required)');

// Sample data
inMemoryDB.notifications = [
  {
    id: '1',
    studentId: 'std_1042',
    type: 'Result',
    message: 'Mid-semester results published',
    priority: 'high',
    isRead: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
  },
  {
    id: '2',
    studentId: 'std_1042',
    type: 'Placement',
    message: 'Google hiring drive - Applications open',
    priority: 'critical',
    isRead: false,
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
  },
  {
    id: '3',
    studentId: 'std_1042',
    type: 'Event',
    message: 'Annual cultural fest on 25th May',
    priority: 'medium',
    isRead: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
  },
];
inMemoryDB.nextId = 4;

// Health Check Route
app.get('/api/health', (req, res) => {
  console.log('[HEALTH] ✅ Health check request');
  res.json({
    status: 'OK',
    message: 'Backend is running',
    database: 'In-Memory',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    port: PORT,
  });
});

// ============ NOTIFICATION API ROUTES ============

// 1. GET all notifications
app.get('/api/notifications', (req, res) => {
  const startTime = Date.now();
  try {
    const { page = 1, limit = 20, studentId } = req.query;

    console.log(`[API] GET /api/notifications - page: ${page}, limit: ${limit}, studentId: ${studentId}`);

    let filtered = inMemoryDB.notifications;

    // Filter by studentId if provided
    if (studentId) {
      filtered = filtered.filter((n) => n.studentId === studentId);
    }

    // Sort by created date (newest first)
    filtered.sort((a, b) => b.createdAt - a.createdAt);

    // Pagination
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const start = (pageNum - 1) * limitNum;
    const end = start + limitNum;
    const paginated = filtered.slice(start, end);

    const duration = Date.now() - startTime;
    console.log(`[API] ✅ Returned ${paginated.length} notifications in ${duration}ms`);

    res.json({
      success: true,
      data: {
        notifications: paginated,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: filtered.length,
          pages: Math.ceil(filtered.length / limitNum),
        },
      },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`[ERROR] ${error.message} - ${duration}ms`);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. GET top priority notifications
app.get('/api/notifications/priority-inbox', (req, res) => {
  const startTime = Date.now();
  try {
    console.log('[API] GET /api/notifications/priority-inbox');

    const priorityMap = { Placement: 3, Result: 2, Event: 1 };

    // Sort by priority and recency
    const sorted = [...inMemoryDB.notifications]
      .filter((n) => !n.isRead)
      .sort((a, b) => {
        const priorityDiff = (priorityMap[b.type] || 0) - (priorityMap[a.type] || 0);
        if (priorityDiff !== 0) return priorityDiff;
        return b.createdAt - a.createdAt;
      })
      .slice(0, 10);

    const duration = Date.now() - startTime;
    console.log(`[API] ✅ Returned top ${sorted.length} priority notifications in ${duration}ms`);

    res.json({
      success: true,
      data: {
        notifications: sorted,
        unreadCount: inMemoryDB.notifications.filter((n) => !n.isRead).length,
      },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`[ERROR] ${error.message} - ${duration}ms`);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. POST create new notification
app.post('/api/notifications', (req, res) => {
  const startTime = Date.now();
  try {
    const { studentId, type, message, priority } = req.body;

    console.log(`[API] POST /api/notifications - type: ${type}, for: ${studentId}`);

    if (!studentId || !type || !message) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: studentId, type, message',
      });
    }

    const newNotif = {
      id: String(inMemoryDB.nextId++),
      studentId,
      type,
      message,
      priority: priority || 'medium',
      isRead: false,
      createdAt: new Date(),
    };

    inMemoryDB.notifications.push(newNotif);

    // Broadcast via WebSocket
    io.emit('notification:new', newNotif);

    const duration = Date.now() - startTime;
    console.log(`[API] ✅ Notification created in ${duration}ms`);

    res.status(201).json({
      success: true,
      data: {
        id: newNotif.id,
        message: 'Notification created and saved',
      },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`[ERROR] ${error.message} - ${duration}ms`);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 4. PATCH mark notification as read
app.patch('/api/notifications/:id/read', (req, res) => {
  const startTime = Date.now();
  try {
    const { id } = req.params;
    console.log(`[API] PATCH /api/notifications/${id}/read`);

    const notif = inMemoryDB.notifications.find((n) => n.id === id);

    if (!notif) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }

    notif.isRead = true;
    notif.readAt = new Date();

    const duration = Date.now() - startTime;
    console.log(`[API] ✅ Marked read in ${duration}ms`);

    res.json({
      success: true,
      data: { id: notif.id, isRead: true, readAt: notif.readAt },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`[ERROR] ${error.message} - ${duration}ms`);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 5. POST mark all as read
app.post('/api/notifications/mark-all-read', (req, res) => {
  const startTime = Date.now();
  try {
    console.log('[API] POST /api/notifications/mark-all-read');

    const unreadCount = inMemoryDB.notifications.filter((n) => !n.isRead).length;

    inMemoryDB.notifications.forEach((n) => {
      n.isRead = true;
      n.readAt = new Date();
    });

    const duration = Date.now() - startTime;
    console.log(`[API] ✅ Marked ${unreadCount} as read in ${duration}ms`);

    res.json({
      success: true,
      data: { markedCount: unreadCount },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`[ERROR] ${error.message} - ${duration}ms`);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 6. GET unread count
app.get('/api/notifications/stats/unread', (req, res) => {
  const startTime = Date.now();
  try {
    console.log('[API] GET /api/notifications/stats/unread');

    const stats = {
      unreadCount: inMemoryDB.notifications.filter((n) => !n.isRead).length,
      byType: {
        Event: inMemoryDB.notifications.filter((n) => !n.isRead && n.type === 'Event').length,
        Result: inMemoryDB.notifications.filter((n) => !n.isRead && n.type === 'Result').length,
        Placement: inMemoryDB.notifications.filter((n) => !n.isRead && n.type === 'Placement').length,
      },
    };

    const duration = Date.now() - startTime;
    console.log(`[API] ✅ Stats returned in ${duration}ms`);

    res.json({ success: true, data: stats });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`[ERROR] ${error.message} - ${duration}ms`);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Socket.io Connection Handler
io.on('connection', (socket) => {
  console.log(`[SOCKET] ✅ New connection: ${socket.id}`);

  socket.on('join_category', (data) => {
    const { category, user_id } = data;
    socket.join(category);
    console.log(`[SOCKET] User ${user_id} joined category: ${category}`);
  });

  socket.on('disconnect', () => {
    console.log(`[SOCKET] ❌ Disconnected: ${socket.id}`);
  });

  socket.on('error', (error) => {
    console.log(`[SOCKET] ERROR: ${error.message}`);
  });
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.log(`[ERROR] Unhandled error: ${err.message}`);
  res.status(500).json({ 
    error: err.message || 'Internal Server Error',
    timestamp: new Date(),
  });
});

// 404 Handler
app.use((req, res) => {
  console.log(`[404] Not Found: ${req.method} ${req.path}`);
  res.status(404).json({ error: 'Route not found' });
});

// Start Server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`[SERVER] 🚀 Campus Notification Platform running on port ${PORT}`);
  console.log(`[SERVER] Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`[SERVER] Database: ${process.env.MONGODB_URI || 'mongodb://localhost:27017'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[SERVER] SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('[SERVER] Server closed');
    db.close();
    process.exit(0);
  });
});

module.exports = app;
