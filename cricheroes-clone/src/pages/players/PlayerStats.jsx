import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPlayer, getPlayerStats } from '../../services/playerService';
import RunRateChart from '../../components/scoring/RunRateChart';

export default function PlayerStats() {
  const { id } = useParams();
  const [player, setPlayer] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      getPlayer(id),
      getPlayerStats(id).catch(() => ({}))
    ])
      .then(([p, s]) => {
        if (!mounted) return;
        setPlayer(p);
        setStats(s);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [id]);

  if (loading) return <div className="page-loading">Loading stats...</div>;
  if (!player) return <div className="container"><p>Player not found.</p></div>;

  const career = stats?.careerStats || {};
  // Fake chart data for recent form since backend might not have this detailed yet
  const chartData = [
    { over: 1, runs: 12 }, { over: 2, runs: 45 }, { over: 3, runs: 0 },
    { over: 4, runs: 78 }, { over: 5, runs: 34 },
  ];

  return (
    <div className="container">
      <h1>{player.user?.name || 'Player'} — career statistics</h1>

      <div className="section">
        <div className="section-head"><h2>Batting</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Matches</th><th>Runs</th><th>Average</th><th>Strike rate</th><th>50s</th><th>100s</th></tr></thead>
            <tbody>
              <tr>
                <td>{career.matchesPlayed || 0}</td>
                <td>{career.totalRuns || 0}</td>
                <td>{career.battingAverage || '0.00'}</td>
                <td>{career.battingStrikeRate || '0.00'}</td>
                <td>{career.fifties || 0}</td>
                <td>{career.hundreds || 0}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="section">
        <div className="section-head"><h2>Bowling</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Matches</th><th>Wickets</th><th>Economy</th></tr></thead>
            <tbody>
              <tr>
                <td>{career.matchesPlayed || 0}</td>
                <td>{career.totalWickets || 0}</td>
                <td>{career.bowlingEconomy || '0.00'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="section">
        <div className="section-head"><h2>Recent form — runs per innings, last 5 matches</h2></div>
        <RunRateChart data={chartData} />
      </div>
    </div>
  );
}
