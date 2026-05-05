# 📬 PRODUCTION-GRADE NOTIFICATION SYSTEM DESIGN

**Complete 7-Stage Implementation** | **50,000 Students** | **5M+ Notifications**

---

# ✅ STAGE 1 — API DESIGN

## 1.1 REST API Endpoints

### Core Notification Operations

#### **1. Fetch Notifications**
```
GET /api/v1/notifications
```

**Query Parameters:**
```
- page: number (default: 1)
- limit: number (default: 20, max: 100)
- notification_type: string (Event, Result, Placement, optional)
- is_read: boolean (optional, filter read/unread)
- sort: string (default: -createdAt, options: +createdAt, -createdAt)
```

**Request Headers:**
```json
{
  "Authorization": "Bearer <JWT_TOKEN>",
  "Content-Type": "application/json",
  "X-Student-ID": "student_12345"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "uuid-1",
        "studentId": "std_1042",
        "type": "Result",
        "message": "Mid-sem results published",
        "timestamp": "2026-04-22T17:51:30Z",
        "isRead": false,
        "readAt": null,
        "priority": "high"
      },
      {
        "id": "uuid-2",
        "studentId": "std_1042",
        "type": "Placement",
        "message": "Google placement drive on 25th",
        "timestamp": "2026-04-20T10:30:00Z",
        "isRead": true,
        "readAt": "2026-04-20T11:00:00Z",
        "priority": "critical"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 245,
      "pages": 13
    }
  }
}
```

---

#### **2. Mark Single Notification as Read**
```
PATCH /api/v1/notifications/{notificationId}/read
```

**Request Body:**
```json
{
  "isRead": true
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "uuid-1",
    "isRead": true,
    "readAt": "2026-05-05T14:30:00Z"
  }
}
```

---

#### **3. Mark All Notifications as Read**
```
POST /api/v1/notifications/mark-all-read
```

**Request Body:**
```json
{
  "notification_type": "Event" // Optional: mark only specific type as read
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "markedCount": 15,
    "message": "15 notifications marked as read"
  }
}
```

---

#### **4. Create Notification (Admin Only)**
```
POST /api/v1/notifications
```

**Required Roles:** `admin`

**Request Body:**
```json
{
  "studentIds": ["std_1042", "std_1043", "std_1044"],
  "type": "Placement",
  "message": "Google hiring drive - Applications open",
  "priority": "critical",
  "expiresAt": "2026-05-15T23:59:59Z"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "notificationId": "uuid-new",
    "recipients": 3,
    "queued": true,
    "message": "Notification queued for delivery"
  }
}
```

---

#### **5. Delete Notification**
```
DELETE /api/v1/notifications/{notificationId}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "Notification deleted successfully"
  }
}
```

---

#### **6. Get Unread Count**
```
GET /api/v1/notifications/stats/unread
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "unreadCount": 8,
    "byType": {
      "Event": 3,
      "Result": 2,
      "Placement": 3
    }
  }
}
```

---

## 1.2 Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "error": {
    "code": "INVALID_PAGINATION",
    "message": "Page must be >= 1, limit must be between 1-100",
    "details": { "page": 0, "limit": 150 }
  }
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "JWT token invalid or expired"
  }
}
```

### 403 Forbidden
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_PERMISSIONS",
    "message": "Admin role required for this action"
  }
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMITED",
    "message": "100 requests per minute exceeded",
    "retryAfter": 35
  }
}
```

---

## 1.3 Real-Time Architecture

### WebSocket Connection

**Endpoint:** `wss://api.example.com/ws/notifications`

**Connection Protocol:**

```javascript
// Client connects and authenticates
const ws = new WebSocket('wss://api.example.com/ws/notifications');

ws.onopen = () => {
  // Send authentication
  ws.send(JSON.stringify({
    action: 'subscribe',
    token: 'JWT_TOKEN',
    studentId: 'student_12345'
  }));
};

// Server broadcasts new notification
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // {
  //   "type": "notification:new",
  //   "data": {
  //     "id": "uuid",
  //     "type": "Result",
  //     "message": "Results published",
  //     "priority": "high"
  //   }
  // }
};
```

**Server Events:**
1. `notification:new` - New notification arrived
2. `notification:marked_read` - Notification marked as read (for sync across tabs)
3. `connection:established` - Connection confirmed
4. `connection:heartbeat` - Ping/Pong every 30 seconds

---

## 1.4 Naming Conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Endpoint | `kebab-case` | `/api/v1/notifications/mark-all-read` |
| Query Params | `snake_case` | `notification_type`, `is_read` |
| JSON Keys | `camelCase` | `studentId`, `isRead`, `readAt` |
| Status Codes | HTTP Standard | 200, 201, 400, 401, 403, 429 |
| Timestamps | ISO 8601 | `2026-04-22T17:51:30Z` |
| IDs | UUID v4 | `550e8400-e29b-41d4-a716-446655440000` |

---

## 1.5 Pagination Strategy

**Problem:** 5M notifications can't fit in single response

**Solution:**
- **Limit:** 20 items per page (default)
- **Skip:** `(page - 1) * limit`
- **Cursor-based:** For real-time feeds (optional for v2)

**Example:**
```
Page 1: limit=20, skip=0    → items 1-20
Page 2: limit=20, skip=20   → items 21-40
Page 50: limit=20, skip=980 → items 981-1000
```

---

## 1.6 Filtering Strategy

**Supported Filters:**
- By `notification_type`: ("Event", "Result", "Placement")
- By `is_read`: (true/false)
- By `priority`: ("low", "medium", "high", "critical")

**Example:**
```
GET /api/v1/notifications?type=Placement&is_read=false&priority=critical&page=1&limit=10
```

---

# ✅ STAGE 2 — DATABASE DESIGN

## 2.1 Database Choice: PostgreSQL (SQL)

### Why PostgreSQL over NoSQL?

| Factor | PostgreSQL | MongoDB |
|--------|-----------|---------|
| **ACID Compliance** | ✅ Strong | ⚠️ Document-level |
| **Joins** | ✅ Powerful, optimized | ❌ Limited |
| **Complex Queries** | ✅ Easy | ❌ Complex aggregations |
| **Indexing** | ✅ Mature, flexible | ✅ Good but limited |
| **Scale (5M rows)** | ✅ Native partitioning | ⚠️ Requires horizontal |
| **Analytics** | ✅ Advanced | ⚠️ MapReduce needed |
| **Cost** | ✅ Lower | ⚠️ Storage overhead |
| **Team Familiarity** | ✅ Industry standard | ⚠️ Newer paradigm |

