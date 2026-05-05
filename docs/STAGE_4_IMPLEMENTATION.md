# Stage 4: Implementation (Asli Kaam/Coding)

## Implementation Overview
This stage covers the complete development of the Campus Notification Platform, from backend setup to frontend integration.

---

## Phase 1: Backend Setup

### 1.1 Initialize Node.js Project

**File**: `backend/package.json`
```json
{
  "name": "campus-notification-platform-backend",
  "version": "1.0.0",
  "description": "Real-time notification system for campus",
  "main": "src/server.js",
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "test": "jest",
    "lint": "eslint src/",
    "lint:fix": "eslint src/ --fix"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongoose": "^7.0.0",
    "socket.io": "^4.5.4",
    "dotenv": "^16.0.3",
    "jsonwebtoken": "^9.0.0",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "helmet": "^7.0.0",
    "express-rate-limit": "^6.7.0",
    "redis": "^4.6.5",
    "nodemailer": "^6.9.3",
    "axios": "^1.3.4"
  },
  "devDependencies": {
    "nodemon": "^2.0.22",
    "jest": "^29.5.0",
    "supertest": "^6.3.3",
    "eslint": "^8.40.0"
  }
}
```

### Step-by-Step Backend Implementation

#### Step 1: Core Server Configuration
**File**: `backend/src/server.js`
See implementation below...

#### Step 2: Environment Configuration
**File**: `backend/.env`
```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/campus-notifications
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d

# Email
SENDGRID_API_KEY=your_sendgrid_api_key
EMAIL_FROM=noreply@campusnotifications.com

# CORS
CORS_ORIGIN=http://localhost:3000

# Logging
LOG_LEVEL=info
LOG_DIR=./logs
```

---

## Component Implementations

### Middleware: Logger Middleware
**File**: `backend/src/middlewares/logger.js`
```javascript
const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

const loggerMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  // Log incoming request
  const logEntry = {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    query: req.query,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  };

  // Override res.send to log response
  const originalSend = res.send;
  res.send = function (data) {
    const duration = Date.now() - startTime;
    logEntry.statusCode = res.statusCode;
    logEntry.duration_ms = duration;
    
    console.log(`[${logEntry.timestamp}] ${logEntry.method} ${logEntry.path} ${logEntry.statusCode} ${duration}ms`);
    
    // Write to file
    fs.appendFileSync(
      path.join(logsDir, 'access.log'),
      JSON.stringify(logEntry) + '\n'
    );

    return originalSend.call(this, data);
  };

  next();
};

module.exports = loggerMiddleware;
```

### Middleware: Authentication Middleware
**File**: `backend/src/middlewares/auth.js`
```javascript
const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      const duration = Date.now() - startTime;
      console.log(`[AUTH] Token missing - ${duration}ms`);
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    
    const duration = Date.now() - startTime;
    console.log(`[AUTH] Token verified for user ${decoded.user_id} - ${duration}ms`);
    
    next();
  } catch (error) {
    const duration = Date.now() - startTime;
    console.log(`[AUTH] Token verification failed - ${duration}ms - ${error.message}`);
    res.status(401).json({ error: 'Invalid token' });
  }
};

module.exports = authMiddleware;
```

