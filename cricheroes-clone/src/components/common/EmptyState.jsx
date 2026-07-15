import { FaInbox } from 'react-icons/fa';

export default function EmptyState({ title, message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" style={{ fontSize: '2.5rem', color: 'var(--text-sec)', marginBottom: '16px' }}><FaInbox /></div>
      <h3>{title}</h3>
      <p>{message}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