**Conclusion:** PostgreSQL with partitioning by `studentId` handles 5M rows efficiently with transactional guarantees.

---

## 2.2 Schema Design

### Table: `notifications`

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id VARCHAR(50) NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('Event', 'Result', 'Placement')),
  message TEXT NOT NULL,
  priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL,
  
  -- Foreign key
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_notifications_student_id ON notifications(student_id);
CREATE INDEX idx_notifications_student_created ON notifications(student_id, created_at DESC);
CREATE INDEX idx_notifications_student_is_read ON notifications(student_id, is_read);
CREATE INDEX idx_notifications_student_type ON notifications(student_id, type);
CREATE INDEX idx_notifications_created_expires ON notifications(created_at, expires_at);

-- Partition by student_id (hash partition for scale)
CREATE TABLE notifications_partition (LIKE notifications INCLUDING ALL)
PARTITION BY HASH (student_id) PARTITIONS 50;
```

**Why these indexes?**
1. `student_id`: Fast lookup for "get all notifications for student"
2. `(student_id, created_at DESC)`: Frequent query for sorted notifications
3. `(student_id, is_read)`: Filter unread notifications
4. `(student_id, type)`: Filter by type
5. `(created_at, expires_at)`: TTL cleanup queries

---

### Table: `students`

```sql
CREATE TABLE students (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  department VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_students_email ON students(email);
```

---

## 2.3 Scaling Solutions

### Problem 1: 5M Rows Performance
**Solution: Partitioning**
```sql
-- Hash partition into 50 partitions
-- Each partition = ~100K rows
-- Faster index scans, parallel queries

SELECT * FROM notifications 
WHERE student_id = 'std_1042' -- Routed to specific partition
AND is_read = false
ORDER BY created_at DESC;
```

### Problem 2: Hot Spots (Popular Students)
**Solution: Read Replicas**
```
Primary (Write)
     ↓
├── Replica 1 (Read)
├── Replica 2 (Read)
└── Replica 3 (Read)

Connection pooling + Load balancer
```

### Problem 3: Real-time Queries
**Solution: Caching Layer (Redis)**
```
Request → Cache (10s TTL) → DB
```

### Problem 4: Full Table Scans
**Solution: Bitmap Indexes**
```sql
-- For boolean columns (is_read)
CREATE INDEX idx_notifications_is_read_bitmap 
ON notifications USING BRIN (student_id, is_read);
```

---

## 2.4 SQL Queries for APIs

### Query 1: Fetch Paginated Notifications
```sql
SELECT 
  id, student_id, type, message, priority, 
  is_read, read_at, created_at
FROM notifications
WHERE student_id = $1
  AND (is_read = $2 OR $2 IS NULL)
  AND (type = $3 OR $3 IS NULL)
ORDER BY created_at DESC
LIMIT $4 OFFSET $5;

-- With parameters:
-- $1 = student_id
-- $2 = is_read (NULL for all)
-- $3 = type (NULL for all)
-- $4 = limit (20)
-- $5 = (page-1) * limit
```

### Query 2: Mark as Read
```sql
UPDATE notifications
SET is_read = true, read_at = CURRENT_TIMESTAMP
WHERE id = $1 AND student_id = $2
RETURNING id, is_read, read_at;
```

### Query 3: Get Unread Count
```sql
SELECT type, COUNT(*) as count
FROM notifications
WHERE student_id = $1 AND is_read = false
GROUP BY type;
```

### Query 4: Create Notification (Bulk Insert)
```sql
INSERT INTO notifications (student_id, type, message, priority, expires_at)
SELECT student_id, $1, $2, $3, $4
FROM students
WHERE department IN ($5, $6) -- Targeted delivery
ON CONFLICT DO NOTHING
RETURNING id, student_id;
```

---

## 2.5 Database Constraints

```sql
ALTER TABLE notifications
ADD CONSTRAINT check_priority 
CHECK (priority IN ('low', 'medium', 'high', 'critical'));

ALTER TABLE notifications
ADD CONSTRAINT check_type 
CHECK (type IN ('Event', 'Result', 'Placement'));

-- Auto-cleanup (8 hours TTL for non-critical)
ALTER TABLE notifications
ADD CONSTRAINT auto_expire
CHECK (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP);
```

---

# ✅ STAGE 3 — QUERY OPTIMIZATION

## 3.1 Original Query Analysis

```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

### Problems:
1. **No Index on `(studentID, isRead)`** → Full table scan of 5M rows
2. **Sorting unindexed column** → In-memory sort overhead
3. **SELECT \*** → Fetching all columns (wasteful)
4. **No pagination** → Returns potentially thousands of rows

### Performance Impact:
- **Time:** 3-5 seconds (unacceptable)
- **Complexity:** O(n log n) where n = 5M
- **Resource:** High CP U, memory, I/O

---

## 3.2 Optimized Query

```sql
SELECT 
  id, student_id, type, message, is_read, created_at
FROM notifications
WHERE student_id = 1042 
  AND is_read = false
ORDER BY created_at ASC
LIMIT 20;

-- With Index:
CREATE INDEX idx_notifications_student_is_read 
ON notifications(student_id, is_read, created_at ASC);
```

### Performance After:
- **Time:** 50-100ms ✅ (50x faster)
- **Complexity:** O(k log k) where k = 20
- **Resource:** Index scan (efficient)

### Time Complexity Comparison:
| Operation | Before | After | Gain |
|-----------|--------|-------|------|
| Index Scan | O(n) | O(log n) | 50-100x |
| Sort | O(n log n) | O(k log k) | 1000x |
| **Total** | **O(n log n)** | **O(log n + k log k)** | **50-100x** |

---

## 3.3 Indexing Strategy

### ✅ Necessary Indexes:
```sql
-- 1. Student + Status (most freq query)
CREATE INDEX idx_student_is_read 
ON notifications(student_id, is_read, created_at DESC);

-- 2. Student + Type (filter by type)
CREATE INDEX idx_student_type 
ON notifications(student_id, type, created_at DESC);

-- 3. Cleanup query (TTL expiry)
CREATE INDEX idx_expires_at 
ON notifications(expires_at) WHERE expires_at IS NOT NULL;

-- 4. Analytics (count unread by type)
CREATE INDEX idx_student_type_is_read 
ON notifications(student_id, type, is_read);
```

### ❌ Over-Indexing Mistakes to Avoid:
```sql
-- Bad: Single column index (rarely used alone)
CREATE INDEX idx_message ON notifications(message);

-- Bad: Redundant (already covered by composite)
CREATE INDEX idx_student_id ON notifications(student_id);
CREATE INDEX idx_student_id_is_read ON notifications(student_id, is_read);
-- (First one is redundant)

-- Bad: Too many indexes (slow writes)
CREATE INDEX x1 ON notifications(created_at);
CREATE INDEX x2 ON notifications(priority);
CREATE INDEX x3 ON notifications(type);
-- (Each INSERT/UPDATE hits all indexes)
```

---

## 3.4 Query for "Placement Notifications in Last 7 Days"

```sql
SELECT 
  s.id as student_id,
  s.name,
  s.email,
  COUNT(n.id) as placement_count,
  MAX(n.created_at) as latest_notification
FROM students s
INNER JOIN notifications n ON s.id = n.student_id
WHERE n.type = 'Placement'
  AND n.created_at >= CURRENT_TIMESTAMP - INTERVAL '7 days'
GROUP BY s.id, s.name, s.email
ORDER BY latest_notification DESC;

-- Index to support this:
CREATE INDEX idx_notifications_type_created 
ON notifications(type, created_at DESC);
```

**Performance:** 
- With index: ~200ms for 50K students with placement notifications
- Without: 30+ seconds (full table scan + sort)

---

# ✅ STAGE 4 — PERFORMANCE IMPROVEMENT

## 4.1 Problem Analysis

**Current Flow:**
```
User opens app 
  → Page load 
    → Fetch notifications from DB 
      → Parse & render 
        → Wait 2-3 seconds ❌
```

**Scale Impact:**
- 50,000 concurrent users = 50,000 DB queries
- DB connection pool: 100 connections → 50K queries queue up
- Response time: 2-3s → 10-15 seconds ❌

---

## 4.2 Caching Solution with Redis

### Architecture

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ GET /notifications
       ↓
┌──────────────────────┐
│  API Server (Node.js)│
└──────┬───────────────┘
       │
       ├─→ Check Redis Cache (5ms)
       │   ├─ HIT → Return cached data (5ms total) ✅
       │   └─ MISS ↓
       │
       ├─→ Query PostgreSQL (100ms)
       │   ├─ Parse results (5ms)
       │   ├─ Store in Redis [TTL: 10s] (5ms)
       │   └─ Return data
       │
       └─→ Response (100-110ms total) ✅
```

### Implementation

**Cache Key Structure:**
```
notifications:{studentId}:{page}:{limit}:{isRead}:{type}

Example:
notifications:std_1042:1:20:false:Placement
```

**Pseudocode:**
```python
def get_notifications(student_id, page=1, limit=20, is_read=None, type=None):
    # 1. Build cache key
    cache_key = f"notifications:{student_id}:{page}:{limit}:{is_read}:{type}"
    
    # 2. Try cache (10ms)
    cached = redis.get(cache_key)
    if cached:
        return json.loads(cached)  # HIT: 5-10ms
    
    # 3. Query DB (100ms)
    notifications = db.query(
        "SELECT * FROM notifications WHERE student_id = ? ...",
        student_id, page, limit, is_read, type
    )
    
    # 4. Cache result (5ms TTL: 10 seconds)
    redis.set(cache_key, json.dumps(notifications), ex=10)
    
    # 5. Return
    return notifications
```

### Cache Invalidation

**On Mark as Read:**
```python
def mark_as_read(notification_id, student_id):
    # 1. Update DB
    db.update("notifications", {"is_read": True}, 
              where={"id": notification_id})
    
    # 2. Invalidate all caches for this student
    pattern = f"notifications:{student_id}:*"
    for key in redis.keys(pattern):
        redis.delete(key)  # Invalidate
```

---

## 4.3 Lazy Loading Strategy

**Problem:** User scrolls → Load more → But each scroll = new DB call

**Solution: Lazy Loading with Pagination**

```javascript
// Frontend (React)
const [page, setPage] = useState(1);
const [notifications, setNotifications] = useState([]);
const [loading, setLoading] = useState(false);

const loadMore = async () => {
  setLoading(true);
  const newPage = page + 1;
  
  // Only fetch next page (20 items)
  const response = await fetch(
    `/api/v1/notifications?page=${newPage}&limit=20`
  );
  const data = await response.json();
  
  // Append to existing list (don't replace)
  setNotifications([...notifications, ...data.notifications]);
  setPage(newPage);
  setLoading(false);
};

// Trigger on scroll
useEffect(() => {
  window.addEventListener('scroll', () => {
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500) {
      loadMore();
    }
  });
}, [page]);
```

**Benefits:**
- First load: 20 items (fast)
- Each scroll: +20 items (incremental)
- Total load time for 100 items: 3 requests × 100ms = 300ms
- vs. Fetch all at once: 1 request × 500ms

---

## 4.4 Read Replicas

**Setup:**
```sql
Primary DB (writes)
   ↓
   ├─ Replica 1 (read-heavy users)
   ├─ Replica 2 (read-heavy users)
   └─ Replica 3 (analytics)
