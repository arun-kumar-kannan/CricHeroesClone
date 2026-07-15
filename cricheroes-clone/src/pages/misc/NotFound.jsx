import { Link } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';

export default function NotFound() {
  return (
    <div className="container narrow" style={{ textAlign: 'center', paddingTop: 80 }}>
      <div className="not-found-ball" style={{ fontSize: '4rem', color: 'var(--text-sec)', marginBottom: '24px' }}><FaSearch /></div>
      <h1>Delivery not found</h1>
      <p style={{ fontSize: '1.1rem', marginBottom: 30 }}>That page might have been caught at the boundary, or the URL is incorrect.</p>
      <Link to="/" className="btn btn-primary btn-lg">Return to pavilion (Home)</Link>
    </div>
  );
}
