import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getDashboard } from '../../services/dashboardService';
import { FaUser, FaTrophy, FaFlag, FaChartLine } from 'react-icons/fa';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard('admin')
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const kpis = data?.kpis || {};

  return (
    <DashboardLayout>
      <div className="page-head">
        <div>
          <h1>Admin dashboard</h1>
          <p className="page-sub">Platform-wide health at a glance</p>
        </div>
      </div>

      {loading ? (
        <div className="page-loading">Loading dashboard...</div>
      ) : (
        <div className="stat-row">
          <Stat label="Total users" value={kpis.totalUsers ?? 0} />
          <Stat label="Teams" value={kpis.totalTeams ?? 0} />
          <Stat label="Matches today" value={kpis.matchesToday ?? 0} />
          <Stat label="Active tournaments" value={kpis.activeTournaments ?? 0} />
        </div>
      )}

      <div className="section">
        <div className="section-head"><h2>Quick links</h2></div>
        <div className="grid grid-4">
          <Link to="/admin/users" className="card admin-quick-card"><FaUser style={{ fontSize: '1.5rem', marginBottom: '8px' }} /><span>Manage users</span></Link>
          <Link to="/admin/tournaments" className="card admin-quick-card"><FaTrophy style={{ fontSize: '1.5rem', marginBottom: '8px' }} /><span>Tournament oversight</span></Link>
          <Link to="/admin/reports" className="card admin-quick-card"><FaFlag style={{ fontSize: '1.5rem', marginBottom: '8px' }} /><span>Moderation queue</span></Link>
          <Link to="/admin/analytics" className="card admin-quick-card"><FaChartLine style={{ fontSize: '1.5rem', marginBottom: '8px' }} /><span>Analytics</span></Link>
        </div>
      </div>
    </DashboardLayout>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