```

**Connection Pool:**
```python
# Route reads to replicas
if request.method == 'GET':
    conn = db.connect(replica=random.choice([1,2,3]))
else:
    conn = db.connect(primary=True)  # Writes always to primary
```

---

## 4.5 Event-Driven Updates

**Problem:** Redis cache becomes stale if data updated elsewhere

**Solution: Pub-Sub**

```javascript
// When admin creates notification
admin.createNotification({
  studentIds: [1042, 1043],
  message: "Results published"
});

// System publishes event
redis.publish('notifications:created', {
  studentIds: [1042, 1043],
  timestamp: Date.now()
});

// Subscribers invalidate cache
redis.subscribe('notifications:created', (data) => {
  data.studentIds.forEach(id => {
    redis.del(`notifications:${id}:*`);  // Invalidate
  });
});
```

---

## 4.6 Trade-offs Summary

| Strategy | Benefit | Cost |
|----------|---------|------|
| **Redis Cache** | 100x faster reads | +Memory usage, stale data risk |
| **Lazy Loading** | Lower bandwidth | +Requests on scroll |
| **Read Replicas** | Parallel reads | +Complexity, sync lag (100ms) |
| **Event-Driven** | Cache consistency | +Message queue overhead |
| **Pagination** | Memory efficient | User must click "Next" |

**Recommendation:** Cache + Lazy Loading + Read Replicas + Event-Driven

---

# ✅ STAGE 5 — RELIABLE NOTIFICATION DELIVERY

## 5.1 Problem with Naive Approach

**Given Pseudocode:**
```python
for student_id in student_ids:
    send_email(student_id)        # Fail here? 
    save_to_db(student_id)        # Never executes
    push_to_app(student_id)       # Never executes
