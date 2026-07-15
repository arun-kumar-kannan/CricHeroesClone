import { Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';

import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyEmail from './pages/auth/VerifyEmail';

import Dashboard from './pages/dashboard/Dashboard';

import PlayerProfile from './pages/players/PlayerProfile';
import EditPlayerProfile from './pages/players/EditPlayerProfile';
import PlayerStats from './pages/players/PlayerStats';

import TeamProfile from './pages/teams/TeamProfile';
import TeamForm from './pages/teams/TeamForm';
import SquadManagement from './pages/teams/SquadManagement';
import TeamStats from './pages/teams/TeamStats';

import TournamentListing from './pages/tournaments/TournamentListing';
import TournamentDetails from './pages/tournaments/TournamentDetails';
import TournamentForm from './pages/tournaments/TournamentForm';
import TeamRegistration from './pages/tournaments/TeamRegistration';

import MatchDetails from './pages/matches/MatchDetails';
import LiveMatch from './pages/matches/LiveMatch';
import ScorerConsole from './pages/matches/ScorerConsole';
import Scorecard from './pages/matches/Scorecard';

import SearchResults from './pages/misc/SearchResults';
import Notifications from './pages/misc/Notifications';
import Settings from './pages/misc/Settings';
import NotFound from './pages/misc/NotFound';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminTournaments from './pages/admin/AdminTournaments';
import AdminReports from './pages/admin/AdminReports';
import AdminAnalytics from './pages/admin/AdminAnalytics';

import './App.css';

function Shell() {
  const location = useLocation();
  const path = location.pathname;
  const isBare = path.startsWith('/matches/') && path.endsWith('/score');
  const isAuth = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'].some(p => path.startsWith(p));
  const isLanding = path === '/';

  const showNavbar = !isBare && !isAuth && !isLanding;

  return (
    <div className="app-shell">
      {showNavbar && <Navbar />}
      <div className="app-body">
        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/verify-email/:token" element={<VerifyEmail />} />

          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

          <Route path="/players/:id" element={<PlayerProfile />} />
          <Route path="/players/:id/edit" element={<ProtectedRoute><EditPlayerProfile /></ProtectedRoute>} />
          <Route path="/players/:id/stats" element={<PlayerStats />} />

          <Route path="/teams/new" element={<ProtectedRoute><TeamForm /></ProtectedRoute>} />
          <Route path="/teams/:id" element={<TeamProfile />} />
          <Route path="/teams/:id/edit" element={<ProtectedRoute><TeamForm /></ProtectedRoute>} />
          <Route path="/teams/:id/squad" element={<ProtectedRoute><SquadManagement /></ProtectedRoute>} />
          <Route path="/teams/:id/stats" element={<TeamStats />} />

          <Route path="/tournaments" element={<TournamentListing />} />
          <Route path="/tournaments/new" element={<ProtectedRoute><TournamentForm /></ProtectedRoute>} />
          <Route path="/tournaments/:id" element={<TournamentDetails />} />
          <Route path="/tournaments/:id/edit" element={<ProtectedRoute><TournamentForm /></ProtectedRoute>} />
          <Route path="/tournaments/:id/register" element={<ProtectedRoute><TeamRegistration /></ProtectedRoute>} />

          <Route path="/matches/:id" element={<MatchDetails />} />
          <Route path="/matches/:id/live" element={<LiveMatch />} />
          <Route
            path="/matches/:id/score"
            element={
              <RoleRoute roles={['scorer', 'admin']}>
                <ScorerConsole />
              </RoleRoute>
            }
          />
          <Route path="/matches/:id/scorecard" element={<Scorecard />} />

          <Route path="/search" element={<SearchResults />} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

          <Route
            path="/admin"
            element={<RoleRoute roles={['admin']}><AdminDashboard /></RoleRoute>}
          />
          <Route
            path="/admin/users"
            element={<RoleRoute roles={['admin']}><AdminUsers /></RoleRoute>}
          />
          <Route
            path="/admin/tournaments"
            element={<RoleRoute roles={['admin']}><AdminTournaments /></RoleRoute>}
          />
          <Route
            path="/admin/reports"
            element={<RoleRoute roles={['admin']}><AdminReports /></RoleRoute>}
          />
          <Route
            path="/admin/analytics"
            element={<RoleRoute roles={['admin']}><AdminAnalytics /></RoleRoute>}
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
