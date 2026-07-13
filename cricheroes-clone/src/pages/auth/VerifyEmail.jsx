import { Link, useParams } from 'react-router-dom';

export default function VerifyEmail() {
  const { token } = useParams();
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Email verified</h1>
        <p className="auth-sub">Your email is confirmed. You can log in now.</p>
        <Link to="/login" className="btn btn-primary btn-block">Go to login</Link>
      </div>
    </div>
  );
}