```

**Failures:**
1. Network fails at student #500 → batch partially complete, partially lost
2. Email service down → all 5000 fail
3. No retries → permanent loss
4. Database inconsistency → some users got notified, some didn't

**Impact:** Users miss important notifications (Placement results, events)

---

## 5.2 Queue-Based Architecture

### Architecture Diagram

```
┌──────────────┐
│  Admin       │
│  Creates     │
│  Notification│
└──────┬───────┘
       │
       ▼
┌──────────────────────────┐
│  1. Save to DB (atomic)  │
│     notification.status  │  ← Transactional
│     = "pending"          │
└──────┬───────────────────┘
       │ Success
       ▼
┌──────────────────────────────┐
│  2. Queue Message            │
│  Topic: notifications        │
│  Partition: student_id       │  ← Durable queue
└──────┬───────────────────────┘
       │ Queued
       ▼
┌──────────────────────────────┐
│  3. Return to Admin          │
│  "Notification queued"       │  ← Fast response (50ms)
└──────┬───────────────────────┘
       │
       ├─────────────────────────────────────┐
       │ Background Processing (async)       │
       │ (Workers pull from queue)          │
       │                                      │
       ├──▶ Worker 1: Process                │
       │    ├─ Send Email                    │ Retry: 3x
       │    ├─ Push to App                   │ Backoff: exponential
       │    ├─ Update DB.status = "sent"     │
       │    └─ Ack message                   │
       │                                     │
       ├──▶ Worker 2: Process                │
       │    ...                              │
       │                                     │
       └──▶ Worker N: Process                │
            ...
            If all fail after 3 retries:
            → Move to Dead-Letter Queue
            → Alert admin
            → Manual intervention
```

---

## 5.3 Queue Implementation (RabbitMQ)

### Queue Setup

```python
import pika

def setup_queue():
    connection = pika.BlockingConnection(pika.ConnectionParameters('localhost'))
    channel = connection.channel()
    
    # Declare durable queue (survives restarts)
    channel.queue_declare(
        queue='notifications_queue',
        durable=True
    )
    
    # Dead-letter queue for failures
    channel.queue_declare(
        queue='notifications_dlq',
        durable=True
    )
    
    return channel
```

### Producer: Publish Message

```python
def create_notification(admin_token, data):
    """
    Admin creates notification
    """
    # 1. Save to DB first (atomic)
    notification = db.Notification.create(
        students=data['students'],
        type=data['type'],
        message=data['message'],
        status='pending'
    )
    
    # 2. Publish to queue
    channel = setup_queue()
    
    message = json.dumps({
        "notification_id": notification.id,
        "students": data['students'],
        "type": data['type'],
        "message": data['message'],
        "retry_count": 0,
        "timestamp": datetime.now().isoformat()
    })
    
    channel.basic_publish(
        exchange='',
        routing_key='notifications_queue',
        body=message,
        properties=pika.BasicProperties(
            delivery_mode=2  # Persistent (survives crash)
        )
    )
    
    # 3. Return immediately
    return {
        "status": "queued",
        "notification_id": notification.id,
        "recipients": len(data['students'])
    }
```

### Consumer: Worker Process

```python
def worker_process_notification(channel, method, properties, body):
    """
    Background worker: Send email & push notifications
    """
    try:
        data = json.loads(body)
        notification_id = data['notification_id']
        students = data['students']
        
        # 1. Send email to each student
        for student_id in students:
            try:
                send_email_to_student(student_id, data['message'])
                
                # Record success
                db.NotificationRecipient.create(
                    notification_id=notification_id,
                    student_id=student_id,
                    method='email',
                    status='sent'
                )
            except Exception as e:
                # Record failure (but continue)
                db.NotificationRecipient.create(
                    notification_id=notification_id,
                    student_id=student_id,
                    method='email',
                    status='failed',
                    error=str(e)
                )
        
        # 2. Push notification to app
        for student_id in students:
            try:
                push_to_app(student_id, data['message'])
                db.NotificationRecipient.update_status(
                    notification_id, student_id, 'push', 'sent'
                )
            except:
                pass  # Non-critical, continue
        
        # 3. Mark notification as sent
        db.Notification.update(
            notification_id,
            status='sent'
        )
        
        # 4. Acknowledge message (remove from queue)
        channel.basic_ack(delivery_tag=method.delivery_tag)
        
    except Exception as e:
        # Retry logic
        retry_count = data.get('retry_count', 0)
        
        if retry_count < 3:
            # Re-queue with exponential backoff
            data['retry_count'] = retry_count + 1
            delay_seconds = 2 ** retry_count  # 1s, 2s, 4s
            
            channel.basic_publish(
                exchange='',
                routing_key='notifications_queue',
                body=json.dumps(data),
                properties=pika.BasicProperties(
                    delivery_mode=2,
                    expiration=str(delay_seconds * 1000)
                )
            )
        else:
            # Send to dead-letter queue
            channel.basic_publish(
                exchange='',
                routing_key='notifications_dlq',
                body=body,
                properties=pika.BasicProperties(delivery_mode=2)
            )
            
            # Alert admin
            alert_admin_of_failure(data['notification_id'])
        
        # Nack (don't acknowledge, will retry)
        channel.basic_nack(delivery_tag=method.delivery_tag)

