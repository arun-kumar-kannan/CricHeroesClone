import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Ticker from '../components/layout/Ticker';
import { TournamentCard, FixtureCard } from '../components/cards/Cards';
import { fetchMatches, fetchTournaments } from '../services/dataService';

const normalizeTournament = (tournament) => ({
  id: tournament._id || tournament.id,
  name: tournament.name,
  format: tournament.format,
  sport: tournament.sportVariant || 'Tennis ball',
  venues: tournament.venues || [],
  startDate: tournament.startDate,
  endDate: tournament.endDate,
  isPublished: tournament.isPublished,
  status: getTournamentStatus(tournament),
  teamsCount: tournament.teamsCount || tournament.maxSquadSize || 0,
  bannerColor: tournament.bannerUrl || '#0B1F2A',
});

const normalizeMatch = (match) => ({
  ...match,
  id: match._id || match.id,
  teamA: typeof match.teamA === 'object' ? match.teamA : { name: 'Team A', shortCode: 'T1' },
  teamB: typeof match.teamB === 'object' ? match.teamB : { name: 'Team B', shortCode: 'T2' },
  status: match.status || 'Scheduled',
});

function getTournamentStatus(tournament) {
  const now = new Date();
  const startDate = tournament.startDate ? new Date(tournament.startDate) : null;
  const endDate = tournament.endDate ? new Date(tournament.endDate) : null;

  if (!tournament.isPublished) return 'Draft';
  if (startDate && endDate && startDate <= now && now <= endDate) return 'Live';
  if (startDate && now < startDate) return 'Upcoming';
  if (endDate && now > endDate) return 'Completed';
  return 'Upcoming';
}

export default function Home() {
  const [tournaments, setTournaments] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    Promise.all([fetchTournaments(), fetchMatches()])
      .then(([tournamentData, matchData]) => {
        if (ignore) return;

        const normalizedTournaments = (tournamentData || []).map(normalizeTournament);
        const normalizedMatches = (matchData || []).map(normalizeMatch);

        setTournaments(normalizedTournaments);
        setMatches(normalizedMatches);
        setLoading(false);
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.message || 'Unable to load live tournament data right now.');
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const liveMatches = useMemo(
    () => matches.filter((match) => match.status === 'Live'),
    [matches]
  );

  const upcoming = useMemo(
    () => matches.filter((match) => ['Scheduled', 'Upcoming'].includes(match.status)),
    [matches]
  );

  return (
    <div className="home">
      <Ticker />

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Season 5 · underway now</span>
          <h1>Every dot ball, six, and run-out — scored live, from the boundary.</h1>
          <p>
            Run your box-cricket league or turf tournament the way it deserves: real fixtures,
            a real points table, and a scorer console built for one thumb and a phone.
          </p>
          <div className="hero-actions">
            <Link to="/tournaments" className="btn btn-primary btn-lg">Browse tournaments</Link>
            <Link to="/register" className="btn btn-outline btn-lg">Start scoring for free</Link>
          </div>
        </div>
        <div className="hero-scoreboard">
          {liveMatches.length > 0 ? (
            <LiveScorePreview match={liveMatches[0]} />
          ) : (
            <div className="hero-scoreboard-empty">No match in progress right now.</div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Tournaments running now</h2>
          <Link to="/tournaments">View all →</Link>
        </div>

        {loading ? (
          <div className="page-loading">Loading live tournaments…</div>
        ) : error ? (
          <div className="form-error">{error}</div>
        ) : (
          <div className="grid grid-3">
            {tournaments.map((t) => (
              <TournamentCard key={t.id} tournament={t} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Upcoming fixtures</h2>
        </div>
        <div className="grid grid-2">
          {upcoming.map((match) => (
            <FixtureCard key={match.id} match={match} />
          ))}
        </div>
      </section>

      <section className="section role-section">
        <div className="section-head">
          <h2>One platform, five roles</h2>
        </div>
        <div className="grid grid-4">
          {[
            { role: 'Player', copy: 'Track your career stats automatically after every match you play.' },
            { role: 'Team manager', copy: 'Build a squad, manage join requests, and follow fixtures.' },
            { role: 'Organizer', copy: 'Run knockout, league, or group formats end-to-end.' },
            { role: 'Scorer', copy: 'Record every ball live — undo mistakes within the grace window.' },
          ].map((r) => (
            <div key={r.role} className="role-card">
              <h4>{r.role}</h4>
              <p>{r.copy}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function LiveScorePreview({ match }) {
  const teamA = match.teamA || {};
  const teamB = match.teamB || {};
  const shortA = teamA.shortCode || teamA.name?.slice(0, 3).toUpperCase() || 'TEAM';
  const shortB = teamB.shortCode || teamB.name?.slice(0, 3).toUpperCase() || 'TEAM';

  return (
    <div className="live-preview">
      <div className="live-preview-head">
        <i className="live-dot" /> LIVE · {shortA} vs {shortB}
      </div>
      <div className="live-preview-score">{shortA} vs {shortB}</div>
      <div className="live-preview-overs">Live match is now broadcasting from the API feed.</div>
      <div className="live-preview-target">Venue {match.venue || 'TBD'}</div>
      <Link to={`/matches/${match.id}/live`} className="btn btn-primary btn-sm">Watch live</Link>
    </div>
  );
}
