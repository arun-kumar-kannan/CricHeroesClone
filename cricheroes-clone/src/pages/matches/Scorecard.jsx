import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getFullScorecard } from '../../services/matchService';
import RunRateChart from '../../components/scoring/RunRateChart';

export default function Scorecard() {
  const { id } = useParams();
  const [scorecardData, setScorecardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Batting');

  useEffect(() => {
    let mounted = true;
    getFullScorecard(id)
      .then((data) => {
        if (mounted) {
          setScorecardData(data);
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

  if (loading) return <div className="page-loading">Loading scorecard…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;
  if (!scorecardData || !scorecardData.match) return <div className="container"><p>Match not found.</p></div>;

  const { match, scorecards } = scorecardData;
  const a = match.teamA || { name: 'TBA', shortCode: 'TBA' };
  const b = match.teamB || { name: 'TBB', shortCode: 'TBB' };

  // Use the first innings scorecard for display (a more complex app would have tabs per innings)
  const activeScorecard = scorecards && scorecards.length > 0 ? scorecards[0] : null;
  const batting = activeScorecard?.batting || [];
  const bowling = activeScorecard?.bowling || [];

  return (
    <div className="container">
      <h1>Scorecard — {a.shortCode} vs {b.shortCode}</h1>
      <p className="page-sub">{match.venue}</p>

      <div className="tabs">
        {['Batting', 'Bowling', 'Graph'].map((t) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'Batting' && (
        <div className="table-wrap">
          {batting.length === 0 ? (
            <p className="page-sub">No batting data available yet.</p>
          ) : (
            <table className="data-table scorecard-table">
              <thead><tr><th>Batter</th><th>Dismissal</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>
              <tbody>
                {batting.map((row) => (
                  <tr key={row.player?._id || row._id}>
                    <td>{row.player?.user?.name || 'Unknown'}</td>
                    <td className="dismissal-cell">{row.dismissalType ? `${row.dismissalType}` : 'not out'}</td>
                    <td><strong>{row.runs}</strong></td>
                    <td>{row.balls}</td>
                    <td>{row.fours}</td>
                    <td>{row.sixes}</td>
                    <td>{row.balls > 0 ? ((row.runs / row.balls) * 100).toFixed(1) : '0.0'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {activeScorecard && (
             <p className="field-hint">
               Extras: {activeScorecard.extras.total} (w {activeScorecard.extras.wides}, nb {activeScorecard.extras.noBalls}, b {activeScorecard.extras.byes}, lb {activeScorecard.extras.legByes})
             </p>
          )}
        </div>
      )}

      {tab === 'Bowling' && (
        <div className="table-wrap">
          {bowling.length === 0 ? (
            <p className="page-sub">No bowling data available yet.</p>
          ) : (
            <table className="data-table scorecard-table">
              <thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead>
              <tbody>
                {bowling.map((row) => (
                  <tr key={row.player?._id || row._id}>
                    <td>{row.player?.user?.name || 'Unknown'}</td>
                    <td>{row.overs}</td>
                    <td>{row.maidens}</td>
                    <td>{row.runsConceded}</td>
                    <td><strong>{row.wickets}</strong></td>
                    <td>{row.overs > 0 ? (row.runsConceded / row.overs).toFixed(2) : '0.00'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'Graph' && (
        <div className="section">
          <h3>Runs per over</h3>
          {/* Note: A real implementation would fetch graph data from API and pass to RunRateChart */}
          <RunRateChart />
        </div>
      )}
    </div>
  );
}
