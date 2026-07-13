import { useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import EmptyState from '../../components/common/EmptyState';

const seedReports = [
  { id: 'r1', reportedBy: 'Karthik Vasan', targetType: 'Team', target: 'Guindy Gladiators', reason: 'Fake logo impersonating a sponsor', status: 'open' },
  { id: 'r2', reportedBy: 'Suresh Babu', targetType: 'User', target: 'anon_user_44', reason: 'Abusive messages in match chat', status: 'open' },
  { id: 'r3', reportedBy: 'Priya Sundar', targetType: 'Tournament', target: 'Weekend Warriors S2', reason: 'Incorrect points table', status: 'resolved' },
];

export default function AdminReports() {
  const [reports, setReports] = useState(seedReports);

  const resolve = (id) => setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'resolved' } : r)));
  const open = reports.filter((r) => r.status === 'open');

  return (
    <DashboardLayout>
      <h1>Moderation queue</h1>
      {open.length === 0 ? (
        <EmptyState title="Queue is clear" message="No open reports right now." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Reported by</th><th>Target</th><th>Reason</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td>{r.reportedBy}</td>
                  <td>{r.targetType}: {r.target}</td>
                  <td>{r.reason}</td>
                  <td><span className={`badge ${r.status === 'open' ? 'badge-pending' : 'badge-completed'}`}>{r.status}</span></td>
                  <td>{r.status === 'open' && <button className="link-primary" onClick={() => resolve(r.id)}>Mark resolved</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