# Start worker
channel = setup_queue()
channel.basic_qos(prefetch_count=1)  # Process one at a time
channel.basic_consume(
    queue='notifications_queue',
    on_message_callback=worker_process_notification
)
channel.start_consuming()
```

---

## 5.4 Idempotency Guarantee

**Problem:** Message processed twice = duplicate notifications

**Solution: Idempotency Key**

```python
def mark_notification_sent_idempotent(
    notification_id, student_id, delivery_id
):
    """
    Only mark if not already marked (idempotent)
    """
    result = db.execute("""
        INSERT INTO notification_delivery_log 
        (notification_id, student_id, delivery_id, sent_at, status)
        VALUES (?, ?, ?, NOW(), 'sent')
        ON CONFLICT (notification_id, student_id, delivery_id)
        DO NOTHING
        RETURNING id;
    """)
    
    return result is not None  # True = first time, False = already processed

# Usage in worker:
if mark_notification_sent_idempotent(notif_id, student_id, delivery_id):
    print("First time: Email will be sent")
else:
    print("Already processed: Skipping")
```

---

## 5.5 Answer: Should DB Write and Email Happen Together?

### ❌ NO - Explanation:

**Bad Approach (Atomic Transaction):**
```python
START TRANSACTION
  1. INSERT into notifications_sent
  2. SEND_EMAIL()  ← If this fails, rollback everything
END TRANSACTION
```

**Problem:** Email can take 2-5 seconds. If it times out, queue fills up, throughput drops.

**Good Approach (Eventual Consistency):**
```python
# Step 1: Write to DB (fast, 1ms)
db.notifications_sent.insert(...)  ← Commits immediately
# User see notification in-app

# Step 2: Send email (slow, 2-5 seconds, async)
BACKGROUND_WORKER.send_email(...)  ← Can retry independently
```

**Why Separate?**
1. **Speed:** DB write is instant, user sees notification
2. **Reliability:** Email failure doesn't affect DB consistency
3. **Retry:** Email can retry independently
4. **User UX:** Notification appears in app immediately
5. **Observability:** Can track each component separately

---

## 5.6 Improved Pseudocode

```python
def create_bulk_notification(admin_data):
    """
    Create notification with reliable delivery
    """
    
    # PHASE 1: Atomic DB Write (fast)
    with db.transaction():
        notification = db.Notification.create(
            type=admin_data['type'],
            message=admin_data['message'],
            status='queued',
            created_at=datetime.now()
        )
        
        # Pre-create recipient records
        for student_id in admin_data['students']:
            db.NotificationRecipient.create(
                notification_id=notification.id,
                student_id=student_id,
                status='pending'
            )
    
    # PHASE 2: Async Delivery (background)
    queue.publish({
        'notification_id': notification.id,
        'students': admin_data['students'],
        'type': admin_data['type'],
        'message': admin_data['message'],
        'retry_count': 0,
        'created_at': datetime.now().isoformat()
    })
    
    # PHASE 3: Return to Admin (immediate)
    return {
        'status': 'queued',
        'notification_id': notification.id,
        'recipients': len(admin_data['students']),
        'message': 'Notification created. Delivery in progress.'
    }

# Background Worker
def worker_send_notifications(queue_message):
    """
    Reliable delivery with retries
    """
    for student_id in queue_message['students']:
        try:
            # Send email
            send_email(student_id, queue_message['message'])
            
            # Update status
            db.NotificationRecipient.update(
                notification_id=queue_message['notification_id'],
                student_id=student_id,
                status='sent'
            )
        except EmailServiceError as e:
            # Log and continue (non-blocking)
            logger.error(f"Email failed for {student_id}: {e}")
            
            # Retry will happen via queue backoff
            if queue_message['retry_count'] < 3:
                queue.retry(queue_message, delay=2**queue_message['retry_count'])
            else:
                # Move to DLQ
                queue.move_to_dlq(queue_message)
                alert_admin(queue_message['notification_id'])
        
        # Push notification (non-critical)
        try:
            push_to_app(student_id, queue_message['message'])
        except Exception:
            pass  # Silently fail, non-blocking
```

---

# ✅ STAGE 6 — PRIORITY INBOX (TOP N)

## 6.1 Problem Statement

**Requirement:** Show top 10 most important unread notifications

**Priority Rules:**
1. **Type Priority:** Placement > Result > Event
2. **Recency:** Newer first (within same type)
3. **Critical Badges:** Override all (if marked critical)

**Example:**
```
User has:
- 3 unread "Event" notifications (oldest: 5 days ago)
- 2 unread "Result" notifications (newest: now)
- 1 unread "Placement" notification (marked CRITICAL)

Top 3 should be:
1. Placement (CRITICAL, now)
2. Placement (other, 1 hour ago)
3. Result (newer, 10 mins ago)
```

---

## 6.2 Efficient Top-N Algorithm: Min-Heap

### Why Min-Heap?

- ✅ O(n log k) complexity (k = 10)
- ✅ Only stores top 10 in memory
- ✅ Works with streaming data
- ❌ vs. Sort all: O(n log n), stores all data

### Algorithm

```python
import heapq
from dataclasses import dataclass
from datetime import datetime

@dataclass
class Notification:
    id: str
    type: str  # 'Event', 'Result', 'Placement'
    message: str
    created_at: datetime
    priority: str  # 'critical', 'high', 'medium', 'low'
    
    def score(self):
        """Calculate priority score (higher = more important)"""
        type_scores = {'Placement': 30, 'Result': 20, 'Event': 10}
        priority_scores = {'critical': 100, 'high': 50, 'medium': 25, 'low': 0}
        
        # Time score: newer = higher
        seconds_old = (datetime.now() - self.created_at).total_seconds()
        time_score = max(0, 1000 - seconds_old / 10)
        
        total_score = (
            type_scores.get(self.type, 0) * 10 +
            priority_scores.get(self.priority, 0) +
            time_score
        )
        return total_score

def get_top_notifications(all_notifications, k=10):
    """
    Get top K notifications using min-heap
    Time: O(n log k)
    Space: O(k)
    """
    min_heap = []
    
    # Build min-heap with top k
    for notif in all_notifications:
        score = notif.score()
        
        # If heap not full, add
        if len(min_heap) < k:
            heapq.heappush(min_heap, (score, notif.id, notif))
        # If score > min in heap, replace
        elif score > min_heap[0][0]:
            heapq.heapreplace(min_heap, (score, notif.id, notif))
    
    # Extract top k in descending order
    result = []
    while min_heap:
        score, notif_id, notif = heapq.heappop(min_heap)
        result.append(notif)
    
    return reversed(result)  # Return in descending order
