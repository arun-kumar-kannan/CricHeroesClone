import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const linksByRole = {
  player: [
    { to: '/dashboard', label: 'Overview', icon: '⌂' },
    { to: '/players/p1', label: 'My profile', icon: '☺' },
    { to: '/players/p1/stats', label: 'My stats', icon: '▤' },
    { to: '/notifications', label: 'Notifications', icon: '🔔' },
  ],
  teamManager: [
    { to: '/dashboard', label: 'Overview', icon: '⌂' },
    { to: '/teams/t1', label: 'My team', icon: '⛊' },
    { to: '/teams/t1/squad', label: 'Squad', icon: '☰' },
    { to: '/teams/t1/stats', label: 'Team stats', icon: '▤' },
  ],
  organizer: [
    { to: '/dashboard', label: 'Overview', icon: '⌂' },
    { to: '/tournaments', label: 'Tournaments', icon: '🏆' },
    { to: '/tournaments/new', label: 'Create tournament', icon: '+' },
  ],
  scorer: [
    { to: '/dashboard', label: 'Overview', icon: '⌂' },
    { to: '/matches/m1/score', label: 'Scorer console', icon: '●' },
  ],
  umpire: [
    { to: '/dashboard', label: 'Overview', icon: '⌂' },
    { to: '/matches/m1', label: 'Assigned matches', icon: '☰' },
  ],
  admin: [
    { to: '/dashboard', label: 'Overview', icon: '⌂' },
    { to: '/admin', label: 'Admin dashboard', icon: '⚙' },
    { to: '/admin/users', label: 'Users', icon: '☺' },
    { to: '/admin/tournaments', label: 'Tournaments', icon: '🏆' },
    { to: '/admin/reports', label: 'Reports', icon: '⚑' },
    { to: '/admin/analytics', label: 'Analytics', icon: '▤' },
  ],
};

export default function Sidebar() {
  const { user } = useAuth();
  const links = linksByRole[user.role] || linksByRole.player;

  return (
    <aside className="sidebar">
      <nav>
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="sidebar-icon">{l.icon}</span>
            {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-settings">
        <NavLink to="/settings" className="sidebar-link">
          <span className="sidebar-icon">⚙</span>
          Settings
        </NavLink>
      </div>
    </aside>
  );
}
