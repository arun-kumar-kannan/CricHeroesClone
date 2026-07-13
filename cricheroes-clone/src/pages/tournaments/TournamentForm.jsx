import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button';
import { fetchTournamentById, createTournament, updateTournament } from '../../services/dataService';

const FORMATS = ['Knockout', 'League', 'GroupKnockout'];
const MIN_TEAMS = { Knockout: 4, League: 3, GroupKnockout: 8 };
const SPORTS = ['Tennis', 'Leather'];

const EMPTY_FORM = {
  name: '',
  format: 'Knockout',
  sportVariant: 'Tennis',
  oversPerInnings: 16,
  startDate: '',
  endDate: '',
  venues: '',
  maxSquadSize: 18,
  minSquadSize: 11,
};

export default function TournamentForm() {
  const { id } = useParams();
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(Boolean(id));
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Load existing tournament when editing
  useEffect(() => {
    if (!id) return;
    fetchTournamentById(id)
      .then((t) => {
        setForm({
          name: t.name || '',
          format: t.format || 'Knockout',
          sportVariant: t.sportVariant || 'Tennis',
          oversPerInnings: t.oversPerInnings || 16,
          startDate: t.startDate ? t.startDate.slice(0, 10) : '',
          endDate: t.endDate ? t.endDate.slice(0, 10) : '',
          venues: (t.venues || []).join(', '),
          maxSquadSize: t.maxSquadSize || 18,
          minSquadSize: t.minSquadSize || 11,
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setFetching(false));
  }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Tournament name is required.'); return; }
    if (form.startDate && form.endDate && form.startDate >= form.endDate) {
      setError('Start date must be before the end date.');
      return;
    }
    setError('');
    setLoading(true);

    const payload = {
      ...form,
      venues: form.venues.split(',').map((v) => v.trim()).filter(Boolean),
      oversPerInnings: Number(form.oversPerInnings),
      maxSquadSize: Number(form.maxSquadSize),
      minSquadSize: Number(form.minSquadSize),
    };

    try {
      if (id) {
        const updated = await updateTournament(id, payload);
        navigate(`/tournaments/${updated._id}`);
      } else {
        const created = await createTournament(payload);
        navigate(`/tournaments/${created._id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  if (fetching) return <div className="page-loading">Loading tournament…</div>;

  return (
    <div className="container narrow">
      <h1>{id ? 'Edit tournament' : 'Create a tournament'}</h1>
      {error && <div className="form-error">{error}</div>}
      <form onSubmit={submit} className="auth-form">
        <label>
          Tournament name
          <input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="e.g. Marina Summer Slam"
            required
          />
        </label>

        <div className="form-row-2">
          <label>
            Format
            <select value={form.format} onChange={(e) => set('format', e.target.value)}>
              {FORMATS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <label>
            Ball type
            <select value={form.sportVariant} onChange={(e) => set('sportVariant', e.target.value)}>
              {SPORTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>

        <p className="field-hint">Minimum {MIN_TEAMS[form.format]} teams required for this format.</p>

        <div className="form-row-2">
          <label>
            Start date
            <input type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
          </label>
          <label>
            End date
            <input type="date" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} />
          </label>
        </div>

        <label>
          Overs per innings
          <input type="number" min={1} max={50} value={form.oversPerInnings} onChange={(e) => set('oversPerInnings', e.target.value)} />
        </label>

        <label>
          Venues (comma-separated)
          <input
            value={form.venues}
            onChange={(e) => set('venues', e.target.value)}
            placeholder="e.g. Marina Turf Arena, Chepauk Box Ground"
          />
        </label>

        <div className="form-row-2">
          <label>
            Min squad size
            <input type="number" min={7} max={25} value={form.minSquadSize} onChange={(e) => set('minSquadSize', e.target.value)} />
          </label>
          <label>
            Max squad size
            <input type="number" min={11} max={30} value={form.maxSquadSize} onChange={(e) => set('maxSquadSize', e.target.value)} />
          </label>
        </div>

        <Button type="submit" loading={loading}>
          {id ? 'Save changes' : 'Create tournament'}
        </Button>
      </form>
    </div>
  );
}
