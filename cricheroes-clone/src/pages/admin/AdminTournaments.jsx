import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function AdminTournaments() {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTournaments = () => {
    // Admin route to get all tournaments across the platform
    api.get('/tournaments?admin=true')
      .then((res) => setTournaments(res.tournaments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTournaments();
  }, []);

  const remove = async (id) => {
    if (confirm('Delete this tournament? This cannot be undone.')) {
      try {
        await api.delete(`/tournaments/${id}`);
        setTournaments((prev) => prev.filter((t) => t._id !== id));
      } catch (err) {
        alert(err.message || 'Error deleting tournament');
      }
    }
  };

  return (
    <DashboardLayout>
      <h1>Tournament oversight</h1>
      {loading ? (
        <div className="page-loading">Loading tournaments...</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Format</th><th>Status</th><th>Teams</th><th></th></tr></thead>
            <tbody>
              {tournaments.map((t) => {
                const now = new Date();
                const start = t.startDate ? new Date(t.startDate) : null;
                const end = t.endDate ? new Date(t.endDate) : null;
                let status = 'Draft';
                if (t.isPublished) {
                  status = (start && end && start <= now && now <= end) ? 'Live' 
                    : (end && now > end ? 'Completed' : 'Upcoming');
                }

                return (
                  <tr key={t._id}>
                    <td><Link to={`/tournaments/${t._id}`}>{t.name}</Link></td>
                    <td>{t.format}</td>
                    <td><Badge status={status} /></td>
                    <td>{t.teams?.length || 0}</td>
                    <td><button className="link-danger" onClick={() => remove(t._id)}>Delete</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
