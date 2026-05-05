import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [healthStatus, setHealthStatus] = useState('Checking...');

  // Check backend health
  useEffect(() => {
    checkHealth();
    fetchNotifications();
    const interval = setInterval(checkHealth, 5000); // Check every 5s
    return () => clearInterval(interval);
  }, []);

  const checkHealth = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/health');
      if (res.ok) {
        setHealthStatus('✅ Connected');
      } else {
        setHealthStatus('⚠️ Backend Error');
      }
    } catch (error) {
      setHealthStatus('❌ Disconnected');
    }
  };

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      console.log('Fetching from http://localhost:3000/api/notifications');
      const res = await fetch('http://localhost:3000/api/notifications?studentId=std_1042');
      const data = await res.json();
      
      const notifs = data.data?.notifications || [];
      setNotifications(notifs);
      
      const unread = notifs.filter(n => !n.isRead).length;
      setUnreadCount(unread);
      
      console.log('Notifications loaded:', notifs);
    } catch (error) {
      console.error('❌ Error fetching:', error);
      setNotifications([]);
    }
    setLoading(false);
  };

  const markAsRead = async (id) => {
    try {
      await fetch(`http://localhost:3000/api/notifications/${id}/read`, {
        method: 'PATCH',
      });
      
      setNotifications(
        notifications.map(n =>
          n.id === id ? { ...n, isRead: true } : n
        )
      );
      setUnreadCount(unreadCount - 1);
    } catch (error) {
      console.error('❌ Error marking as read:', error);
    }
  };

  const createNotification = async () => {
    const message = prompt('Enter notification message:');
    if (!message) return;

    try {
      const res = await fetch('http://localhost:3000/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: 'std_1042',
          type: 'Event',
          message: message,
          priority: 'high',
        }),
      });

      if (res.ok) {
        fetchNotifications(); // Refresh
        alert('✅ Notification created!');
      }
    } catch (error) {
      console.error('❌ Error creating notification:', error);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1>🏫 Campus Notifications</h1>
        <p>Backend Status: {healthStatus}</p>
      </div>

      <div style={styles.controls}>
        <button onClick={fetchNotifications} style={styles.button} disabled={loading}>
          {loading ? 'Loading...' : '🔄 Refresh'}
        </button>
        <button onClick={createNotification} style={styles.button}>
          ➕ Add Notification
        </button>
        <span style={styles.badge}>Unread: {unreadCount}</span>
      </div>

      <div style={styles.notificationsList}>
        {notifications.length === 0 ? (
          <div style={styles.empty}>
            📭 No notifications yet
          </div>
        ) : (
          notifications.map(notif => (
            <div
              key={notif.id}
              style={{
                ...styles.notification,
                backgroundColor: notif.isRead ? '#f0f0f0' : '#e3f2fd',
                opacity: notif.isRead ? 0.7 : 1,
              }}
            >
              <div style={styles.notificationHeader}>
                <div>
                  <h3 style={styles.notifTitle}>
                    {notif.type === 'Placement' && '💼'}
                    {notif.type === 'Result' && '📊'}
                    {notif.type === 'Event' && '📅'}
                    {' ' + notif.type}
                  </h3>
                  <p style={styles.notifMessage}>{notif.message}</p>
                  <small style={styles.notifTime}>
                    {new Date(notif.createdAt).toLocaleString()}
                  </small>
                </div>
                <div style={styles.notificationActions}>
                  <span style={styles.priority}>{notif.priority}</span>
                  {!notif.isRead && (
                    <button
                      onClick={() => markAsRead(notif.id)}
                      style={styles.markBtn}
                    >
                      ✓ Mark Read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div style={styles.info}>
        <p>🔗 Backend: http://localhost:3000</p>
        <p>🌐 Frontend: http://localhost:3001</p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '900px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'Arial, sans-serif',
  },
  header: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '30px',
    borderRadius: '10px',
    marginBottom: '20px',
    textAlign: 'center',
  },
  controls: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  button: {
    padding: '10px 20px',
    background: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
  },
  badge: {
    background: '#ff6b6b',
    color: 'white',
    padding: '8px 12px',
    borderRadius: '20px',
    fontWeight: 'bold',
  },
  notificationsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  notification: {
    padding: '16px',
    borderRadius: '8px',
    border: '1px solid #ddd',
    transition: 'all 0.3s ease',
  },
  notificationHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  notifTitle: {
    margin: '0 0 8px 0',
    color: '#333',
  },
  notifMessage: {
    margin: '8px 0',
    color: '#555',
    lineHeight: '1.4',
  },
  notifTime: {
    color: '#999',
  },
  notificationActions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    alignItems: 'flex-end',
  },
  priority: {
    background: '#ffc107',
    color: '#333',
    padding: '4px 8px',
    borderRadius: '3px',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  markBtn: {
    background: '#4caf50',
    color: 'white',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  empty: {
    textAlign: 'center',
    padding: '40px',
    color: '#999',
    fontSize: '18px',
  },
  info: {
    marginTop: '30px',
    padding: '15px',
    background: '#f5f5f5',
    borderRadius: '5px',
    textAlign: 'center',
    fontSize: '12px',
    color: '#666',
  },
};

export default App;
