import { useState, useEffect } from 'react';
import { getNotifications, markRead, markAllRead } from '../../services/notificationService';
import EmptyState from '../../components/common/EmptyState';

import { FaTrophy, FaUser, FaCalendarAlt, FaBullhorn, FaCheckCircle, FaTimesCircle, FaBell } from 'react-icons/fa';

const ICONS = {
  Milestone: <FaTrophy />,
  JoinRequest: <FaUser />,
  FixtureUpdated: <FaCalendarAlt />,
  TournamentPublished: <FaBullhorn />,
  TeamApplicationApproved: <FaCheckCircle color="var(--success)" />,
  TeamApplicationRejected: <FaTimesCircle color="var(--danger)" />,
  JoinRequestApproved: <FaCheckCircle color="var(--success)" />,
  JoinRequestRejected: <FaTimesCircle color="var(--danger)" />,
};

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    getNotifications()
      .then((data) => {
        if (mounted) {
          setItems(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => { mounted = false; };
  }, []);

  const handleMarkRead = async (id) => {
    // Optimistic UI update
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    try {
      await markRead(id);
    } catch (err) {
      // Revert on failure (simplified here by just logging)
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await markAllRead();
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  };

  if (loading) return <div className="page-loading">Loading notifications…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;

  return (
    <div className="container narrow">
      <div className="page-head">
        <h1>Notifications</h1>
        {items.length > 0 && items.some(n => !n.isRead) && (
          <button className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>Mark all as read</button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState title="Nothing here yet" message="Match alerts, milestones, and join requests will show up here." />
      ) : (
        <ul className="notification-list">
          {items.map((n) => (
            <li key={n._id} className={n.isRead ? '' : 'unread'} onClick={() => !n.isRead && handleMarkRead(n._id)}>
              <span className="notif-icon">{ICONS[n.type] || <FaBell />}</span>
              <div>
                <p>{n.message}</p>
                <span className="notif-time">
                  {new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
              {!n.isRead && <span className="notif-dot" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
