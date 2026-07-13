import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SearchBar from '../../components/common/SearchBar';
import { PlayerCard, TeamCard, TournamentCard } from '../../components/cards/Cards';
import EmptyState from '../../components/common/EmptyState';
import { fetchSearchResults } from '../../services/dataService';

const FILTERS = ['All', 'Players', 'Teams', 'Tournaments'];

export default function SearchResults() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const [filter, setFilter] = useState('All');
  const [results, setResults] = useState({ players: [], teams: [], tournaments: [], matches: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let ignore = false;

    if (q.trim().length < 2) {
      setResults({ players: [], teams: [], tournaments: [], matches: [] });
      return () => {
        ignore = true;
      };
    }

    setLoading(true);
    fetchSearchResults(q.trim())
      .then((payload) => {
        if (!ignore) {
          setResults({
            players: payload.players || [],
            teams: payload.teams || [],
            tournaments: payload.tournaments || [],
            matches: payload.matches || [],
          });
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          setResults({ players: [], teams: [], tournaments: [], matches: [] });
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [q]);

  const total = useMemo(
    () => results.players.length + results.teams.length + results.tournaments.length,
    [results]
  );

  return (
    <div className="container">
      <h1>Search</h1>
      <div className="search-page-bar"><SearchBar /></div>

      <div className="filter-row">
        {FILTERS.map((f) => (
          <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      {q.length < 2 ? (
        <EmptyState title="Start typing" message="Enter at least 2 characters to search players, teams, and tournaments." />
      ) : loading ? (
        <div className="page-loading">Searching…</div>
      ) : total === 0 ? (
        <EmptyState title={`No results for "${q}"`} message="Check the spelling or try a broader term." />
      ) : (
        <>
          {(filter === 'All' || filter === 'Players') && results.players.length > 0 && (
            <Section title="Players">
              <div className="grid grid-3">{results.players.map((p) => <PlayerCard key={p._id || p.id} player={p} />)}</div>
            </Section>
          )}
          {(filter === 'All' || filter === 'Teams') && results.teams.length > 0 && (
            <Section title="Teams">
              <div className="grid grid-3">{results.teams.map((t) => <TeamCard key={t._id || t.id} team={t} />)}</div>
            </Section>
          )}
          {(filter === 'All' || filter === 'Tournaments') && results.tournaments.length > 0 && (
            <Section title="Tournaments">
              <div className="grid grid-3">{results.tournaments.map((t) => <TournamentCard key={t._id || t.id} tournament={t} />)}</div>
            </Section>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="section">
      <div className="section-head"><h2>{title}</h2></div>
      {children}
    </div>
  );
}
