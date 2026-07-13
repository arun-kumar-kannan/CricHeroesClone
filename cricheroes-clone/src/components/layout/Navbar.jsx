import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../common/Avatar';
import SearchBar from '../common/SearchBar';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);
  const unread = 0;

  // Close mobile nav on route change
  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Prevent body scroll when mobile nav is open
  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileNavOpen]);

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">CH</span>
            <span className="brand-name">CricHeroes<em>Clone</em></span>
          </Link>

          <div className="navbar-search">
            <SearchBar compact />
          </div>

          <nav className="navbar-links">
            <Link to="/tournaments">Tournaments</Link>
            <Link to="/search">Search</Link>
            {isAuthenticated ? (
              <>
                <Link to="/notifications" className="bell-link">
                  🔔{unread > 0 && <span className="bell-badge">{unread}</span>}
                </Link>
                <div className="navbar-user" ref={dropdownRef} onClick={() => setMenuOpen((v) => !v)}>
                  <Avatar name={user.name} size={34} />
                  {menuOpen && (
                    <div className="navbar-dropdown">
                      <Link to="/dashboard">Dashboard</Link>
                      <Link to="/settings">Settings</Link>
                      {user.role === 'admin' && <Link to="/admin">Admin panel</Link>}
                      <button onClick={async () => { await logout(); navigate('/'); }}>Log out</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
              </>
            )}
          </nav>

          {/* Mobile hamburger */}
          <button
            className="navbar-hamburger"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Open navigation menu"
            aria-expanded={mobileNavOpen}
          >
            <span className={`hamburger-line ${mobileNavOpen ? 'open' : ''}`} />
            <span className={`hamburger-line ${mobileNavOpen ? 'open' : ''}`} />
            <span className={`hamburger-line ${mobileNavOpen ? 'open' : ''}`} />
          </button>
        </div>
      </header>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <div className="mobile-nav-backdrop" onClick={() => setMobileNavOpen(false)} />
      )}
      <div className={`mobile-nav-drawer ${mobileNavOpen ? 'open' : ''}`}>
        <div className="mobile-nav-header">
          <Link to="/" className="brand" onClick={() => setMobileNavOpen(false)}>
            <span className="brand-mark">CH</span>
            <span className="brand-name">CricHeroes<em>Clone</em></span>
          </Link>
          <button className="mobile-nav-close" onClick={() => setMobileNavOpen(false)} aria-label="Close menu">✕</button>
        </div>

        <div className="mobile-nav-search">
          <SearchBar compact />
        </div>

        <nav className="mobile-nav-links">
          <Link to="/tournaments" className="mobile-nav-link">🏆 Tournaments</Link>
          <Link to="/search" className="mobile-nav-link">🔍 Search</Link>
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="mobile-nav-link">⌂ Dashboard</Link>
              <Link to="/notifications" className="mobile-nav-link">
                🔔 Notifications {unread > 0 && <span className="bell-badge" style={{ position: 'static', marginLeft: 6 }}>{unread}</span>}
              </Link>
              <Link to="/settings" className="mobile-nav-link">⚙ Settings</Link>
              {user.role === 'admin' && <Link to="/admin" className="mobile-nav-link">🛡 Admin panel</Link>}
              <div className="mobile-nav-divider" />
              <div className="mobile-nav-user">
                <Avatar name={user.name} size={36} />
                <span>{user.name}</span>
              </div>
              <button className="mobile-nav-logout" onClick={async () => { await logout(); navigate('/'); setMobileNavOpen(false); }}>Log out</button>
            </>
          ) : (
            <>
              <div className="mobile-nav-divider" />
              <Link to="/login" className="btn btn-outline btn-block" style={{ marginBottom: 10 }}>Log in</Link>
              <Link to="/register" className="btn btn-primary btn-block">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </>
  );
}