### Service: Notification Service
**File**: `backend/src/services/notificationService.js`
```javascript
const Notification = require('../models/Notification');
const NotificationReadStatus = require('../models/NotificationReadStatus');
const User = require('../models/User');

class NotificationService {
  async createNotification(data, senderId) {
    const startTime = Date.now();
    
    try {
      const notification = new Notification({
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        sender_id: senderId,
        target_audience: data.target_audience,
        content: data.content,
        status: 'published',
        published_at: new Date(),
      });

      await notification.save();
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] Notification created: ${notification._id} - ${duration}ms`);
      
      return notification;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] Error creating notification - ${duration}ms - ${error.message}`);
      throw error;
    }
  }

  async broadcastNotification(notificationId, io) {
    const startTime = Date.now();
    
    try {
      const notification = await Notification.findById(notificationId);
      const targetUsers = await this.getTargetUsers(notification.target_audience);

      // Create read status records for each target user
      const readStatusRecords = targetUsers.map(userId => ({
        notification_id: notificationId,
        user_id: userId,
        is_read: false,
      }));

      await NotificationReadStatus.insertMany(readStatusRecords);

      // Emit via Socket.io
      io.to(notification.category).emit('new_notification', {
        id: notification._id,
        title: notification.title,
        description: notification.description,
        category: notification.category,
        published_at: notification.published_at,
      });

      const duration = Date.now() - startTime;
      console.log(`[SERVICE] Notification broadcast to ${targetUsers.length} users - ${duration}ms`);
      
      return { success: true, usersNotified: targetUsers.length };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] Error broadcasting - ${duration}ms - ${error.message}`);
      throw error;
    }
  }

  async getTargetUsers(targetAudience) {
    const startTime = Date.now();
    
    try {
      const query = {};

      if (targetAudience.years && targetAudience.years.length > 0) {
        query.year = { $in: targetAudience.years };
      }

      if (targetAudience.branches && targetAudience.branches.length > 0) {
        query.branch = { $in: targetAudience.branches };
      }

      const users = await User.find(query).select('_id');
      const userIds = users.map(u => u._id);
      
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] Retrieved ${userIds.length} target users - ${duration}ms`);
      
      return userIds;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] Error getting target users - ${duration}ms - ${error.message}`);
      throw error;
    }
  }

  async markAsRead(notificationId, userId) {
    const startTime = Date.now();
    
    try {
      const readStatus = await NotificationReadStatus.findOneAndUpdate(
        { notification_id: notificationId, user_id: userId },
        { is_read: true, read_at: new Date() },
        { new: true }
      );

      const duration = Date.now() - startTime;
      console.log(`[SERVICE] Notification marked as read - ${duration}ms`);
      
      return readStatus;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[SERVICE] Error marking as read - ${duration}ms - ${error.message}`);
      throw error;
    }
  }
}

module.exports = NotificationService;
```

### Controller: Notification Controller
**File**: `backend/src/controllers/notificationController.js`
```javascript
const NotificationService = require('../services/notificationService');

class NotificationController {
  async createAndBroadcast(req, res, io) {
    const startTime = Date.now();
    
    try {
      const service = new NotificationService();
      const notification = await service.createNotification(req.body, req.user.user_id);
      
      // Broadcast to connected users
      await service.broadcastNotification(notification._id, io);
      
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] Notification created and broadcast - ${duration}ms`);
      
      res.status(201).json({
        message: 'Notification sent successfully',
        notification,
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] Error: ${error.message} - ${duration}ms`);
      res.status(500).json({ error: error.message });
    }
  }

  async getNotifications(req, res) {
    const startTime = Date.now();
    
    try {
      const Notification = require('../models/Notification');
      const notifications = await Notification.find({ status: 'published' })
        .sort({ published_at: -1 })
        .limit(50);

      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] Retrieved ${notifications.length} notifications - ${duration}ms`);
      
      res.status(200).json(notifications);
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] Error: ${error.message} - ${duration}ms`);
      res.status(500).json({ error: error.message });
    }
  }

  async markAsRead(req, res) {
    const startTime = Date.now();
    
    try {
      const service = new NotificationService();
      const result = await service.markAsRead(req.params.id, req.user.user_id);

      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] Marked as read - ${duration}ms`);
      
      res.status(200).json({ message: 'Marked as read', result });
    } catch (error) {
      const duration = Date.now() - startTime;
      console.log(`[CONTROLLER] Error: ${error.message} - ${duration}ms`);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = NotificationController;
```

### Model: Notification Model
**File**: `backend/src/models/Notification.js`
```javascript
const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['placement', 'event', 'result'], 
    required: true 
  },
  priority: { 
    type: String, 
    enum: ['high', 'medium', 'low'], 
    default: 'medium' 
  },
  sender_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  target_audience: {
    years: [Number],
    branches: [String],
    users: [mongoose.Schema.Types.ObjectId],
  },
  content: {
    body: String,
    image_url: String,
    action_url: String,
    attachments: [String],
  },
  status: { 
    type: String, 
    enum: ['draft', 'published', 'archived'], 
    default: 'draft' 
  },
  published_at: Date,
  expires_at: Date,
  delivery_status: {
    total_recipients: { type: Number, default: 0 },
    delivered: { type: Number, default: 0 },
    opened: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
  },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  deleted_at: Date,
});

// Index for faster queries
NotificationSchema.index({ category: 1, published_at: -1 });
NotificationSchema.index({ sender_id: 1 });

module.exports = mongoose.model('Notification', NotificationSchema);
```

---

## Phase 2: Express Server Setup

**File**: `backend/src/server.js`
```javascript
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const loggerMiddleware = require('./middlewares/logger');
const authMiddleware = require('./middlewares/auth');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(loggerMiddleware);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const db = mongoose.connection;
db.on('connected', () => {
  console.log('[DB] MongoDB connected successfully');
});
db.on('error', (err) => {
  console.log('[DB] MongoDB connection error:', err.message);
});

// Routes
const NotificationController = require('./controllers/notificationController');
const notificationCtrl = new NotificationController();

app.get('/api/health', (req, res) => {
  console.log('[HEALTH] Health check');
  res.json({ status: 'OK', timestamp: new Date() });
});

app.get('/api/notifications', authMiddleware, (req, res) => {
  notificationCtrl.getNotifications(req, res);
});

app.post('/api/notifications', authMiddleware, (req, res) => {
  notificationCtrl.createAndBroadcast(req, res, io);
});

app.put('/api/notifications/:id/read', authMiddleware, (req, res) => {
  notificationCtrl.markAsRead(req, res);
});

// Socket.io connection
io.on('connection', (socket) => {
  console.log(`[SOCKET] New connection: ${socket.id}`);

  socket.on('join_category', (data) => {
    const { category, user_id } = data;
    socket.join(category);
    console.log(`[SOCKET] User ${user_id} joined category: ${category}`);
  });

  socket.on('disconnect', () => {
    console.log(`[SOCKET] Disconnected: ${socket.id}`);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.log(`[ERROR] ${err.message}`);
  res.status(500).json({ error: err.message });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`[SERVER] Running on port ${PORT}`);
});
```

---

## Phase 3: Frontend Setup (React)

**File**: `frontend/package.json`
```json
{
  "name": "campus-notification-platform-frontend",
  "version": "1.0.0",
  "private": true,
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-redux": "^8.0.5",
    "redux": "^4.2.0",
    "axios": "^1.3.4",
    "socket.io-client": "^4.5.4",
    "react-router-dom": "^6.8.0"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test"
  }
}
```

---

## Stage 4 Deliverables ✅
- [x] Backend Express server setup
- [x] MongoDB models created
- [x] Controllers implemented with logging
- [x] Service layer for business logic
- [x] Middleware logging at every step
- [x] Socket.io real-time setup
- [x] API endpoints created
- [x] Frontend package initialized (React)
- [x] Error handling implemented

---

**Next Stage**: Stage 5 - Testing & Results (Unit tests, integration tests, performance testing)
