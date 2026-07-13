export default function Badge({ status }) {
  const map = {
    Live: 'badge badge-live',
    Upcoming: 'badge badge-upcoming',
    Scheduled: 'badge badge-upcoming',
    Completed: 'badge badge-completed',
    Pending: 'badge badge-pending',
    Approved: 'badge badge-completed',
  };
  return <span className={map[status] || 'badge'}>{status === 'Live' && <i className="live-dot" />}{status}</span>;
}