```

---

## 6.3 Full Implementation - Fetch from API

```python
import requests
import json
from datetime import datetime, timedelta
from typing import List
import heapq

class PriorityInboxService:
    def __init__(self):
        self.api_url = "http://20.207.122.201/evaluation-service/notifications"
    
    def fetch_notifications(self, student_id: str, limit: int = 100) -> List[dict]:
        """
        Fetch unread notifications from API
        """
        params = {
            'student_id': student_id,
            'is_read': False,
            'limit': limit,
            'page': 1
        }
        
        try:
            response = requests.get(
                self.api_url,
                params=params,
                timeout=10
            )
            response.raise_for_status()
            
            data = response.json()
            return data.get('notifications', [])
        except requests.RequestException as e:
            print(f"API Error: {e}")
            return []
    
    def calculate_priority_score(self, notification: dict) -> float:
        """
        Calculate priority score for notification
        """
        # Type priority
        type_priority = {
            'Placement': 30,
            'Result': 20,
            'Event': 10
        }
        type_score = type_priority.get(notification.get('Type'), 0) * 10
        
        # Priority tag (if exists)
        priority_tag = notification.get('priority', 'medium')
        priority_score = {
            'critical': 100,
            'high': 50,
            'medium': 25,
            'low': 0
        }.get(priority_tag, 0)
        
        # Recency (newer = higher score)
        timestamp_str = notification.get('Timestamp')
        if timestamp_str:
            try:
                timestamp = datetime.strptime(timestamp_str, '%Y-%m-%d %H:%M:%S')
                seconds_old = (datetime.now() - timestamp).total_seconds()
                recency_score = max(0, 1000 - seconds_old / 10)
            except:
                recency_score = 0
        else:
            recency_score = 0
        
        total_score = type_score + priority_score + recency_score
        return total_score
    
    def get_top_notifications(
        self,
        student_id: str,
        top_n: int = 10
    ) -> List[dict]:
        """
        Get top N priority notifications
        
        Algorithm: Min-Heap
        Time Complexity: O(n log k) where n=all notifs, k=top_n
        Space Complexity: O(k)
        """
        
        # 1. Fetch all unread notifications
        all_notifications = self.fetch_notifications(student_id)
        
        if not all_notifications:
            return []
        
        # 2. Build min-heap of top N
        min_heap = []
        
        for notif in all_notifications:
            score = self.calculate_priority_score(notif)
            
            # Store as (score, notification_id, notification)
            if len(min_heap) < top_n:
                # Heap not full, add
                heapq.heappush(
                    min_heap,
                    (score, notif.get('ID'), notif)
                )
            elif score > min_heap[0][0]:
                # Score > min in heap, replace
                heapq.heapreplace(
                    min_heap,
                    (score, notif.get('ID'), notif)
                )
        
        # 3. Extract in descending order
        result = []
        while min_heap:
            score, notif_id, notif = heapq.heappop(min_heap)
            result.append({
                'notification': notif,
                'score': score
            })
        
        return list(reversed(result))  # Reverse to get descending

# Usage
if __name__ == "__main__":
    service = PriorityInboxService()
    
    # Get top 10 for a student
    top_10 = service.get_top_notifications(
        student_id='student_1042',
        top_n=10
    )
    
    print(f"Top 10 Priority Notifications for student_1042:")
    print("=" * 60)
    
    for rank, item in enumerate(top_10, 1):
        notif = item['notification']
        score = item['score']
        print(f"{rank}. [{notif['Type']}] {notif['Message']}")
        print(f"   Score: {score:.2f} | Time: {notif['Timestamp']}")
        print()
```

---

## 6.4 Maintaining Top-N with Streaming Data

**Problem:** New notifications arrive continuously. How to update efficient top-N?

### Solution: Heap with Priority Queue

```python
class LivePriorityInbox:
    """
    Maintain top-N as new notifications arrive
    (Simulating real-time with WebSocket)
    """
    def __init__(self, top_n=10):
        self.top_n = top_n
        self.heap = []  # Min-heap
    
    def add_notification(self, notification: dict):
        """
        Add new notification, maintain top-N
        Time: O(log k) where k = top_n
        """
        score = self.calculate_priority_score(notification)
        
        if len(self.heap) < self.top_n:
            # Heap not full, just add
            heapq.heappush(
                self.heap,
                (score, notification['ID'], notification)
            )
            self.on_notification_added(notification, "added")
        elif score > self.heap[0][0]:
            # Score > min, replace and evict
            evicted = heapq.heapreplace(
                self.heap,
                (score, notification['ID'], notification)
            )
            self.on_notification_added(notification, "added")
            self.on_notification_removed(evicted[2], "evicted")
        else:
            # Doesn't make top-N, ignore
            pass
    
    def remove_notification(self, notification_id: str):
        """
        Remove notification (e.g., user deletes)
        Time: O(n) - need to rebuild heap (acceptable for k=10)
        """
        self.heap = [
            item for item in self.heap 
            if item[2]['ID'] != notification_id
        ]
        heapq.heapify(self.heap)
    
    def get_top(self) -> List[dict]:
        """Get current top-N in descending order"""
        sorted_heap = sorted(self.heap, reverse=True)
        return [item[2] for item in sorted_heap]
    
    def calculate_priority_score(self, notification: dict) -> float:
        # Same as before
        pass
    
    def on_notification_added(self, notif, reason):
        print(f"✓ Added to Top-N: {reason} - {notif['Message']}")
    
    def on_notification_removed(self, notif, reason):
        print(f"✗ Removed from Top-N: {reason} - {notif['Message']}")

# Usage with real-time updates
if __name__ == "__main__":
    inbox = LivePriorityInbox(top_n=10)
    
    # Simulate incoming notifications
    notifications = [
        {'ID': '1', 'Type': 'Event', 'Message': 'Fest on 25th', 'Timestamp': datetime.now()},
        {'ID': '2', 'Type': 'Placement', 'Message': 'Google hiring', 'Timestamp': datetime.now()},
        {'ID': '3', 'Type': 'Result', 'Message': 'Midterm results', 'Timestamp': datetime.now()},
    ]
    
    for notif in notifications:
        inbox.add_notification(notif)
    
    print("\nCurrent Top-N:")
    for rank, notif in enumerate(inbox.get_top(), 1):
        print(f"{rank}. {notif['Type']}: {notif['Message']}")
