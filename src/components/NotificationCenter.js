'use client';

import { useState, useEffect, useCallback } from 'react';
import { CheckCheck, Inbox } from 'lucide-react';

export default function NotificationCenter({ onClose, setCount }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        const unread = data.notifications?.filter(n => !n.read).length || 0;
        setCount(unread);
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  }, [setCount]);

  useEffect(() => {
    fetchNotifications();
    
    // Poll notifications every 10 seconds for real-time responsiveness
    const timer = setInterval(fetchNotifications, 10000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  const handleMarkAsRead = async () => {
    try {
      const res = await fetch('/api/notifications', { method: 'POST' });
      if (res.ok) {
        // Optimistic UI update
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setCount(0);
      }
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const formatTime = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' - ' + d.toLocaleDateString();
  };

  return (
    <div className="notif-dropdown">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
        <h4 style={{ margin: 0, fontSize: '0.9rem' }}>Notifications</h4>
        {notifications.some(n => !n.read) && (
          <button 
            onClick={handleMarkAsRead}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--primary)', 
              fontSize: '0.75rem', 
              fontWeight: '600', 
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem'
            }}
          >
            <CheckCheck size={14} />
            Mark read
          </button>
        )}
      </div>

      {loading ? (
        <p style={{ textAlign: 'center', fontSize: '0.8rem', padding: '1rem' }}>Loading...</p>
      ) : notifications.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1.5rem 1rem', color: 'var(--text-muted)' }}>
          <Inbox size={24} strokeWidth={1.5} />
          <p style={{ fontSize: '0.8rem', margin: 0 }}>All caught up!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {notifications.slice(0, 10).map((n) => (
            <div 
              key={n.id} 
              className={`notif-item ${!n.read ? 'unread' : ''}`}
            >
              <div>{n.message}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                {formatTime(n.createdAt)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
