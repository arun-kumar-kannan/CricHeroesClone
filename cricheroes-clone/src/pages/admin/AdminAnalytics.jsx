import DashboardLayout from '../../components/layout/DashboardLayout';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const participation = [
  { month: 'Feb', teams: 18 }, { month: 'Mar', teams: 22 }, { month: 'Apr', teams: 27 },
  { month: 'May', teams: 31 }, { month: 'Jun', teams: 36 }, { month: 'Jul', teams: 41 },
];

export default function AdminAnalytics() {
  return (
    <DashboardLayout>
      <div className="page-head">
        <h1>Analytics</h1>
        <button className="btn btn-outline btn-sm">Export CSV</button>
      </div>

      <div className="stat-row">
        <div className="stat-card"><div className="stat-value">2,481</div><div className="stat-label">Total users</div></div>
        <div className="stat-card"><div className="stat-value">41</div><div className="stat-label">Teams this month</div></div>
        <div className="stat-card"><div className="stat-value">126</div><div className="stat-label">Matches played</div></div>
        <div className="stat-card"><div className="stat-value">9</div><div className="stat-label">Most active organizer's tournaments</div></div>
      </div>

      <div className="section">
        <div className="section-head"><h2>Team participation trend</h2></div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={participation} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="month" stroke="var(--ink-soft)" fontSize={12} />
              <YAxis stroke="var(--ink-soft)" fontSize={12} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)' }} />
              <Bar dataKey="teams" fill="var(--pitch-green)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </DashboardLayout>
  );
}
