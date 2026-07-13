import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getPlayer, updatePlayerProfile } from '../../services/playerService';
import Button from '../../components/common/Button';
import Avatar from '../../components/common/Avatar';

export default function EditPlayerProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [player, setPlayer] = useState(null);
  const [form, setForm] = useState({ battingStyle: 'Right-hand', bowlingStyle: 'None', jersey: '' });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getPlayer(id)
      .then((p) => {
        setPlayer(p);
        setForm({
          battingStyle: p.battingStyle || 'Right-hand',
          bowlingStyle: p.bowlingStyle || 'None',
          jersey: p.jersey || '',
        });
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  if (loading) return <div className="page-loading">Loading profile...</div>;
  if (error) return <div className="container"><p className="form-error">{error}</p></div>;
  if (!player) return <div className="container"><p>Player not found.</p></div>;

  const submit = async (e) => {
    e.preventDefault();
    try {
      await updatePlayerProfile(id, form);
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        navigate(`/players/${id}`);
      }, 1500);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="container narrow">
      <h1>Edit profile</h1>
      {saved && <div className="form-success">Profile updated. Redirecting...</div>}
      <form onSubmit={submit} className="auth-form">
        <div className="photo-upload-row">
          <Avatar name={player.user?.name || 'Player'} size={72} />
          <button type="button" className="btn btn-outline btn-sm">Upload new photo</button>
        </div>
        <label>
          Jersey number
          <input type="number" value={form.jersey} onChange={(e) => setForm({ ...form, jersey: e.target.value })} />
        </label>
        <label>
          Batting style
          <select value={form.battingStyle} onChange={(e) => setForm({ ...form, battingStyle: e.target.value })}>
            <option>Right-hand</option>
            <option>Left-hand</option>
          </select>
        </label>
        <label>
          Bowling style
          <select value={form.bowlingStyle} onChange={(e) => setForm({ ...form, bowlingStyle: e.target.value })}>
            <option>Right-arm fast</option>
            <option>Right-arm spin</option>
            <option>Left-arm fast</option>
            <option>Left-arm spin</option>
            <option>None</option>
          </select>
        </label>
        <Button type="submit">Save changes</Button>
      </form>
    </div>
  );
}
