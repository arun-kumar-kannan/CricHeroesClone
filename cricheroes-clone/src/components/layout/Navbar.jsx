import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../common/Avatar';
import SearchBar from '../common/SearchBar';
import { FaTrophy, FaBell, FaCog, FaSignOutAlt, FaBars, FaTimes } from 'react-icons/fa';
import { MdDashboard, MdOutlineAdminPanelSettings } from 'react-icons/md';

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
          <Link to="/dashboard" className="brand">
            <span className="brand-mark" style={{ borderRadius: '8px' }}>CH</span>
            <span className="brand-name" style={{ fontSize: '1.25rem' }}>CricHeroes<em>Clone</em></span>
          </Link>

          <div className="navbar-search">
            <SearchBar compact />
          </div>

          <nav className="navbar-links">
            <Link to="/tournaments" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FaTrophy size={14} /> Tournaments
            </Link>
            {isAuthenticated && (
              <>
                <Link to="/notifications" className="bell-link" style={{ display: 'flex', alignItems: 'center', padding: '8px' }}>
                  <FaBell size={18} />
                  {unread > 0 && <span className="bell-badge">{unread}</span>}
                </Link>
                <div className="navbar-user" ref={dropdownRef} onClick={() => setMenuOpen((v) => !v)}>
                  <Avatar name={user.name} size={36} />
                  {menuOpen && (
                    <div className="navbar-dropdown">
                      <Link to="/dashboard"><MdDashboard size={16} style={{marginRight: 8, verticalAlign: 'text-bottom'}} />Dashboard</Link>
                      <Link to="/settings"><FaCog size={16} style={{marginRight: 8, verticalAlign: 'text-bottom'}} />Settings</Link>
                      {user.role === 'admin' && <Link to="/admin"><MdOutlineAdminPanelSettings size={18} style={{marginRight: 8, verticalAlign: 'text-bottom'}} />Admin panel</Link>}
                      <button onClick={async () => { await logout(); navigate('/'); }}><FaSignOutAlt size={16} style={{marginRight: 8, verticalAlign: 'text-bottom'}} />Log out</button>
                    </div>
                  )}
                </div>
              </>
            )}
          </nav>

          {/* Mobile hamburger */}
          <button
            className="navbar-hamburger"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Open navigation menu"
            aria-expanded={mobileNavOpen}
            style={{ border: 'none', background: 'none', fontSize: '1.5rem', color: 'var(--text-sec)', cursor: 'pointer' }}
          >
            {mobileNavOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </header>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <div className="mobile-nav-backdrop" onClick={() => setMobileNavOpen(false)} />
      )}
      <div className={`mobile-nav-drawer ${mobileNavOpen ? 'open' : ''}`}>
        <div className="mobile-nav-header">
          <Link to="/dashboard" className="brand" onClick={() => setMobileNavOpen(false)}>
            <span className="brand-mark" style={{ borderRadius: '8px' }}>CH</span>
            <span className="brand-name">CricHeroes<em>Clone</em></span>
          </Link>
          <button className="mobile-nav-close" onClick={() => setMobileNavOpen(false)} aria-label="Close menu" style={{ border: 'none', background: 'none', fontSize: '1.5rem', color: 'var(--text-sec)' }}><FaTimes /></button>
        </div>

        <div className="mobile-nav-search">
          <SearchBar compact />
        </div>

        <nav className="mobile-nav-links">
          <Link to="/tournaments" className="mobile-nav-link" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><FaTrophy size={16}/> Tournaments</Link>
          {isAuthenticated && (
            <>
              <Link to="/dashboard" className="mobile-nav-link" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><MdDashboard size={18}/> Dashboard</Link>
              <Link to="/notifications" className="mobile-nav-link" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FaBell size={16}/> Notifications {unread > 0 && <span className="bell-badge" style={{ position: 'static', marginLeft: 6 }}>{unread}</span>}
              </Link>
              <Link to="/settings" className="mobile-nav-link" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><FaCog size={16}/> Settings</Link>
              {user.role === 'admin' && <Link to="/admin" className="mobile-nav-link" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><MdOutlineAdminPanelSettings size={20}/> Admin panel</Link>}
              <div className="mobile-nav-divider" />
              <div className="mobile-nav-user">
                <Avatar name={user.name} size={40} />
                <span style={{ fontWeight: 600 }}>{user.name}</span>
              </div>
              <button className="mobile-nav-logout btn btn-outline btn-block" onClick={async () => { await logout(); navigate('/'); setMobileNavOpen(false); }} style={{ marginTop: '16px' }}>Log out</button>
            </>
          )}
        </nav>
      </div>
    </>
  );
}
