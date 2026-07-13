import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container not-found-page">
      <div className="not-found-ball">🏏</div>
      <h1>That's out of bounds</h1>
      <p>The page you're looking for doesn't exist, or the over is done.</p>
      <Link to="/" className="btn btn-primary">Back to the pavilion</Link>
    </div>
  );
}
