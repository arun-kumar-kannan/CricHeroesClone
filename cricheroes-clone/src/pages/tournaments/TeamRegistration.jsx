import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import { getTeam } from '../../services/teamService';
import { applyTeamToTournament } from '../../services/dataService';

export default function TeamRegistration() {
  const { id: tournamentId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load teams managed by this user
  useEffect(() => {
    if (!user) return;
    // The dashboard/team endpoint returns teams managed by the user
    import('../../services/dashboardService').then(({ getDashboard }) => {
      getDashboard('teamManager')
        .then((data) => {
          const managed = data?.teams || [];
          setTeams(managed);
          if (managed.length > 0) setSelectedTeam(managed[0]._id);
        })
        .catch(() => setTeams([]))
        .finally(() => setFetching(false));
    });
  }, [user]);

  const submit = async (e) => {
    e.preventDefault();
    if (!selectedTeam) { setError('Please select a team.'); return; }
    setError('');
    setLoading(true);
    try {
      await applyTeamToTournament(tournamentId, selectedTeam);
      setSuccess('Application submitted! The organizer will review your request.');
      setTimeout(() => navigate(`/tournaments/${tournamentId}`), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="page-loading">Loading your teams…</div>;

  return (
    <div className="container narrow">
      <h1>Apply to tournament</h1>
      <p className="page-sub">Submit your team's application to participate in this tournament.</p>

      {error && <div className="form-error">{error}</div>}
      {success && <div className="form-success">{success}</div>}

      {teams.length === 0 ? (
        <div>
          <p>You don't manage any teams yet.</p>
          <Button onClick={() => navigate('/teams/new')}>Create a team first</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="auth-form">
          <label>
            Select your team
            <select value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)}>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>{t.name} ({t.shortCode})</option>
              ))}
            </select>
          </label>
          <Button type="submit" loading={loading}>Apply to tournament</Button>
        </form>
      )}
    </div>
  );
}
