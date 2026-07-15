import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button';
import { registerUser } from '../../services/authService';

const ROLES = [
  { value: 'player', label: 'Player' },
  { value: 'teamManager', label: 'Team manager' },
  { value: 'organizer', label: 'Organizer' },
  { value: 'scorer', label: 'Scorer' },
  { value: 'umpire', label: 'Umpire' },
];

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'player' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || form.password.length < 8) {
      setError('Fill in your name, email, and a password of at least 8 characters.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await registerUser(form);
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide" style={{ textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary)', color: '#fff', width: '48px', height: '48px', borderRadius: '12px', fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '24px' }}>CH</div>
        <h1 style={{ marginBottom: '8px' }}>Create your account</h1>
        <p className="auth-sub" style={{ color: 'var(--text-sec)', marginBottom: '32px' }}>Pick the role that matches how you'll use the platform.</p>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={submit} className="auth-form">
          <div className="role-picker">
            {ROLES.map((r) => (
              <button
                type="button"
                key={r.value}
                className={`role-pill ${form.role === r.value ? 'active' : ''}`}
                onClick={() => setForm({ ...form, role: r.value })}
              >
                {r.label}
              </button>
            ))}
          </div>

          <label>
            Full name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" />
          </label>
          <div className="form-row-2">
            <label>
              Email
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
            </label>
            <label>
              Phone (optional)
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit number" />
            </label>
          </div>
          <label>
            Password
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" />
          </label>
          <Button type="submit" loading={loading} className="btn-block">Create account</Button>
        </form>

        <p className="auth-footer">Already have an account? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}
