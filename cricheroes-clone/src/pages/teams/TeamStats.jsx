import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getTeam, getTeamStats } from '../../services/teamService';
import api from '../../lib/api';

export default function TeamStats() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      getTeam(id),
      getTeamStats(id).catch(() => ({}))
    ])
      .then(([t, s]) => {
        if (!mounted) return;
        setTeam(t);
        setStats(s);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [id]);

  if (loading) return <div className="page-loading">Loading stats...</div>;
  if (!team) return <div className="container"><p>Team not found.</p></div>;

  const played = team.stats?.matchesPlayed || 0;
  const won = team.stats?.matchesWon || 0;
  const lost = team.stats?.matchesLost || 0;
  const squad = team.players || [];

  return (
    <div className="container">
      <h1>{team.name} — team statistics</h1>

      <div className="stat-row">
        <Stat label="Played" value={played} />
        <Stat label="Won" value={won} />
        <Stat label="Lost" value={lost} />
        <Stat label="Highest total" value="-" />
        <Stat label="Lowest total" value="-" />
      </div>

      <div className="section">
        <div className="section-head"><h2>Top performers</h2></div>
        {squad.length === 0 ? (
          <p className="page-sub">No players to show.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Player</th><th>Matches</th></tr></thead>
              <tbody>
                {squad.map((p) => (
                  <tr key={p._id}>
                    <td>{p.user?.name || 'Player'}</td>
                    <td>-</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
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
