import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { FixtureCard } from '../../components/cards/Cards';
import EmptyState from '../../components/common/EmptyState';
import { getDashboard } from '../../services/dashboardService';

import { FaTrophy, FaUser, FaCalendarAlt, FaBullhorn, FaCheckCircle, FaTimesCircle, FaBell } from 'react-icons/fa';

const roleLabels = {
  player: 'Player',
  teamManager: 'Team manager',
  organizer: 'Organizer',
  scorer: 'Scorer',
  umpire: 'Umpire',
  admin: 'Admin',
};

const ICONS = {
  Milestone: <FaTrophy />,
  JoinRequest: <FaUser />,
  FixtureUpdated: <FaCalendarAlt />,
  TournamentPublished: <FaBullhorn />,
  TeamApplicationApproved: <FaCheckCircle color="var(--success)" />,
  TeamApplicationRejected: <FaTimesCircle color="var(--danger)" />,
  JoinRequestApproved: <FaCheckCircle color="var(--success)" />,
  JoinRequestRejected: <FaTimesCircle color="var(--danger)" />,
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    setLoading(true);

    getDashboard(user.role)
      .then((d) => { if (mounted) { setData(d); setLoading(false); } })
      .catch((err) => { if (mounted) { setError(err.message); setLoading(false); } });

    return () => { mounted = false; };
  }, [user]);

  if (!user) return null;

  return (
    <DashboardLayout>
      <div className="page-head">
        <div>
          <h1>Welcome back, {user.name.split(' ')[0]}</h1>
          <p className="page-sub">{roleLabels[user.role] || user.role} dashboard</p>
        </div>
      </div>

      {loading && <div className="page-loading">Loading your dashboard…</div>}
      {error && <div className="form-error">{error}</div>}

      {!loading && !error && data && (
        <>
          {user.role === 'player' && <PlayerDashboard data={data} icons={ICONS} />}
          {user.role === 'teamManager' && <TeamManagerDashboard data={data} />}
          {user.role === 'organizer' && <OrganizerDashboard data={data} />}
          {user.role === 'scorer' && <ScorerDashboard data={data} />}
          {user.role === 'umpire' && <UmpireDashboard data={data} />}
          {user.role === 'admin' && <AdminSummary data={data} />}
        </>
      )}

      {!loading && !error && !data && (
        <EmptyState
          title="Dashboard unavailable"
          message="We couldn't load your dashboard data. Please try again later."
        />
      )}
    </DashboardLayout>
  );
}

// ── Player ────────────────────────────────────────────────────────
function PlayerDashboard({ data, icons }) {
  const { player, upcomingMatches = [], recentForm = [], notifications = [] } = data;

  const stats = player?.careerStats || {};
  return (
    <>
      <div className="stat-row">
        <StatCard label="Matches" value={stats.matchesPlayed ?? 0} />
        <StatCard label="Runs" value={stats.totalRuns ?? 0} />
        <StatCard label="Wickets" value={stats.totalWickets ?? 0} />
        <StatCard label="Average" value={stats.battingAverage ?? '-'} />
      </div>
      <div className="dash-cols">
        <div className="section">
          <div className="section-head"><h2>Your upcoming matches</h2></div>
          {upcomingMatches.length === 0 ? (
            <EmptyState title="No upcoming matches" message="You'll see your scheduled matches here once fixtures are generated." />
          ) : (
            <div className="grid grid-2">
              {upcomingMatches.map((m) => <FixtureCard key={m._id} match={m} />)}
            </div>
          )}
        </div>
        <NotificationFeed items={notifications} icons={icons} />
      </div>
    </>
  );
}

