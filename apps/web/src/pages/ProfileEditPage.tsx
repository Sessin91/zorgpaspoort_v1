import { useState, FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { identityApi, Identity, UpdateIdentityDto } from '../api/identity';
import { AxiosError } from 'axios';

export function ProfileEditPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery<Identity>({
    queryKey: ['profile'],
    queryFn: identityApi.getMe,
  });

  const [displayName, setDisplayName] = useState('');
  const [contextFields, setContextFields] = useState<Record<string, string>>({});
  const [isInitialized, setIsInitialized] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Initialize form values when profile loads
  if (profile && !isInitialized) {
    setDisplayName(profile.displayName || '');
    // Convert context_json to string values for form
    const fields: Record<string, string> = {};
    if (profile.contextJson) {
      Object.entries(profile.contextJson).forEach(([key, value]) => {
        fields[key] = typeof value === 'string' ? value : JSON.stringify(value);
      });
    }
    setContextFields(fields);
    setIsInitialized(true);
  }

  const updateMutation = useMutation({
    mutationFn: (data: UpdateIdentityDto) => identityApi.updateMe(data),
    onSuccess: () => {
      setSuccessMessage('Profile updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setTimeout(() => {
        navigate('/profile');
      }, 1500);
    },
    onError: (error: AxiosError<{ message: string }>) => {
      setErrorMessage(error.response?.data?.message || 'Failed to update profile');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');

    const contextJson: Record<string, unknown> = {};
    Object.entries(contextFields).forEach(([key, value]) => {
      if (value.trim()) {
        // Try to parse JSON values
        try {
          contextJson[key] = JSON.parse(value);
        } catch {
          contextJson[key] = value;
        }
      }
    });

    updateMutation.mutate({
      displayName: displayName.trim() || undefined,
      contextJson: Object.keys(contextJson).length > 0 ? contextJson : undefined,
    });
  };

  const handleAddField = () => {
    const fieldName = prompt('Enter field name (e.g., big_nummer, specialisme):');
    if (fieldName && fieldName.trim()) {
      setContextFields(prev => ({ ...prev, [fieldName.trim()]: '' }));
    }
  };

  const handleRemoveField = (key: string) => {
    setContextFields(prev => {
      const newFields = { ...prev };
      delete newFields[key];
      return newFields;
    });
  };

  if (isLoading) {
    return <div className="loading">Loading profile...</div>;
  }

  return (
    <div className="profile-edit-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/profile')} className="nav-link">
            Back to Profile
          </button>
        </nav>
      </header>

      <main className="profile-content">
        <div className="profile-card">
          <h2>Edit Profile</h2>

          {successMessage && (
            <div className="alert alert-success">{successMessage}</div>
          )}

          {errorMessage && (
            <div className="alert alert-error">{errorMessage}</div>
          )}

          <form onSubmit={handleSubmit} className="edit-form">
            <div className="form-section">
              <h3>Basic Information</h3>

              <div className="form-group">
                <label htmlFor="displayName">Display Name</label>
                <input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your display name"
                  disabled={updateMutation.isPending}
                />
              </div>

              <div className="form-group">
                <label>Email (cannot be changed)</label>
                <input
                  type="email"
                  value={profile?.email || ''}
                  disabled
                  className="input-disabled"
                />
              </div>
            </div>

            <div className="form-section">
              <div className="section-header">
                <h3>Sector Information</h3>
                <button
                  type="button"
                  onClick={handleAddField}
                  className="btn btn-small"
                  disabled={updateMutation.isPending}
                >
                  + Add Field
                </button>
              </div>

              {Object.entries(contextFields).map(([key, value]) => (
                <div key={key} className="form-group context-field">
                  <label htmlFor={`context-${key}`}>{formatKey(key)}</label>
                  <div className="input-with-action">
                    <input
                      id={`context-${key}`}
                      type="text"
                      value={value}
                      onChange={(e) => setContextFields(prev => ({ ...prev, [key]: e.target.value }))}
                      placeholder={`Enter ${formatKey(key)}`}
                      disabled={updateMutation.isPending}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveField(key)}
                      className="btn btn-danger btn-small"
                      disabled={updateMutation.isPending}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              {Object.keys(contextFields).length === 0 && (
                <p className="empty-state">No sector fields configured. Click "Add Field" to add sector-specific information.</p>
              )}
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="btn btn-secondary"
                disabled={updateMutation.isPending}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

function formatKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
    .trim();
}

export default ProfileEditPage;
