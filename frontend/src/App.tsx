import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { EventsPage } from './pages/EventsPage';
import { DashboardPage } from './pages/DashboardPage';
import { TreasuresPage } from './pages/TreasuresPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AdminEventsPage } from './pages/AdminEventsPage';
import { AdminTeamsPage } from './pages/AdminTeamsPage';
import { ProfilePage } from './pages/ProfilePage';
import { isLoggedIn } from './api';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/events" replace />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="events" element={<EventsPage />} />
          <Route path="leaderboard/:eventId" element={<LeaderboardPage />} />
          <Route path="dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="treasures" element={<ProtectedRoute><TreasuresPage /></ProtectedRoute>} />
          <Route path="profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="admin/events" element={<ProtectedRoute><AdminEventsPage /></ProtectedRoute>} />
          <Route path="admin/teams" element={<ProtectedRoute><AdminTeamsPage /></ProtectedRoute>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
