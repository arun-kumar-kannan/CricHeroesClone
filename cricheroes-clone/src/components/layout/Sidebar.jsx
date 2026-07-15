import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FaHome, FaUser, FaChartLine, FaBell, FaUsers, FaList, FaTrophy, FaPlus, FaLaptopCode, FaCog, FaFlag } from 'react-icons/fa';

const linksByRole = {
  player: [
    { to: '/dashboard', label: 'Overview', icon: <FaHome /> },
    { to: '/players/p1', label: 'My profile', icon: <FaUser /> },
    { to: '/players/p1/stats', label: 'My stats', icon: <FaChartLine /> },
    { to: '/notifications', label: 'Notifications', icon: <FaBell /> },
  ],
  teamManager: [
    { to: '/dashboard', label: 'Overview', icon: <FaHome /> },
    { to: '/teams/t1', label: 'My team', icon: <FaUsers /> },
    { to: '/teams/t1/squad', label: 'Squad', icon: <FaList /> },
    { to: '/teams/t1/stats', label: 'Team stats', icon: <FaChartLine /> },
  ],
  organizer: [
    { to: '/dashboard', label: 'Overview', icon: <FaHome /> },
    { to: '/tournaments', label: 'Tournaments', icon: <FaTrophy /> },
    { to: '/tournaments/new', label: 'Create tournament', icon: <FaPlus /> },
  ],
  scorer: [
    { to: '/dashboard', label: 'Overview', icon: <FaHome /> },
    { to: '/matches/m1/score', label: 'Scorer console', icon: <FaLaptopCode /> },
  ],
  umpire: [
    { to: '/dashboard', label: 'Overview', icon: <FaHome /> },
    { to: '/matches/m1', label: 'Assigned matches', icon: <FaList /> },
  ],
  admin: [
    { to: '/dashboard', label: 'Overview', icon: <FaHome /> },
    { to: '/admin', label: 'Admin dashboard', icon: <FaCog /> },
    { to: '/admin/users', label: 'Users', icon: <FaUser /> },
    { to: '/admin/tournaments', label: 'Tournaments', icon: <FaTrophy /> },
    { to: '/admin/reports', label: 'Reports', icon: <FaFlag /> },
    { to: '/admin/analytics', label: 'Analytics', icon: <FaChartLine /> },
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
          <span className="sidebar-icon"><FaCog /></span>
          Settings
        </NavLink>
      </div>
    </aside>
  );
}
