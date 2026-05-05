# Campus Notification Platform - Frontend

Modern React-based frontend for real-time student notifications.

## Quick Start

### Prerequisites
- Node.js 18.x LTS
- npm or yarn

### Installation

```bash
npm install
```

### Development Server

```bash
npm start
```

Opens `http://localhost:3000`

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── NotificationCard.jsx
│   │   ├── NotificationFeed.jsx
│   │   ├── AdminDashboard.jsx
│   │   └── UserSettings.jsx
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── AdminPage.jsx
│   ├── redux/
│   │   ├── slices/
│   │   ├── store.js
│   │   └── actions/
│   ├── services/
│   │   ├── api.js
│   │   └── socket.js
│   ├── styles/
│   ├── App.jsx
│   └── index.js
├── public/
├── package.json
└── README.md
```

## Available Scripts

```bash
# Development
npm start

# Build for production
npm run build

# Run tests
npm test

# Eject (one-way operation - be careful!)
npm run eject
```

## Features

- ✅ Real-time notifications
- ✅ User authentication (login/register)
- ✅ Notification preferences
- ✅ Admin notification sending
- ✅ Responsive design
- ✅ Socket.io integration

## API Integration

### Environment Variables

Create `.env`:
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

### API Endpoints (Used)

- `GET /api/notifications` - Fetch notifications
- `POST /api/notifications` - Send notification (admin)
- `PUT /api/notifications/:id/read` - Mark as read
- `GET /api/user/notifications` - User's notifications

## Real-Time Socket Events

### Receiving
```javascript
socket.on('new_notification', (notification) => {
  // Handle new notification
});
```

### Sending
```javascript
socket.emit('join_category', {
  category: 'placement',
  user_id: 'user123'
});
```

## Dependencies

- `react` - UI framework
- `react-redux` - State management
- `socket.io-client` - Real-time communication
- `axios` - HTTP client
- `react-router-dom` - Routing

## Development Notes

- Components are functional with hooks
- Redux for global state
- Socket.io for real-time updates
- Axios for API calls

## Building for Production

```bash
npm run build
```

Creates optimized build in `build/` folder.

## Deployment

Deploy to:
- Vercel (recommended for React)
- Netlify
- GitHub Pages
- AWS S3 + CloudFront

---

**Status**: Scaffolded and ready for development
**Next**: Implement React components as per Stage 3 wireframes