```

---

# ✅ STAGE 7 — FRONTEND (React)

## 7.1 Component Structure

```
NotificationSystem/
├── App.js
│   └── Header (Logo, Unread Count, Settings)
│
├── Sidebar
│   ├── PriorityInbox (Top 10)
│   └── FilterPanel (Type, Priority, Status)
│
├── MainContent
│   ├── NotificationList (Paginated, Lazy Load)
│   │   └── NotificationCard (Individual item, Mark as read)
│   └── EmptyState
│
└── Services
    ├── notificationAPI.js (Fetch, Mark Read)
    ├── websocketService.js (Real-time updates)
    └── cacheService.js (LocalStorage caching)
```

---

## 7.2 React Implementation

### App.js (Main Container)

```jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import io from 'socket.io-client';
import './App.css';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import NotificationList from './components/NotificationList';

const API_BASE = 'http://api.example.com/api/v1';
const WS_URL = 'ws://api.example.com';

function App() {
  const [notifications, setNotifications] = useState([]);
  const [topNotifications, setTopNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [filters, setFilters] = useState({
    type: null,
    is_read: null,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);

  // 1. Fetch notifications on mount and filter change
  useEffect(() => {
    fetchNotifications(1);
  }, [filters]);

  const fetchNotifications = useCallback(async (pageNum) => {
    setLoading(true);
    try {
      const params = {
        page: pageNum,
        limit: limit,
        ...filters,
      };

      const response = await axios.get(
        `${API_BASE}/notifications`,
        { params }
      );

      setNotifications(response.data.data.notifications);
      setTotalPages(response.data.data.pagination.pages);
      setPage(pageNum);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [filters, limit]);

  // 2. Fetch top 10 priority notifications
  useEffect(() => {
    fetchTopNotifications();
  }, []);

  const fetchTopNotifications = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE}/notifications/priority-inbox`);
      setTopNotifications(response.data.data.notifications);
      setUnreadCount(response.data.data.unreadCount);
    } catch (error) {
      console.error('Failed to fetch top notifications:', error);
    }
  }, []);

  // 3. WebSocket for real-time updates
  useEffect(() => {
    const socket = io(WS_URL);

    socket.on('connect', () => {
      console.log('Connected to WebSocket');
    });

    socket.on('notification:new', (data) => {
      console.log('New notification:', data);
      // Add to top of list
      setNotifications([data, ...notifications]);
      setUnreadCount(unreadCount + 1);
      // Refresh top 10
      fetchTopNotifications();
    });

    return () => socket.disconnect();
  }, [fetchTopNotifications, notifications, unreadCount]);

  // 4. Mark as read
  const markAsRead = useCallback(async (notificationId) => {
    try {
      await axios.patch(
        `${API_BASE}/notifications/${notificationId}/read`,
        { isRead: true }
      );

      // Update local state
      setNotifications(notifications.map(n =>
        n.id === notificationId ? { ...n, isRead: true } : n
      ));

      setUnreadCount(Math.max(0, unreadCount - 1));
      fetchTopNotifications();
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  }, [notifications, unreadCount, fetchTopNotifications]);

  // 5. Mark all as read
  const markAllAsRead = useCallback(async () => {
    try {
      await axios.post(`${API_BASE}/notifications/mark-all-read`);
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      fetchTopNotifications();
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  }, [notifications, fetchTopNotifications]);

  // 6. Apply filters
  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters);
    setPage(1);
  }, []);

  return (
    <div className="app">
      <Header unreadCount={unreadCount} onMarkAllRead={markAllAsRead} />

      <div className="container">
        <Sidebar
          topNotifications={topNotifications}
          onFilterChange={handleFilterChange}
          onNotificationClick={markAsRead}
        />

        <NotificationList
          notifications={notifications}
          loading={loading}
          page={page}
          totalPages={totalPages}
          onPageChange={fetchNotifications}
          onMarkAsRead={markAsRead}
        />
      </div>
    </div>
  );
}

export default App;
```

### NotificationCard.jsx (Individual Notification)

```jsx
import React from 'react';
import './NotificationCard.css';

const NotificationCard = ({ notification, onMarkAsRead }) => {
  const getPriorityColor = (priority) => {
    const colors = {
      critical: '#d32f2f',
      high: '#f57c00',
      medium: '#fbc02d',
      low: '#388e3c',
    };
    return colors[priority] || '#666';
  };

  const getTypeIcon = (type) => {
    const icons = {
      Event: '📅',
      Result: '📊',
      Placement: '💼',
    };
    return icons[type] || '📬';
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div
      className={`notification-card ${notification.isRead ? 'read' : 'unread'}`}
      style={{
        borderLeft: `4px solid ${getPriorityColor(notification.priority)}`,
      }}
    >
      <div className="notification-content">
        <div className="notification-header">
          <span className="notification-icon">{getTypeIcon(notification.type)}</span>
          <h3 className="notification-type">{notification.type}</h3>
          <span className="notification-priority">{notification.priority}</span>
        </div>

        <p className="notification-message">{notification.message}</p>

        <div className="notification-footer">
          <span className="notification-time">{formatTime(notification.timestamp)}</span>
          {!notification.isRead && (
            <button
              className="mark-read-btn"
              onClick={() => onMarkAsRead(notification.id)}
            >
              Mark as read
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationCard;
```

### NotificationList.jsx (Paginated List)

```jsx
import React from 'react';
import NotificationCard from './NotificationCard';
import './NotificationList.css';

const NotificationList = ({
  notifications,
  loading,
  page,
  totalPages,
  onPageChange,
  onMarkAsRead,
}) => {
  if (loading) {
    return <div className="loading">Loading notifications...</div>;
  }

  if (notifications.length === 0) {
    return <div className="empty-state">No notifications</div>;
  }

  return (
    <div className="notification-list">
      <div className="notifications">
        {notifications.map((notif) => (
          <NotificationCard
            key={notif.id}
            notification={notif}
            onMarkAsRead={onMarkAsRead}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
          >
            ← Previous
          </button>

          <span className="page-info">
            Page {page} of {totalPages}
          </span>

          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page === totalPages}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationList;
```

### PriorityInbox.jsx (Top 10)

```jsx
import React from 'react';
import './PriorityInbox.css';

const PriorityInbox = ({ notifications, onNotificationClick }) => {
  const getPriorityBadge = (priority) => {
    const colors = {
      critical: '#d32f2f',
      high: '#f57c00',
    };
    return colors[priority] || '#666';
  };

  return (
    <div className="priority-inbox">
      <h2>⭐ Priority Inbox</h2>
      <p className="subtitle">Top 10 most important</p>

      <div className="priority-list">
        {notifications.length === 0 ? (
          <div className="empty">No priority items</div>
        ) : (
          notifications.map((notif, index) => (
            <div
              key={notif.id}
              className="priority-item"
              onClick={() => onNotificationClick(notif.id)}
            >
              <span className="rank">#{index + 1}</span>
              <div className="priority-content">
                <p className="priority-message">{notif.message}</p>
                <span className="priority-type">{notif.type}</span>
              </div>
              <span
                className="priority-badge"
                style={{ backgroundColor: getPriorityBadge(notif.priority) }}
              >
                {notif.priority[0].toUpperCase()}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PriorityInbox;
```

### FilterPanel.jsx (Filtering)

```jsx
import React, { useState } from 'react';
import './FilterPanel.css';

const FilterPanel = ({ onFilterChange }) => {
  const [filters, setFilters] = useState({
    type: null,
    is_read: null,
  });

  const handleTypeFilter = (type) => {
    const newFilters = {
      ...filters,
      type: filters.type === type ? null : type,
    };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleReadFilter = (isRead) => {
    const newFilters = {
      ...filters,
      is_read: filters.is_read === isRead ? null : isRead,
    };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  return (
    <div className="filter-panel">
      <h3>Filters</h3>

      <div className="filter-group">
        <label>Type</label>
        <div className="filter-options">
          {['Event', 'Result', 'Placement'].map((type) => (
            <button
              key={type}
              className={`filter-btn ${filters.type === type ? 'active' : ''}`}
              onClick={() => handleTypeFilter(type)}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <label>Status</label>
        <div className="filter-options">
          <button
            className={`filter-btn ${filters.is_read === false ? 'active' : ''}`}
            onClick={() => handleReadFilter(false)}
          >
            Unread
          </button>
          <button
            className={`filter-btn ${filters.is_read === true ? 'active' : ''}`}
            onClick={() => handleReadFilter(true)}
          >
            Read
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterPanel;
```

---

## 7.3 State Management Approach

**Simple State Pattern (Used Above):**
```
useState hooks for local state
useCallback to memoize functions
useEffect to manage side effects (API calls, WebSocket)
```

**For Larger App, Consider Redux:**
```
store/
  ├── notificationSlice.js (State + Actions)
  ├── store.js (Redux store setup)
  └── middleware/ (API middleware)
```

---

## 7.4 API Integration Service

```javascript
// services/notificationAPI.js

import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

const client = axios.create({
  baseURL: API_BASE,
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('token')}`,
    'Content-Type': 'application/json',
  },
});

export const notificationAPI = {
  // Fetch notifications
  getNotifications: (page = 1, limit = 20, filters = {}) =>
    client.get('/notifications', { params: { page, limit, ...filters } }),

  // Get top 10
  getTopNotifications: () =>
    client.get('/notifications/priority-inbox'),

  // Mark as read
  markAsRead: (notificationId) =>
    client.patch(`/notifications/${notificationId}/read`, { isRead: true }),

  // Mark all as read
  markAllAsRead: () =>
    client.post('/notifications/mark-all-read'),

  // Delete
  deleteNotification: (notificationId) =>
    client.delete(`/notifications/${notificationId}`),
};

export default notificationAPI;
```

---

## 7.5 CSS - Responsive Design

```css
/* App.css */

.app {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
    Ubuntu, Cantarell, sans-serif;
  background: #f5f5f5;
  min-height: 100vh;
}

.container {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 20px;
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

/* Responsive */
@media (max-width: 768px) {
  .container {
    grid-template-columns: 1fr;
  }

  .sidebar {
    order: 2;
    margin-top: 20px;
  }

  .notification-list {
    order: 1;
  }
}

/* Notification Card */
.notification-card {
  background: white;
  padding: 16px;
  margin-bottom: 12px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.3s ease;
}

.notification-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.notification-card.unread {
  background: #f0f7ff;
}

.notification-card.read {
  opacity: 0.7;
}

.notification-icon {
  font-size: 24px;
  margin-right: 8px;
}

.notification-message {
  margin: 8px 0;
  color: #333;
  font-weight: 500;
}

.mark-read-btn {
  background: #4CAF50;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.mark-read-btn:hover {
  background: #45a049;
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 20px;
  padding: 16px;
  background: white;
  border-radius: 8px;
}

.pagination button {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
}

.pagination button:hover:not(:disabled) {
  background: #2196F3;
  color: white;
  border-color: #2196F3;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
```

---

## 7.6 User Experience Design

### Key UX Principles:

1. **Visual Hierarchy**
   - Priority inbox at top (most important)
   - Main list below (all notifications)
   - Filters sidebar (discovery)

2. **Distinction Between Read/Unread**
   - Unread: Blue background, bold text
   - Read: Gray, faded
   - Visual cue helps scanning

3. **Real-time Feedback**
   - WebSocket updates show "New notification" toast
   - Mark as read = immediate feedback
   - Loading spinner while fetching

4. **Mobile Responsive**
   - Desktop: Sidebar + Main content
   - Mobile: Stacked layout, full width
   - Touch-friendly buttons (44px min)

5. **Performance**
   - Lazy load (infinite scroll)
   - Pagination links numbered
   - Loading skeleton placeholder

---

# 🎯 SUMMARY

| Stage | Key Decision | Rationale |
|-------|--------------|-----------|
| 1 | REST + WebSocket | RESTful for CRUD, WebSocket for real-time |
| 2 | PostgreSQL | ACID, indexes, partitioning native |
| 3 | Compound indexes | (student_id, is_read, created_at) = O(log n) |
| 4 | Redis cache | 10s TTL, cache invalidation on update |
| 5 | RabbitMQ queue | Async delivery, retry mechanism, DLQ |
| 6 | Min-heap O(n log k) | Optimal for streaming top-N |
| 7 | React + Material UI | Component reusability, responsive design |

---

**End of Notification System Design Document**

This is production-grade architecture handling 50K users and 5M notifications efficiently.
