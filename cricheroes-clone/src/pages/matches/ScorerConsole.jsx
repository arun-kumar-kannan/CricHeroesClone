import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getLiveState } from '../../services/matchService';
import { recordDelivery, undoLastDelivery, setBatsmen, setBowler } from '../../services/scoringService';
import { useAuth } from '../../context/AuthContext';
import ScoringPad from '../../components/scoring/ScoringPad';
import OverTimeline from '../../components/scoring/OverTimeline';

export default function ScorerConsole() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [matchData, setMatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [processing, setProcessing] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const fetchLive = async () => {
    try {
      const res = await getLiveState(id);
      setMatchData(res);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLive();
  }, [id]);

  if (loading) return <div className="page-loading">Loading scorer console…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;
  if (!matchData || !matchData.match) return <div className="container"><p>Match not found.</p></div>;

  const { match, liveState } = matchData;
  const isScorer = user && match.scorer && (match.scorer._id === user._id || match.scorer === user._id);
  const isAdmin = user?.role === 'admin';

  if (!isScorer && !isAdmin) {
    return <div className="container"><p className="form-error">You are not authorized to score this match.</p></div>;
  }

  const battingTeam = match.teamA?._id === liveState.battingTeam ? match.teamA : match.teamB;

  const handleDelivery = async (payload) => {
    if (processing) return;
    setProcessing(true);
    try {
      await recordDelivery(id, payload);
      showToast('Delivery recorded.');
      await fetchLive(); // Refresh state
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleRun = (runs) => handleDelivery({ runs, extras: { type: 'none', runs: 0 }, isWicket: false });
  const handleExtra = (type) => handleDelivery({ runs: 0, extras: { type, runs: 1 }, isWicket: false });
  const handleWicket = () => handleDelivery({ runs: 0, extras: { type: 'none', runs: 0 }, isWicket: true, wicketType: 'bowled' }); // Simplified

  const handleUndo = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      await undoLastDelivery(id);
      showToast('Last delivery undone.');
      await fetchLive();
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="container scorer-console-page">
      <div className="scorer-console-head">
        <div>
          <h1>Scorer console</h1>
          <p className="page-sub">{battingTeam?.name || 'TBA'} batting · Innings {liveState.innings}</p>
        </div>
        <div className="scorer-live-score">
          {liveState.score}/{liveState.wickets} <span>({liveState.overs} ov)</span>
        </div>
      </div>

      {toast && <div className="scorer-toast">{toast}</div>}

      <div className="section">
        <div className="section-head"><h3>This over</h3></div>
        <OverTimeline balls={liveState.recentBalls || []} />
      </div>

      <div className="scorer-current-players">
        <span>Striker: <strong>{liveState.striker?.name || 'Unknown'}</strong> {liveState.striker?.runs || 0} ({liveState.striker?.balls || 0})</span>
        <span>Non-striker: <strong>{liveState.nonStriker?.name || 'Unknown'}</strong> {liveState.nonStriker?.runs || 0} ({liveState.nonStriker?.balls || 0})</span>
        <span>Bowler: <strong>{liveState.bowler?.name || 'Unknown'}</strong></span>
      </div>

      <ScoringPad onRun={handleRun} onExtra={handleExtra} onWicket={handleWicket} onUndo={handleUndo} />

      <p className="field-hint">Undo is only available for the most recent delivery, within a 2-minute grace window.</p>
    </div>
  );
}
