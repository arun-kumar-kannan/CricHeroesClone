import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import { getMatch } from '../../services/matchService';
import { useAuth } from '../../context/AuthContext';

export default function MatchDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    getMatch(id)
      .then((m) => {
        if (mounted) {
          setMatch(m);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => { mounted = false; };
  }, [id]);

  if (loading) return <div className="page-loading">Loading match details…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;
  if (!match) return <div className="container"><p>Match not found.</p></div>;

  const a = match.teamA || { name: 'TBD', shortCode: 'TBA' };
  const b = match.teamB || { name: 'TBD', shortCode: 'TBB' };

  const isScorer = user && match.scorer && (match.scorer._id === user._id || match.scorer === user._id);
  const isAdmin = user?.role === 'admin';

  return (
    <div className="container match-details-page">
      <div className="match-details-head">
        <Badge status={match.status} />
        <span>
          {match.venue} ·{' '}
          {match.scheduledAt ? new Date(match.scheduledAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'TBD'}
        </span>
      </div>

      <div className="match-teams-row">
        <div className="match-team-block">
          <Avatar name={a.name} size={64} />
          <h3>{a.name}</h3>
        </div>
        <span className="vs-big">VS</span>
        <div className="match-team-block">
          <Avatar name={b.name} size={64} />
          <h3>{b.name}</h3>
        </div>
      </div>

      {match.toss && match.toss.winner && (
        <p className="match-toss">
          {match.toss.winner.name || 'A team'} won the toss and chose to {match.toss.decision?.toLowerCase() || 'bat'}.
        </p>
      )}

      {match.status === 'Completed' && match.result && (
        <div className="match-result-banner">
          <p>
            {a.shortCode} {match.firstInnings?.score || 0}/{match.firstInnings?.wickets || 0} ·{' '}
            {b.shortCode} {match.secondInnings?.score || 0}/{match.secondInnings?.wickets || 0}
          </p>
          <h3>
            {match.result.winner ? `${match.result.winner.name} won` : 'Match Drawn/Tied'}{' '}
            {match.result.margin ? `by ${match.result.margin}` : ''}
          </h3>
          {match.result.manOfTheMatch && (
            <p>Player of the match: {match.result.manOfTheMatch.name || 'Unknown'}</p>
          )}
        </div>
      )}

      <div className="match-actions">
        {match.status === 'Live' && (
          <Link to={`/matches/${match._id}/live`} className="btn btn-primary">Watch live</Link>
        )}
        {(isScorer || isAdmin) && ['Scheduled', 'Toss', 'Live', 'InningsBreak'].includes(match.status) && (
          <Link to={`/matches/${match._id}/score`} className="btn btn-primary">Open scorer console</Link>
        )}
        {['Live', 'Completed', 'InningsBreak'].includes(match.status) && (
          <Link to={`/matches/${match._id}/scorecard`} className="btn btn-outline">View scorecard</Link>
        )}
      </div>
    </div>
  );
}
