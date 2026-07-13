import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import { loginUser } from '../../services/authService';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Enter both your email and password.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const { accessToken, user } = await loginUser(form);
      login({ accessToken, user });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Welcome back</h1>
        <p className="auth-sub">Log in to score, follow, and manage your matches.</p>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={submit} className="auth-form">
          <label>
            Email
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
          </label>
          <label>
            Password
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
          </label>
          <div className="auth-form-row">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
          <Button type="submit" loading={loading} className="btn-block">Log in</Button>
        </form>

        <p className="auth-footer">New to CricHeroes Clone? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}
