import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Avatar from '../../components/common/Avatar';
import { FixtureCard } from '../../components/cards/Cards';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { getTeam, getTeamFixtures } from '../../services/teamService';

export default function TeamProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [fixtures, setFixtures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    Promise.all([getTeam(id), getTeamFixtures(id)])
      .then(([t, f]) => {
        if (!mounted) return;
        setTeam(t);
        setFixtures(f);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message);
        setLoading(false);
      });

    return () => { mounted = false; };
  }, [id]);

  if (loading) return <div className="page-loading">Loading team…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;
  if (!team) return <div className="container"><p>Team not found.</p></div>;

  const squad = team.players || [];
  const managerName = team.manager?.name || 'Unknown';
  const isManager = user && team.manager && (team.manager._id === user._id || team.manager === user._id);
  const isAdmin = user?.role === 'admin';

  const played = squad.length > 0 ? (team.stats?.matchesPlayed || 0) : 0;
  const won = team.stats?.matchesWon || 0;
  const lost = team.stats?.matchesLost || 0;

  return (
    <div className="container profile-page">
      <div className="profile-header">
        <Avatar name={team.name} size={88} />
        <div>
          <h1>{team.name}</h1>
          <p className="profile-sub">
            {team.homeGround || 'Home ground TBD'} · Managed by {managerName}
          </p>
        </div>
        {(isManager || isAdmin) && (
          <Link to={`/teams/${team._id}/squad`} className="btn btn-outline">Manage squad</Link>
        )}
      </div>

      <div className="stat-row">
        <Stat label="Played" value={played} />
        <Stat label="Won" value={won} />
        <Stat label="Lost" value={lost} />
        <Stat label="Win %" value={played > 0 ? `${Math.round((won / played) * 100)}%` : '—'} />
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Squad ({squad.length})</h2>
          <Link to={`/teams/${team._id}/stats`}>Team stats →</Link>
        </div>
        {squad.length === 0 ? (
          <EmptyState
            title="No players yet"
            message={isManager ? "Add players to your squad to get started." : "This team's squad hasn't been set up yet."}
            action={isManager ? <Link to={`/teams/${team._id}/squad`} className="btn btn-outline">Add players</Link> : null}
          />
        ) : (
          <div className="grid grid-3">
            {squad.map((p, idx) => (
              <Link key={p._id} to={`/players/${p._id}`} className="card player-card">
                <Avatar name={p.user?.name || 'Player'} size={44} />
                <div>
                  <h4>
                    {p.user?.name || 'Player'}
                    {idx === 0 && <span className="tag tag-sm">C</span>}
                  </h4>
                  <p>{p.battingStyle || 'Batter'}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="section">
        <div className="section-head"><h2>Fixtures</h2></div>
        {fixtures.length === 0 ? (
          <EmptyState title="No fixtures" message="This team's upcoming and past fixtures will appear here." />
        ) : (
          <div className="grid grid-2">
            {fixtures.map((m) => <FixtureCard key={m._id} match={m} />)}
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
