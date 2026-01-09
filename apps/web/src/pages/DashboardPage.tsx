import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth';

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if API call fails, clear local state
    }
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/profile')} className="nav-link">
            My Profile
          </button>
          <span className="user-greeting">Welcome, {user?.displayName || user?.email}</span>
          <button onClick={handleLogout} className="btn btn-secondary">
            Logout
          </button>
        </nav>
      </header>

      <main className="dashboard-content">
        <div className="welcome-card">
          <h2>Welcome to your competence portfolio</h2>
          <p>
            This is your professional dashboard where you can manage your competences,
            view your validation status, and share your profile with organizations.
          </p>
          <div className="user-info">
            <p><strong>Email:</strong> {user?.email}</p>
            <p><strong>Account type:</strong> {user?.type}</p>
          </div>
        </div>

        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="action-grid">
            <div className="action-card">
              <h4>Upload Evidence</h4>
              <p>Submit certificates and documents to validate your competences</p>
              <button className="btn btn-primary" disabled>Coming soon</button>
            </div>
            <div className="action-card">
              <h4>View Competences</h4>
              <p>Check your current competence status and expiry dates</p>
              <button className="btn btn-primary" disabled>Coming soon</button>
            </div>
            <div className="action-card">
              <h4>Share Profile</h4>
              <p>Generate a shareable link or QR code for your portfolio</p>
              <button className="btn btn-primary" disabled>Coming soon</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
