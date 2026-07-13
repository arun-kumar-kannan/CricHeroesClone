import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Avatar from '../../components/common/Avatar';
import { FixtureCard } from '../../components/cards/Cards';
import EmptyState from '../../components/common/EmptyState';
import { getPlayer, getPlayerStats } from '../../services/playerService';
import api from '../../lib/api';

export default function PlayerProfile() {
  const { id } = useParams();
  const [player, setPlayer] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentMatches, setRecentMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    Promise.all([
      getPlayer(id),
      getPlayerStats(id).catch(() => ({})), // Stats might be empty initially
      api.get(`/matches?squads=${id}&status=Completed&limit=3`).then(r => r.matches || []).catch(() => [])
    ])
      .then(([p, s, m]) => {
        if (!mounted) return;
        setPlayer(p);
        setStats(s);
        setRecentMatches(m);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message);
        setLoading(false);
      });

    return () => { mounted = false; };
  }, [id]);

  if (loading) return <div className="page-loading">Loading player…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;
  if (!player) return <div className="container"><p>Player not found.</p></div>;

  const career = stats?.careerStats || {};
  const team = player.teams?.[0] || null; // Just show first team for banner

  return (
    <div className="container profile-page">
      <div className="profile-header">
        <Avatar name={player.user?.name || 'Player'} size={88} />
        <div>
          <h1>{player.user?.name || 'Unknown Player'}</h1>
          <p className="profile-sub">
            {team ? <Link to={`/teams/${team._id}`}>{team.name}</Link> : 'Independent player'}
          </p>
          <div className="profile-tags">
            <span className="tag">{player.battingStyle || 'Batter'}</span>
            <span className="tag">{player.bowlingStyle || 'Bowler'}</span>
          </div>
        </div>
      </div>

      <div className="stat-row">
        <Stat label="Matches" value={career.matchesPlayed || 0} />
        <Stat label="Runs" value={career.totalRuns || 0} />
        <Stat label="Average" value={career.battingAverage || '-'} />
        <Stat label="Strike rate" value={career.battingStrikeRate || '-'} />
        <Stat label="Wickets" value={career.totalWickets || 0} />
        <Stat label="Economy" value={career.bowlingEconomy || '-'} />
      </div>

      <div className="section">
        <div className="section-head"><h2>Milestones</h2></div>
        <div className="milestone-row">
          <Milestone label="50s" value={career.fifties || 0} />
          <Milestone label="100s" value={career.hundreds || 0} />
        </div>
      </div>

      <div className="section">
        <div className="section-head"><h2>Recent match history</h2></div>
        {recentMatches.length === 0 ? (
          <EmptyState title="No matches yet" message="This player hasn't completed any matches." />
        ) : (
          <div className="grid grid-2">
            {recentMatches.map((m) => <FixtureCard key={m._id} match={m} />)}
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

function Milestone({ label, value }) {
  return (
    <div className="milestone-pill">
      <strong>{value}</strong> {label}
    </div>
  );
}
