import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters, with a letter and a number.');
      return;
    }
    navigate('/login');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Set a new password</h1>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={submit} className="auth-form">
          <label>
            New password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
          </label>
          <Button type="submit" className="btn-block">Reset password</Button>
        </form>
        <p className="auth-footer"><Link to="/login">Back to login</Link></p>
      </div>
    </div>
  );
}
