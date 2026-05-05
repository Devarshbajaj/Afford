# Stage 3: Design & Architecture (Naksha)

## System Architecture

### High-Level Architecture Diagram
```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Layer (React)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │  Auth Page   │  │  Dashboard   │  │  Notifications  │   │
│  │  (Login)     │  │  (View All)  │  │  (Real-Time)    │   │
│  └──────────────┘  └──────────────┘  └─────────────────┘   │
└─────────────────┬───────────────────────────────────────────┘
                  │ (Socket.io WebSocket + REST API)
┌─────────────────┴───────────────────────────────────────────┐
│              Application Layer (Express.js)                 │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Middleware: Logger, Auth Guard, Error Handler     │   │
│  │  ├─ Request Logging Middleware                      │   │
│  │  ├─ JWT Authentication Middleware                  │   │
│  │  └─ Error Handling Middleware                       │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │Auth Routes   │  │Notification  │  │Admin Routes  │      │
│  │(Login/Reg)   │  │Routes (Get,  │  │(Send, Stats) │      │
│  │              │  │Create, etc.) │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │Auth Service  │  │Notification  │  │Socket Service│      │
│  │(JWT logic)   │  │Service       │  │(Broadcast)   │      │
│  │              │  │              │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────┬───────────────────────────────────────────┘
                  │ (Query & Update)
┌─────────────────┴───────────────────────────────────────────┐
│                  Data Layer (Persistence)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  MongoDB     │  │    Redis     │  │ Message Queue│      │
│  │  (Primary DB)│  │  (Cache)     │  │  (RabbitMQ)  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## Database Schema (ER - Entity Relationship Diagram)

### Collections (MongoDB)

#### 1. Users Collection
```
users
├── _id: ObjectId (Primary Key)
├── email: String (Unique)
├── password: String (Hashed)
├── name: String
├── college_id: String (Unique)
├── year: Number (1-4)
├── branch: String (CS, EC, ME, etc.)
├── role: String (student, admin, faculty)
├── preferences: {
│   └── notification_categories: [String] (placement, events, results)
│   └── email_notifications: Boolean
│   └── email_digest_frequency: String (instant, daily, weekly)
│}
├── is_active: Boolean
├── created_at: Date
├── updated_at: Date
└── last_login: Date
```

#### 2. Notifications Collection
```
notifications
├── _id: ObjectId (Primary Key)
├── title: String
├── description: String
├── category: String (placement, event, result)
├── priority: String (high, medium, low)
├── sender_id: ObjectId (FK: users)
├── sender_role: String (admin, faculty)
├── target_audience: {
│   ├── year: [Number] (which years)
│   ├── branch: [String] (which branches)
│   └── users: [ObjectId] (specific user IDs)
│}
├── content: {
│   ├── body: String
│   ├── image_url: String (optional)
│   ├── action_url: String (optional link)
│   └── attachments: [String] (file URLs)
│}
├── status: String (draft, published, archived)
├── scheduled_time: Date (optional)
├── published_at: Date
├── expires_at: Date
├── delivery_status: {
│   ├── total_recipients: Number
│   ├── delivered: Number
│   ├── opened: Number
│   └── failed: Number
│}
├── created_at: Date
├── updated_at: Date
└── deleted_at: Date (soft delete)
```

#### 3. NotificationReadStatus Collection
```
notification_read_status
├── _id: ObjectId (Primary Key)
├── notification_id: ObjectId (FK: notifications)
├── user_id: ObjectId (FK: users)
├── is_read: Boolean
├── read_at: Date (nullable)
├── opened_count: Number
├── last_opened_at: Date
├── created_at: Date
└── updated_at: Date
```

#### 4. Placements Collection
```
placements
├── _id: ObjectId (Primary Key)
├── company_name: String
├── notification_id: ObjectId (FK: notifications)
├── job_title: String
├── ctc: String
├── location: String
├── eligibility: {
│   ├── min_cgpa: Number
│   ├── allowed_branches: [String]
│   └── allowed_years: [Number]
│}
├── registration_deadline: Date
├── interview_date: Date
├── status: String (open, closed, completed)
├── created_at: Date
└── updated_at: Date
```

#### 5. AuditLog Collection
```
audit_log
├── _id: ObjectId (Primary Key)
├── user_id: ObjectId (FK: users - who performed action)
├── action_type: String (LOGIN, SEND_NOTIFICATION, READ, etc.)
├── resource_type: String (NOTIFICATION, USER, PLACEMENT)
├── resource_id: ObjectId (which resource)
├── details: String (specific details)
├── status: String (success, failure)
├── ip_address: String
├── user_agent: String
├── timestamp: Date
└── duration_ms: Number (how long action took)
```

### Database Relationships
```
users (1) ──┬── (Many) notification_read_status (Many) ── (1) notifications
            │
            ├── (1) placements (Many)
            │
            ├── (Many) audit_log (where user_id = sender)
            │
            └── (Many) notifications (where sender_id = user)
