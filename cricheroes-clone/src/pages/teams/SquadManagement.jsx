import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/common/Avatar';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { getTeam, removePlayer, setCaptain, createJoinRequest } from '../../services/teamService';

export default function SquadManagement() {
  const { id } = useParams();
  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [squad, setSquad] = useState([]);
  const [captain, setCaptainId] = useState(null);
  const [viceCaptain, setViceCaptainId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const loadTeam = () => {
    setLoading(true);
    getTeam(id)
      .then((t) => {
        setTeam(t);
        setSquad(t.players || []);
        setCaptainId(t.captain?._id || t.captain || null);
        setViceCaptainId(t.viceCaptain?._id || t.viceCaptain || null);
        setLoading(false);
      })
      .catch((err) => { setError(err.message); setLoading(false); });
  };

  useEffect(() => { loadTeam(); }, [id]);

  // Permission check
  const isManager = user && team && (
    team.manager?._id === user._id || team.manager === user._id
  );
  const isAdmin = user?.role === 'admin';

  if (loading) return <div className="page-loading">Loading squad…</div>;
  if (error) return <div className="container"><div className="form-error">{error}</div></div>;
  if (!team) return <div className="container"><p>Team not found.</p></div>;
  if (!isManager && !isAdmin) {
    return <div className="container"><p className="form-error">Only the team manager can manage the squad.</p></div>;
  }

  const handleRemove = async (playerId) => {
    setSaving(true);
    try {
      await removePlayer(id, playerId);
      showToast('Player removed.');
      loadTeam();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCaptaincy = async () => {
    setSaving(true);
    try {
      await setCaptain(id, { captainId: captain, viceCaptainId: viceCaptain });
      showToast('Captaincy saved!');
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSendInvite = async () => {
    if (!search.trim()) return;
    setSaving(true);
    try {
      // search is used as a player ID here — in a real flow you'd search first
      await createJoinRequest(id, search.trim());
      showToast('Join request sent!');
      setSearch('');
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container">
      <h1>Manage squad — {team.name}</h1>
      {toast && <div className="scorer-toast">{toast}</div>}

      <div className="section">
        <div className="section-head"><h2>Invite a player</h2></div>
        <p className="field-hint">Enter the player's user ID to send them a join request.</p>
        <div className="inline-search">
          <input
            placeholder="Player ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button variant="outline" loading={saving} onClick={handleSendInvite}>Send request</Button>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Current squad ({squad.length})</h2>
          <span className="page-sub">Min 11, max 18 players</span>
        </div>

        {squad.length === 0 ? (
          <EmptyState
            title="No players yet"
            message="Send join requests to build your squad."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th></th>
                    <th>Player</th>
                    <th>Role</th>
                    <th>Captain</th>
                    <th>Vice-captain</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {squad.map((p) => {
                    const pid = p._id;
                    const pname = p.user?.name || 'Player';
                    return (
                      <tr key={pid}>
                        <td><Avatar name={pname} size={32} /></td>
                        <td>{pname}</td>
                        <td>{p.battingStyle || '—'}</td>
                        <td>
                          <input
                            type="radio"
                            name="captain"
                            checked={captain === pid}
                            onChange={() => setCaptainId(pid)}
                          />
                        </td>
                        <td>
                          <input
                            type="radio"
                            name="viceCaptain"
                            checked={viceCaptain === pid}
                            onChange={() => setViceCaptainId(pid)}
                          />
                        </td>
                        <td>
                          <button
                            className="link-danger"
                            onClick={() => handleRemove(pid)}
                            disabled={saving}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Button loading={saving} onClick={handleSaveCaptaincy} variant="outline">
              Save captaincy
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
