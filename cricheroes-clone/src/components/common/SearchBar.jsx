import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchSearchResults } from '../../services/dataService';

export default function SearchBar({ compact = false }) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;

    if (query.trim().length < 2) {
      setResults([]);
      return () => {
        ignore = true;
      };
    }

    fetchSearchResults(query.trim())
      .then((payload) => {
        if (ignore) return;

        const entries = [];
        const grouped = payload || {};

        const mapResults = (items, type) =>
          (items || []).map((item) => ({
            type,
            id: item._id || item.id,
            label: item.name || item.title || item.team?.name || 'Unknown',
          }));

        entries.push(...mapResults(grouped.players, 'Player'));
        entries.push(...mapResults(grouped.teams, 'Team'));
        entries.push(...mapResults(grouped.tournaments, 'Tournament'));
        entries.push(...mapResults(grouped.matches, 'Match'));

        setResults(entries.slice(0, 6));
      })
      .catch(() => {
        if (!ignore) setResults([]);
      });

    return () => {
      ignore = true;
    };
  }, [query]);

  const goTo = (r) => {
    setQuery('');
    setFocused(false);
    if (r.type === 'Player') navigate(`/players/${r.id}`);
    if (r.type === 'Team') navigate(`/teams/${r.id}`);
    if (r.type === 'Tournament') navigate(`/tournaments/${r.id}`);
    if (r.type === 'Match') navigate(`/matches/${r.id}`);
  };

  const submit = (e) => {
    e.preventDefault();
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <form className={`searchbar ${compact ? 'searchbar-compact' : ''}`} onSubmit={submit}>
      <span className="searchbar-icon">⌕</span>
      <input
        type="text"
        placeholder="Search players, teams, tournaments…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
      />
      {focused && results.length > 0 && (
        <div className="searchbar-dropdown">
          {results.map((r) => (
            <button type="button" key={`${r.type}-${r.id}`} onMouseDown={() => goTo(r)}>
              <span className="searchbar-type">{r.type}</span> {r.label}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
