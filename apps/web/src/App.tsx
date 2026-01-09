import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { RegisterPage } from './pages/RegisterPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProfileEditPage } from './pages/ProfileEditPage';
import { EvidenceListPage } from './pages/EvidenceListPage';
import { EvidenceUploadPage } from './pages/EvidenceUploadPage';
import { EvidenceDetailPage } from './pages/EvidenceDetailPage';
import { ValidationQueuePage } from './pages/ValidationQueuePage';
import { ValidationDetailPage } from './pages/ValidationDetailPage';
import { CompetenceDashboardPage } from './pages/CompetenceDashboardPage';
import { NotificationsPage } from './pages/NotificationsPage';

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="loading">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Public route wrapper (redirects authenticated users)
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="loading">Loading...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <RegisterPage />
            </PublicRoute>
          }
        />
        <Route
          path="/login"
          element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/edit"
          element={
            <ProtectedRoute>
              <ProfileEditPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/evidence"
          element={
            <ProtectedRoute>
              <EvidenceListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/evidence/upload"
          element={
            <ProtectedRoute>
              <EvidenceUploadPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/evidence/:id"
          element={
            <ProtectedRoute>
              <EvidenceDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/validations"
          element={
            <ProtectedRoute>
              <ValidationQueuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/validations/:id"
          element={
            <ProtectedRoute>
              <ValidationDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/competences"
          element={
            <ProtectedRoute>
              <CompetenceDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/compliance" element={<ProtectedRoute><div>Compliance Matrix - TODO</div></ProtectedRoute>} />
        <Route path="/teams" element={<ProtectedRoute><div>Teams - TODO</div></ProtectedRoute>} />
        <Route path="/profiles" element={<ProtectedRoute><div>Function Profiles - TODO</div></ProtectedRoute>} />
        <Route path="*" element={<div className="error-page">404 - Page Not Found</div>} />
      </Routes>
    </div>
  );
}

export default App;
