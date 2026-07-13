import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getLiveState } from '../../services/matchService';
import OverTimeline from '../../components/scoring/OverTimeline';
import Avatar from '../../components/common/Avatar';

export default function LiveMatch() {
  const { id } = useParams();
  const [matchData, setMatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fallback to polling since socket.io-client couldn't be installed due to network errors.
  useEffect(() => {
    let mounted = true;

    const fetchLive = () => {
      getLiveState(id)
        .then((res) => {
          if (mounted) {
            setMatchData(res);
            setLoading(false);
          }
        })
        .catch((err) => {
          if (mounted && loading) {
            setError(err.message);
            setLoading(false);
          }
        });
    };

    fetchLive();
    const timer = setInterval(fetchLive, 3000); // Poll every 3 seconds

    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [id, loading]);

  if (loading) return <div className="page-loading">Connecting to live feed…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;
  if (!matchData || !matchData.match) return <div className="container"><p>Match not found.</p></div>;

  const { match, liveState } = matchData;

  if (match.status !== 'Live') {
    return (
      <div className="container">
        <p>This match isn't live right now. Status: {match.status}</p>
        <Link to={`/matches/${match._id}`} className="btn btn-outline">Back to match details</Link>
      </div>
    );
  }

  const battingTeam = match.teamA?._id === liveState.battingTeam ? match.teamA : match.teamB;
  const bowlingTeam = match.teamA?._id === liveState.battingTeam ? match.teamB : match.teamA;

  return (
    <div className="container live-match-page">
      <div className="live-status-bar"><i className="live-dot" /> LIVE · updating in real time</div>

      <div className="live-scorecard">
        <div className="live-scorecard-team">
          <Avatar name={battingTeam?.name || 'TBD'} size={40} />
          <div>
            <h2>{battingTeam?.shortCode || 'TBA'}</h2>
            <span>Innings {liveState.innings}</span>
          </div>
        </div>
        <div className="live-scorecard-score">
          <span className="live-score-num">{liveState.score}/{liveState.wickets}</span>
          <span className="live-score-overs">({liveState.overs} overs)</span>
        </div>
      </div>

      <div className="live-meta-row">
        <div><span>Target</span><strong>{liveState.target || '-'}</strong></div>
        <div><span>Need</span><strong>{liveState.target ? Math.max(liveState.target - liveState.score, 0) : '-'} runs</strong></div>
        <div><span>CRR</span><strong>{liveState.currentRunRate || '0.00'}</strong></div>
        <div><span>RRR</span><strong>{liveState.requiredRunRate || '-'}</strong></div>
      </div>

      <div className="section">
        <div className="section-head"><h3>This over</h3></div>
        <OverTimeline balls={liveState.recentBalls || []} />
      </div>

      <div className="live-players-grid">
        <div className="card">
          <h4>Batting</h4>
          {liveState.striker ? (
             <PlayerLine label={(liveState.striker.name || 'Striker') + ' *'} sub={`${liveState.striker.runs} (${liveState.striker.balls})`} />
          ) : <PlayerLine label="Striker" sub="-" />}
          
          {liveState.nonStriker ? (
             <PlayerLine label={liveState.nonStriker.name || 'Non-striker'} sub={`${liveState.nonStriker.runs} (${liveState.nonStriker.balls})`} />
          ) : <PlayerLine label="Non-striker" sub="-" />}
        </div>
        <div className="card">
          <h4>Bowling — {bowlingTeam?.shortCode || 'TBB'}</h4>
          {liveState.bowler ? (
            <PlayerLine label={liveState.bowler.name || 'Bowler'} sub={`${liveState.bowler.overs} ov · ${liveState.bowler.runs}/${liveState.bowler.wickets}`} />
          ) : <PlayerLine label="Bowler" sub="-" />}
        </div>
      </div>

      <Link to={`/matches/${match._id}/scorecard`} className="btn btn-outline">Full scorecard</Link>
    </div>
  );
}

function PlayerLine({ label, sub }) {
  return (
    <div className="player-line">
      <span>{label}</span>
      <span className="player-line-sub">{sub}</span>
    </div>
  );
}