```

---

## System Flow Diagrams

### User Registration Flow
```
Start
  │
  ├─→ User enters email & password
  │
  ├─→ Validation (email exists? strong password?)
  │      │ ✓ Pass
  │      └─ Fail → Return error
  │
  ├─→ Hash password using bcrypt
  │
  ├─→ Store in MongoDB (users collection)
  │
  ├─→ Send verification email
  │
  ├─→ User clicks verification link
  │
  ├─→ Mark email as verified
  │
  ├─→ Create JWT token
  │
  └─→ End (User logged in)
```

### Notification Delivery Flow
```
Start (Admin sends notification)
  │
  ├─→ Admin fills form (title, category, target audience)
  │
  ├─→ Validation (required fields? valid category?)
  │
  ├─→ Store notification in MongoDB
  │      [Publishing middleware logs action]
  │
  ├─→ Query target users (based on year, branch, category preferences)
  │
  ├─→ Create NotificationReadStatus records for each user
  │
  ├─→ Emit Socket.io event to connected users in target category rooms
  │      [Socket delivery middleware logs broadcast]
  │
  ├─→ Store in Redis cache (for quick retrieval)
  │
  ├─→ Send email to users (via SendGrid) in background
  │      [Email service middleware logs email dispatch]
  │
  ├─→ Update delivery_status (delivered count)
  │      [Completion middleware logs final status]
  │
  └─→ End (Notification sent to all targets)
```

### Real-Time Notification Display Flow
```
Start (User opens dashboard)
  │
  ├─→ React component mounts
  │
  ├─→ Establish Socket.io connection (with JWT auth)
  │      [Connection middleware logs new connection]
  │
  ├─→ Join Socket.io rooms for user's subscribed categories
  │      (e.g., "placements", "events", "results")
  │
  ├─→ Fetch existing notifications from API
  │
  ├─→ Display notifications in UI
  │
  ├─→ Listen for Socket.io "new_notification" event
  │
  ├─→ User receives real-time notification
  │      [Real-time middleware logs receipt]
  │
  ├─→ React updates UI immediately (no page reload)
  │
  ├─→ User clicks notification to read
  │      [Read status middleware updates DB]
  │
  └─→ End
```

---

## Middleware Logging Strategy

### Middleware Sequence (Request → Response)

```
User Request
  │
  ├─→ [Logger Middleware]
  │    └─ Log: timestamp, method, path, query params
  │
  ├─→ [Authentication Middleware]
  │    ├─ Verify JWT token
  │    └─ Log: auth success/failure, user_id
  │
  ├─→ [Authorization Middleware]
  │    └─ Check if user has permission for resource
  │
  ├─→ [Rate Limiting Middleware]
  │    └─ Check if user exceeded request limit
  │
  ├─→ [Business Logic (Controller/Service)]
  │    ├─ Perform database operations
  │    └─ Log: operation details, DB queries, duration
  │
  ├─→ [Response Formatting Middleware]
  │    └─ Format response (success/error)
  │
  ├─→ [Audit Log Middleware]
  │    └─ Store action in audit_log collection
  │
  └─→ Response sent to client
```

### Logging Levels
- **DEBUG**: Low-level information (variable values, query details)
- **INFO**: General information (user login, notification sent)
- **WARN**: Warnings (slow query, high error rate)
- **ERROR**: Error conditions (failed operation, DB connection issue)

---

## Component Architecture (Frontend)

### React Components
```
App
├── AuthPages
│   ├── LoginPage
│   ├── RegisterPage
│   └── ForgotPasswordPage
├── DashboardLayout
│   ├── Sidebar (Navigation, Category Filter)
│   ├── NotificationFeed
│   │   ├── NotificationCard
│   │   ├── NotificationDetail (Modal)
│   │   └── SearchFilter
│   ├── UserPreferences
│   │   ├── NotificationSettings
│   │   └── CategoryToggle
│   └── UserProfile
├── AdminPages (Role-based)
│   ├── SendNotificationForm
│   ├── NotificationAnalytics
│   ├── UserManagement
│   └── ScheduleNotification
└── CommonComponents
    ├── Header (Logo, Logout)
    ├── Footer
    ├── Toast
    ├── Modal
    └── Loading Spinner
