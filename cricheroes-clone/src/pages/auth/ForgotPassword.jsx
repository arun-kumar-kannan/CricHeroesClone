import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (email) setSent(true);
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Reset your password</h1>
        {sent ? (
          <p className="auth-sub">If an account exists for <strong>{email}</strong>, a reset link is on its way. The link expires in 1 hour.</p>
        ) : (
          <>
            <p className="auth-sub">Enter the email on your account and we'll send a reset link.</p>
            <form onSubmit={submit} className="auth-form">
              <label>
                Email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </label>
              <Button type="submit" className="btn-block">Send reset link</Button>
            </form>
          </>
        )}
        <p className="auth-footer"><Link to="/login">Back to login</Link></p>
      </div>
    </div>
  );
}
