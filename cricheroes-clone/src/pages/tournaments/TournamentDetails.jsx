import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Badge from '../../components/common/Badge';
import { FixtureCard } from '../../components/cards/Cards';
import Avatar from '../../components/common/Avatar';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import {
  fetchTournamentById,
  fetchTournamentFixtures,
} from '../../services/dataService';
import api from '../../lib/api';

const TABS = ['Overview', 'Fixtures', 'Points table', 'Leaderboard'];

function getTournamentStatus(t) {
  const now = new Date();
  const start = t.startDate ? new Date(t.startDate) : null;
  const end = t.endDate ? new Date(t.endDate) : null;
  if (!t.isPublished) return 'Draft';
  if (start && end && start <= now && now <= end) return 'Live';
  if (start && now < start) return 'Upcoming';
  if (end && now > end) return 'Completed';
  return 'Upcoming';
}

export default function TournamentDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [tournament, setTournament] = useState(null);
  const [fixtures, setFixtures] = useState([]);
  const [pointsTable, setPointsTable] = useState([]);
  const [leaderboard, setLeaderboard] = useState({ runs: [], wickets: [] });
  const [tab, setTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    Promise.all([
      fetchTournamentById(id),
      fetchTournamentFixtures(id),
    ])
      .then(([t, f]) => {
        if (!mounted) return;
        setTournament(t);
        setFixtures(f);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message);
        setLoading(false);
      });

    // Fetch points table (stats endpoint)
    api.get(`/tournaments/${id}/points-table`).then((r) => {
      if (mounted) setPointsTable(r.pointsTable || []);
    }).catch(() => {});

    // Fetch leaderboard stats
    api.get(`/stats/leaderboard?tournament=${id}`).then((r) => {
      if (mounted) setLeaderboard(r.leaderboard || { runs: [], wickets: [] });
    }).catch(() => {});

    return () => { mounted = false; };
  }, [id]);

  if (loading) return <div className="page-loading">Loading tournament…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;
  if (!tournament) return <div className="container"><p>Tournament not found.</p></div>;

  const status = getTournamentStatus(tournament);
  const isOrganizerOrAdmin =
    user && (user.role === 'admin' || (tournament.organizer && tournament.organizer._id === user._id));

  return (
    <div className="tournament-page">
      <div className="tournament-banner" style={{ background: tournament.bannerUrl ? `url(${tournament.bannerUrl}) center/cover` : '#0B1F2A' }}>
        <div className="container">
          <Badge status={status} />
          <h1>{tournament.name}</h1>
          <p>{tournament.format} · {tournament.sportVariant || 'Cricket'} · {tournament.maxSquadSize || 0} max squad</p>
          <p className="tournament-banner-dates">
            {tournament.startDate ? new Date(tournament.startDate).toLocaleDateString('en-IN') : 'TBD'} → {tournament.endDate ? new Date(tournament.endDate).toLocaleDateString('en-IN') : 'TBD'}
          </p>
          {isOrganizerOrAdmin && (
            <Link to={`/tournaments/${id}/edit`} className="btn btn-outline btn-sm" style={{ marginTop: '0.75rem' }}>Edit tournament</Link>
          )}
        </div>
      </div>

      <div className="container">
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>

        {tab === 'Overview' && (
          <div className="section">
            <div className="tournament-overview-grid">
              <div>
                <h3>Venues</h3>
                {tournament.venues?.length ? (
                  <ul className="plain-list">
                    {tournament.venues.map((v) => <li key={v}>{v}</li>)}
                  </ul>
                ) : <p className="page-sub">No venues listed.</p>}
              </div>
              <div>
                <h3>Format</h3>
                <p>{tournament.format} — {tournament.oversPerInnings || '?'} overs per innings.</p>
              </div>
              <div>
                <h3>Registration</h3>
                {tournament.registrationOpen ? (
                  <Link to={`/tournaments/${tournament._id}/register`} className="btn btn-outline btn-sm">Apply as a team</Link>
                ) : (
                  <p className="page-sub">Registration is currently closed.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'Fixtures' && (
          <div className="section">
            {fixtures.length === 0 ? (
              <EmptyState title="No fixtures yet" message="Fixtures will appear here once the organizer generates the schedule." />
            ) : (
              <div className="grid grid-2">
                {fixtures.map((m) => <FixtureCard key={m._id} match={m} />)}
              </div>
            )}
          </div>
        )}

        {tab === 'Points table' && (
          <div className="section">
            {pointsTable.length === 0 ? (
              <EmptyState title="No points data yet" message="The points table updates automatically as matches are completed." />
            ) : (
              <div className="table-wrap">
                <table className="data-table points-table">
                  <thead>
                    <tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>L</th><th>T</th><th>Pts</th><th>NRR</th></tr>
                  </thead>
                  <tbody>
                    {pointsTable.map((row, i) => (
                      <tr key={row.team?._id || i} className={i < 4 ? 'qualified-row' : ''}>
                        <td>{i + 1}</td>
                        <td className="team-cell">
                          <Avatar name={row.team?.name || 'Team'} size={24} />
                          {' '}{row.team?.name}
                        </td>
                        <td>{row.played}</td>
                        <td>{row.won}</td>
                        <td>{row.lost}</td>
                        <td>{row.tied}</td>
                        <td><strong>{row.points}</strong></td>
                        <td>{row.nrr > 0 ? '+' : ''}{(row.nrr || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'Leaderboard' && (
          <div className="section">
            {leaderboard.runs.length === 0 && leaderboard.wickets.length === 0 ? (
              <EmptyState title="No stats yet" message="Player stats appear here as matches are scored." />
            ) : (
              <div className="grid grid-2">
                <LeaderboardList title="Most runs" entries={leaderboard.runs} unit="runs" />
                <LeaderboardList title="Most wickets" entries={leaderboard.wickets} unit="wickets" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LeaderboardList({ title, entries, unit }) {
  return (
    <div className="card leaderboard-card">
      <h3>{title}</h3>
      {entries.length === 0 ? (
        <p className="page-sub">No data yet.</p>
      ) : (
        <ol className="leaderboard-list">
          {entries.map((e, i) => (
            <li key={e.player?._id || i}>
              <span className="lb-rank">{i + 1}</span>
              <Avatar name={e.player?.user?.name || 'Player'} size={30} />
              <span className="lb-name">{e.player?.user?.name || 'Player'}</span>
              <span className="lb-value">{e.value} {unit}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