// ── Team Manager ──────────────────────────────────────────────────
function TeamManagerDashboard({ data }) {
  const { teams = [], upcomingFixtures = [], pendingJoinRequests = [] } = data;

  return (
    <>
      <div className="stat-row">
        <StatCard label="Teams managed" value={teams.length} />
        <StatCard label="Total players" value={teams.reduce((sum, t) => sum + (t.players?.length || 0), 0)} />
        <StatCard label="Upcoming fixtures" value={upcomingFixtures.length} />
        <StatCard label="Pending join requests" value={pendingJoinRequests.length} />
      </div>

      {teams.length === 0 ? (
        <EmptyState
          title="You don't have a team yet"
          message="Create your first team to start managing players and entering tournaments."
          action={<Link to="/teams/new" className="btn btn-primary">Create a team</Link>}
        />
      ) : (
        <>
          {pendingJoinRequests.length > 0 && (
            <div className="section">
              <div className="section-head"><h2>Pending join requests</h2></div>
              <ul className="notification-list compact">
                {pendingJoinRequests.map((r) => (
                  <li key={r._id}>
                    <span className="notif-dot" />
                    <div>
                      <p>{r.player?.user?.name} wants to join your team</p>
                      <Link to={`/teams/${r.team}/squad`} className="btn btn-outline btn-sm">Review →</Link>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="section">
            <div className="section-head">
              <h2>Upcoming fixtures</h2>
            </div>
            {upcomingFixtures.length === 0 ? (
              <EmptyState title="No fixtures yet" message="Fixtures appear here after your tournament organizer generates the schedule." />
            ) : (
              <div className="grid grid-2">
                {upcomingFixtures.map((m) => <FixtureCard key={m._id} match={m} />)}
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-head"><h2>Your teams</h2></div>
            <div className="grid grid-3">
              {teams.map((t) => (
                <Link key={t._id} to={`/teams/${t._id}`} className="card">
                  <h4>{t.name}</h4>
                  <p className="page-sub">{t.players?.length || 0} players · {t.shortCode}</p>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}

// ── Organizer ─────────────────────────────────────────────────────
function OrganizerDashboard({ data }) {
  const { allTournaments = [], activeTournaments = [], pendingApprovals = [], matchesNeedingScorer = [] } = data;

  return (
    <>
      <div className="stat-row">
        <StatCard label="Active tournaments" value={activeTournaments.length} />
        <StatCard label="Pending approvals" value={pendingApprovals.length} />
        <StatCard label="Needs scorer" value={matchesNeedingScorer.length} />
        <StatCard label="Total tournaments" value={allTournaments.length} />
      </div>

      {pendingApprovals.length > 0 && (
        <div className="section">
          <div className="section-head"><h2>Team applications awaiting approval</h2></div>
          <ul className="notification-list compact">
            {pendingApprovals.map((a) => (
              <li key={a._id}>
                <span className="notif-dot" />
                <div>
                  <p><strong>{a.team?.name}</strong> applied to join a tournament</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="section">
        <div className="section-head">
          <h2>Your tournaments</h2>
          <Link to="/tournaments/new">+ Create tournament</Link>
        </div>
        {allTournaments.length === 0 ? (
          <EmptyState
            title="No tournaments yet"
            message="Create your first tournament to start organising matches."
            action={<Link to="/tournaments/new" className="btn btn-primary">Create tournament</Link>}
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Name</th><th>Format</th><th>Status</th><th>Reg?</th></tr></thead>
              <tbody>
                {allTournaments.map((t) => (
                  <tr key={t._id}>
                    <td><Link to={`/tournaments/${t._id}`}>{t.name}</Link></td>
                    <td>{t.format}</td>
                    <td>{t.isPublished ? 'Published' : 'Draft'}</td>
                    <td>{t.registrationOpen ? 'Open' : 'Closed'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// ── Scorer ────────────────────────────────────────────────────────
function ScorerDashboard({ data }) {
  const { assignedMatches = [] } = data;
  return (
    <div className="section">
      <div className="section-head"><h2>Your assigned matches</h2></div>
      {assignedMatches.length === 0 ? (
        <EmptyState title="No assigned matches" message="You'll see matches you've been assigned to score here." />
      ) : (
        <div className="grid grid-2">
          {assignedMatches.map((m) => (
            <div key={m._id} className="card scorer-assignment-card">
              <FixtureCard match={m} />
              {m.status === 'Live' && (
                <Link to={`/matches/${m._id}/score`} className="btn btn-primary btn-sm">Open scorer console</Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Umpire ────────────────────────────────────────────────────────
function UmpireDashboard({ data }) {
  const { assignedMatches = [] } = data;
  return (
    <div className="section">
      <div className="section-head"><h2>Matches you're officiating</h2></div>
      {assignedMatches.length === 0 ? (
        <EmptyState title="No assigned matches" message="Matches you're assigned to umpire will appear here." />
      ) : (
        <div className="grid grid-2">
          {assignedMatches.map((m) => <FixtureCard key={m._id} match={m} />)}
        </div>
      )}
    </div>
  );
}

// ── Admin ─────────────────────────────────────────────────────────
function AdminSummary({ data }) {
  const kpis = data?.kpis || {};
  return (
    <>
      <div className="stat-row">
        <StatCard label="Total users" value={kpis.totalUsers ?? 0} />
        <StatCard label="Active tournaments" value={kpis.activeTournaments ?? 0} />
        <StatCard label="Matches today" value={kpis.matchesToday ?? 0} />
        <StatCard label="Open reports" value={kpis.openReportsCount ?? 0} />
      </div>
      <p><Link to="/admin">Go to the full admin panel →</Link></p>
    </>
  );
}

// ── Shared ────────────────────────────────────────────────────────
function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function NotificationFeed({ items = [], icons = {} }) {
  return (
    <div className="section">
      <div className="section-head"><h2>Notifications</h2></div>
      {items.length === 0 ? (
        <p className="page-sub">No recent notifications.</p>
      ) : (
        <ul className="notification-list compact">
          {items.slice(0, 5).map((n) => (
            <li key={n._id} className={n.isRead ? '' : 'unread'}>
              <span className="notif-dot" />
              <div>
                <p>{n.message}</p>
                <span className="notif-time">{icons[n.type] || <FaBell />} {new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
