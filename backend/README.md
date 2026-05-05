# Campus Notification Platform - Backend

Real-time notification system for campus using Node.js, Express, Socket.io, and MongoDB.

## Quick Start

### Prerequisites
- Node.js 18.x LTS
- MongoDB 5.0+
- npm or yarn

### Installation

1. **Install dependencies**
```bash
npm install
```

2. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Start development server**
```bash
npm run dev
```

Server will start on `http://localhost:5000`

## API Endpoints

### Notifications
- `GET /api/notifications` - Get all notifications
- `GET /api/notifications/:id` - Get specific notification
- `GET /api/user/notifications` - Get user's notifications (requires auth)
- `POST /api/notifications` - Create notification (admin only)
- `PUT /api/notifications/:id/read` - Mark as read (requires auth)

### Health Check
- `GET /api/health` - Server health status

## Real-Time Events (Socket.io)

### Client to Server
- `join_category` - Join notification category room
  ```javascript
  socket.emit('join_category', { category: 'placement', user_id: 'user123' })
  ```

### Server to Client
- `new_notification` - Receive new notification in real-time
  ```javascript
  socket.on('new_notification', (notification) => {
    console.log('New notification:', notification);
  })
  ```

## Project Structure

```
backend/
├── src/
│   ├── server.js              # Main Express server
│   ├── middlewares/
│   │   ├── logger.js          # Request logging middleware
│   │   └── auth.js            # JWT authentication middleware
│   ├── models/
│   │   ├── Notification.js    # Notification schema
│   │   ├── User.js            # User schema
│   │   └── NotificationReadStatus.js
│   ├── controllers/
│   │   └── NotificationController.js
│   ├── services/
│   │   └── NotificationService.js
│   └── routes/
│       └── (route files)
├── tests/
│   ├── unit/
│   ├── integration/
│   └── performance/
├── logs/
│   ├── access.log
│   ├── auth.log
│   ├── service.log
│   └── controller.log
├── package.json
├── .env.example
└── README.md
```

## Logging

Comprehensive logging at every middleware stage:
- **access.log** - HTTP request/response logging
- **auth.log** - Authentication attempts
- **service.log** - Service layer operations
- **controller.log** - Controller actions

## Testing

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# With coverage
npm test -- --coverage
```

## Environment Variables

Required variables in `.env`:
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `CORS_ORIGIN` - Frontend URL for CORS
- `SENDGRID_API_KEY` - Email service API key
- `PORT` - Server port (default: 5000)
- `NODE_ENV` - development|production

## Performance Targets

- Notification delivery: <500ms
- API response time: <200ms
- Concurrent users: 10,000+
- System uptime: 99.5%

## Database Schema

### Collections
1. **users** - User accounts and profiles
2. **notifications** - Notification records
3. **notification_read_status** - Read tracking
4. **audit_log** - Audit trail

## Security Features

- ✅ JWT-based authentication
- ✅ Password hashing with bcrypt
- ✅ HTTPS/TLS encryption
- ✅ Rate limiting
- ✅ CORS protection
- ✅ Helmet security headers
- ✅ Input validation
- ✅ SQL injection protected (MongoDB)

## Deployment

See [Stage 6](../docs/STAGE_6_CONCLUSION_AND_FUTURE_SCOPE.md) for deployment guidelines.

## Contributing

1. Create a new branch
2. Make your changes
3. Write tests
4. Submit a pull request

## License

MIT

## Support

For issues and questions, refer to:
- [Stage 4: Implementation](../docs/STAGE_4_IMPLEMENTATION.md)
- [Stage 5: Testing](../docs/STAGE_5_TESTING_AND_RESULTS.md)
- GitHub Issues
