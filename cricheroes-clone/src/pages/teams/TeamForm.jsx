import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import { getTeam, createTeam, updateTeam } from '../../services/teamService';

export default function TeamForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', shortCode: '', homeGround: '' });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(Boolean(id));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    getTeam(id)
      .then((t) => {
        setForm({
          name: t.name || '',
          shortCode: t.shortCode || '',
          homeGround: t.homeGround || '',
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setFetching(false));
  }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Team name is required.'); return; }
    if (form.shortCode.length < 2 || form.shortCode.length > 4) {
      setError('Short code must be 2–4 characters.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      if (id) {
        const updated = await updateTeam(id, form);
        navigate(`/teams/${updated._id}`);
      } else {
        const created = await createTeam(form);
        navigate(`/teams/${created._id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="page-loading">Loading team…</div>;

  return (
    <div className="container narrow">
      <h1>{id ? 'Edit team' : 'Create a team'}</h1>
      {error && <div className="form-error">{error}</div>}
      <form onSubmit={submit} className="auth-form">
        <label>
          Team name
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Marina Mavericks"
            required
          />
        </label>
        <label>
          Short code (2–4 characters)
          <input
            maxLength={4}
            minLength={2}
            value={form.shortCode}
            onChange={(e) => setForm({ ...form, shortCode: e.target.value.toUpperCase() })}
            placeholder="MMV"
          />
        </label>
        <label>
          Home ground
          <input
            value={form.homeGround}
            onChange={(e) => setForm({ ...form, homeGround: e.target.value })}
            placeholder="e.g. Marina Turf Arena"
          />
        </label>
        <Button type="submit" loading={loading}>
          {id ? 'Save changes' : 'Create team'}
        </Button>
      </form>
    </div>
  );
}
