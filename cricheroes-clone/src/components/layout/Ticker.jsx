import { useEffect, useMemo, useState } from 'react';
import { fetchMatches } from '../../services/dataService';

const normalizeTeam = (team) => {
  if (!team) return { shortCode: 'UNK' };
  if (typeof team === 'string') return { shortCode: team.slice(0, 3).toUpperCase() };
  return {
    shortCode: team.shortCode || team.name?.slice(0, 3).toUpperCase() || 'UNK',
    name: team.name || 'Unknown',
  };
};

export default function Ticker() {
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    let ignore = false;

    fetchMatches()
      .then((items) => {
        if (!ignore) setMatches(items);
      })
      .catch(() => {
        if (!ignore) setMatches([]);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const items = useMemo(() => {
    const live = matches.filter((m) => m.status === 'Live');
    const recent = matches.filter((m) => m.status === 'Completed');
    return [...live, ...recent].slice(0, 6);
  }, [matches]);

  if (items.length === 0) return null;

  const renderItem = (match) => {
    const a = normalizeTeam(match.teamA);
    const b = normalizeTeam(match.teamB);

    if (match.status === 'Live') {
      return (
        <span key={match.id || match._id} className="ticker-item">
          <i className="live-dot" />
          <strong>{a.shortCode}</strong> vs <strong>{b.shortCode}</strong> · live now
        </span>
      );
    }

    return (
      <span key={match.id || match._id} className="ticker-item">
        {a.shortCode} vs {b.shortCode} · {match.status}
      </span>
    );
  };

  return (
    <div className="ticker">
      <span className="ticker-label">LIVE SCORES</span>
      <div className="ticker-track">
        <div className="ticker-content">
          {items.map(renderItem)}
          {items.map((match) => renderItem({ ...match, id: `${match.id || match._id}-dup` }))}
        </div>
      </div>
    </div>
  );
}