```

---

## UI Wireframes (ASCII Art)

### Student Dashboard
```
┌────────────────────────────────────────────────────────────┐
│ 🏫 Campus Notifications    🔔 Bell Icon    👤 Profile | 🚪 Logout
├─────────────────┬──────────────────────────────────────────┤
│ SIDEBAR         │  NOTIFICATION FEED                       │
├─────────────────┤                                          │
│ ▸ All (12)      │  📌 NEW                                 │
│ ▸ Placements (3)│  ┌─────────────────────────────────┐   │
│ ▸ Events (5)    │  │ Google Hiring Drive - Day 1     │   │
│ ▸ Results (4)   │  │ ⏰ Today at 2:30 PM              │   │
│                 │  │ [View Details] [Mark as Read]   │   │
│ FILTER          │  └─────────────────────────────────┘   │
│ □ Unread only   │                                          │
│ □ This week     │  ┌─────────────────────────────────┐   │
│                 │  │ Tech Fest 2026 Registration    │   │
│ MY SETTINGS     │  │ ⏰ 3 days ago                    │   │
│ [Preferences]   │  │ [View Details]                  │   │
│ [Logout]        │  └─────────────────────────────────┘   │
│                 │                                          │
└─────────────────┴──────────────────────────────────────────┘
```

### Admin Send Notification Page
```
┌────────────────────────────────────────────────────────────┐
│ 📨 Send Notification                                  👤 Admin
├────────────────────────────────────────────────────────────┤
│                                                            │
│ NOTIFICATION DETAILS                                       │
│ Title: [________________]                                │
│ Category: [Placements ▼]                                │
│ Priority: [High ▼]                                       │
│                                                            │
│ Message: [________________                              │
│           ________________                              │
│           ________________]                             │
│                                                            │
│ TARGET AUDIENCE                                            │
│ ☑ All Students   ☐ Year 1   ☐ Year 2   ☐ Year 3       │
│ ☐ Year 4                                                │
│ Branch: [All Branches ▼]                               │
│                                                            │
│ SCHEDULING                                                 │
│ Send Now ◉  Schedule ◯ [Pick date/time]                │
│                                                            │
│ ┌      ┐  ┌      ┐                                        │
│ │ Send │  │Draft │                                        │
│ └      ┘  └      ┘                                        │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

---

## API Endpoints (REST)

### Authentication Routes
```
POST   /api/auth/register          - Register new user
POST   /api/auth/login             - Login user (return JWT)
POST   /api/auth/refresh-token     - Refresh JWT token
POST   /api/auth/logout            - Logout user
POST   /api/auth/forgot-password   - Forgot password email
```

### Notification Routes (User)
```
GET    /api/notifications          - Get all notifications (with filters)
GET    /api/notifications/:id      - Get specific notification
PUT    /api/notifications/:id/read - Mark notification as read
DELETE /api/notifications/:id      - Delete notification (soft delete)
POST   /api/notifications/search   - Search notifications
```

### Notification Routes (Admin)
```
POST   /api/notifications          - Create & send notification
PUT    /api/notifications/:id      - Edit notification (if not sent)
GET    /api/notifications/:id/analytics - Get delivery stats
DELETE /api/notifications/:id      - Delete notification
```

### User Preferences Routes
```
GET    /api/users/me               - Get current user profile
PUT    /api/users/me               - Update user profile
GET    /api/users/preferences      - Get notification preferences
PUT    /api/users/preferences      - Update notification preferences
```

---

## Stage 3 Deliverables ✅
- [x] System architecture diagram documented
- [x] Database schema (ER diagram) designed
- [x] System flow diagrams created
- [x] Middleware logging strategy defined
- [x] Frontend component architecture planned
- [x] UI wireframes sketched
- [x] API endpoints documented

---

**Next Stage**: Stage 4 - Implementation (Coding, setup, feature development)
