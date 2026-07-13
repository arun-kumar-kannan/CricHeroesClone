import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TournamentCard } from '../../components/cards/Cards';
import EmptyState from '../../components/common/EmptyState';
import { fetchPublicTournaments } from '../../services/dataService';

export default function TournamentListing() {
  const [status, setStatus] = useState('All');
  const [format, setFormat] = useState('All');
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    fetchPublicTournaments({ status: 'published' })
      .then((items) => {
        if (!ignore) {
          setTournaments(items);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          setTournaments([]);
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const filtered = useMemo(
    () =>
      tournaments.filter((t) => {
        const normalizedStatus = t.status || 'Upcoming';
        const matchesStatus = status === 'All' || normalizedStatus === status;
        const matchesFormat = format === 'All' || t.format === format;
        return matchesStatus && matchesFormat;
      }),
    [tournaments, status, format]
  );

  return (
    <div className="container">
      <div className="page-head">
        <div>
          <h1>Tournaments</h1>
          <p className="page-sub">Browse everything running across the platform</p>
        </div>
        <Link to="/tournaments/new" className="btn btn-primary">+ Create tournament</Link>
      </div>

      <div className="filter-row">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {['All', 'Live', 'Upcoming', 'Completed'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={format} onChange={(e) => setFormat(e.target.value)}>
          {['All', 'Knockout', 'League', 'League + Knockout', 'Round Robin'].map((f) => <option key={f}>{f}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="page-loading">Loading tournaments…</div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No tournaments match" message="Try a different filter combination." />
      ) : (
        <div className="grid grid-3">
          {filtered.map((t) => <TournamentCard key={t._id || t.id} tournament={t} />)}
        </div>
      )}
    </div>
  );
}
