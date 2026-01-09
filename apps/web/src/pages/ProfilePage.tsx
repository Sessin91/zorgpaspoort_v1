import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { identityApi, Identity } from '../api/identity';
import { authApi } from '../api/auth';

export function ProfilePage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const { data: profile, isLoading, error } = useQuery<Identity>({
    queryKey: ['profile'],
    queryFn: identityApi.getMe,
  });

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if API call fails, clear local state
    }
    logout();
    navigate('/login');
  };

  if (isLoading) {
    return <div className="loading">Loading profile...</div>;
  }

  if (error) {
    return (
      <div className="error-page">
        <p>Error loading profile. Please try again.</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/dashboard')} className="nav-link">
            Dashboard
          </button>
          <button onClick={handleLogout} className="btn btn-secondary">
            Logout
          </button>
        </nav>
      </header>

      <main className="profile-content">
        <div className="profile-card">
          <h2>My Profile</h2>

          <div className="profile-section">
            <h3>Basic Information</h3>
            <div className="profile-field">
              <label>Display Name</label>
              <p>{profile?.displayName}</p>
            </div>
            <div className="profile-field">
              <label>Email</label>
              <p>{profile?.email}</p>
            </div>
            <div className="profile-field">
              <label>Account Type</label>
              <span className={`badge badge-${profile?.type?.toLowerCase()}`}>
                {profile?.type}
              </span>
            </div>
          </div>

          {profile?.contextJson && Object.keys(profile.contextJson).length > 0 && (
            <div className="profile-section">
              <h3>Sector Information</h3>
              {Object.entries(profile.contextJson).map(([key, value]) => (
                <div key={key} className="profile-field">
                  <label>{formatContextKey(key)}</label>
                  <p>{formatContextValue(value)}</p>
                </div>
              ))}
            </div>
          )}

          <div className="profile-section">
            <h3>Account Details</h3>
            <div className="profile-field">
              <label>User ID</label>
              <p className="monospace">{profile?.id}</p>
            </div>
            <div className="profile-field">
              <label>Member Since</label>
              <p>{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'N/A'}</p>
            </div>
            <div className="profile-field">
              <label>Last Updated</label>
              <p>{profile?.updatedAt ? new Date(profile.updatedAt).toLocaleDateString() : 'N/A'}</p>
            </div>
          </div>

          <div className="profile-actions">
            <button className="btn btn-primary" onClick={() => navigate('/profile/edit')}>
              Edit Profile
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

function formatContextKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
    .trim();
}

function formatContextValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  if (typeof value === 'object' && value !== null) {
    return JSON.stringify(value);
  }
  return String(value);
}

export default ProfilePage;
