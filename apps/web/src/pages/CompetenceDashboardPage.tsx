import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { competenceApi, CompetenceState, CompetenceStatus } from '../api/evidence';

export function CompetenceDashboardPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<CompetenceStatus | ''>('');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: competenceStates, isLoading, error, refetch } = useQuery<CompetenceState[]>({
    queryKey: ['my-competence-states', statusFilter],
    queryFn: () => competenceApi.getMyStates(statusFilter || undefined),
  });

  // Filter by search term
  const filteredStates = useMemo(() => {
    if (!competenceStates) return [];
    if (!searchTerm.trim()) return competenceStates;

    const term = searchTerm.toLowerCase();
    return competenceStates.filter(state =>
      state.definition?.name?.toLowerCase().includes(term) ||
      state.definition?.code?.toLowerCase().includes(term) ||
      state.definition?.sector?.toLowerCase().includes(term)
    );
  }, [competenceStates, searchTerm]);

  // Calculate stats
  const stats = useMemo(() => {
    if (!competenceStates) return { valid: 0, pending: 0, expired: 0, revoked: 0, expiringSoon: 0 };

    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    return competenceStates.reduce((acc, state) => {
      switch (state.status) {
        case 'VALID':
          acc.valid++;
          if (state.validUntil && new Date(state.validUntil) <= thirtyDaysFromNow) {
            acc.expiringSoon++;
          }
          break;
        case 'PENDING':
          acc.pending++;
          break;
        case 'EXPIRED':
          acc.expired++;
          break;
        case 'REVOKED':
          acc.revoked++;
          break;
      }
      return acc;
    }, { valid: 0, pending: 0, expired: 0, revoked: 0, expiringSoon: 0 });
  }, [competenceStates]);

  const getStatusBadgeClass = (status: CompetenceStatus) => {
    switch (status) {
      case 'VALID':
        return 'badge-success';
      case 'PENDING':
        return 'badge-warning';
      case 'EXPIRED':
      case 'REVOKED':
        return 'badge-error';
      default:
        return '';
    }
  };

  const getDaysUntilExpiry = (validUntil: string | null): number | null => {
    if (!validUntil) return null;
    const expiryDate = new Date(validUntil);
    const now = new Date();
    const diffTime = expiryDate.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const getExpiryClass = (days: number | null): string => {
    if (days === null) return '';
    if (days <= 0) return 'expiry-expired';
    if (days <= 7) return 'expiry-critical';
    if (days <= 30) return 'expiry-warning';
    return 'expiry-ok';
  };

  if (isLoading) {
    return <div className="loading">Loading competence states...</div>;
  }

  if (error) {
    return (
      <div className="error-page">
        <p>Error loading competences. Please try again.</p>
        <button onClick={() => refetch()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="competence-dashboard-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/dashboard')} className="nav-link">
            Dashboard
          </button>
          <button onClick={() => navigate('/evidence/upload')} className="nav-link">
            Add Evidence
          </button>
        </nav>
      </header>

      <main className="page-content">
        <div className="page-card">
          <div className="page-header">
            <h2>My Competences</h2>
          </div>

          {/* Stats Cards */}
          <div className="stats-grid">
            <div className="stat-card stat-valid">
              <div className="stat-value">{stats.valid}</div>
              <div className="stat-label">Valid</div>
            </div>
            <div className="stat-card stat-pending">
              <div className="stat-value">{stats.pending}</div>
              <div className="stat-label">Pending</div>
            </div>
            <div className="stat-card stat-expired">
              <div className="stat-value">{stats.expired}</div>
              <div className="stat-label">Expired</div>
            </div>
            {stats.expiringSoon > 0 && (
              <div className="stat-card stat-warning">
                <div className="stat-value">{stats.expiringSoon}</div>
                <div className="stat-label">Expiring Soon</div>
              </div>
            )}
          </div>

          {/* Filters */}
          <div className="filter-bar">
            <div className="filter-group">
              <label htmlFor="status-filter">Status:</label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as CompetenceStatus | '')}
              >
                <option value="">All</option>
                <option value="VALID">Valid</option>
                <option value="PENDING">Pending</option>
                <option value="EXPIRED">Expired</option>
                <option value="REVOKED">Revoked</option>
              </select>
            </div>

            <div className="filter-group search-group">
              <label htmlFor="search">Search:</label>
              <input
                id="search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, code, or sector..."
              />
            </div>

            {(statusFilter || searchTerm) && (
              <button
                className="btn btn-small btn-secondary"
                onClick={() => {
                  setStatusFilter('');
                  setSearchTerm('');
                }}
              >
                Clear
              </button>
            )}
          </div>

          {/* Competence List */}
          {filteredStates.length === 0 ? (
            <div className="empty-state-large">
              <h3>No Competences Found</h3>
              {competenceStates && competenceStates.length === 0 ? (
                <>
                  <p>You don't have any competence records yet.</p>
                  <button
                    onClick={() => navigate('/evidence/upload')}
                    className="btn btn-primary"
                  >
                    Add Your First Evidence
                  </button>
                </>
              ) : (
                <p>No competences match your current filters.</p>
              )}
            </div>
          ) : (
            <div className="competence-list">
              {filteredStates.map((state) => {
                const daysUntil = getDaysUntilExpiry(state.validUntil);
                const expiryClass = getExpiryClass(daysUntil);

                return (
                  <div key={state.id} className="competence-card">
                    <div className="competence-card-header">
                      <div className="competence-info">
                        <h4>{state.definition?.name || 'Unknown'}</h4>
                        <span className="competence-code">{state.definition?.code}</span>
                      </div>
                      <span className={`badge ${getStatusBadgeClass(state.status)}`}>
                        {state.status}
                      </span>
                    </div>

                    <div className="competence-card-body">
                      <div className="competence-detail">
                        <label>Sector</label>
                        <span>{state.definition?.sector || 'N/A'}</span>
                      </div>
                      <div className="competence-detail">
                        <label>Risk Level</label>
                        <span className={`risk-${state.definition?.riskLevel?.toLowerCase()}`}>
                          {state.definition?.riskLevel || 'N/A'}
                        </span>
                      </div>
                      {state.status === 'VALID' && state.validUntil && (
                        <div className="competence-detail">
                          <label>Expires</label>
                          <span className={expiryClass}>
                            {new Date(state.validUntil).toLocaleDateString()}
                            {daysUntil !== null && daysUntil > 0 && (
                              <span className="days-remaining"> ({daysUntil} days)</span>
                            )}
                            {daysUntil !== null && daysUntil <= 0 && (
                              <span className="days-remaining expired"> (Expired)</span>
                            )}
                          </span>
                        </div>
                      )}
                      <div className="competence-detail">
                        <label>Last Updated</label>
                        <span>{new Date(state.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {state.lastEvidenceId && (
                      <div className="competence-card-actions">
                        <button
                          onClick={() => navigate(`/evidence/${state.lastEvidenceId}`)}
                          className="btn btn-small"
                        >
                          View Evidence
                        </button>
                        {(state.status === 'EXPIRED' || (daysUntil !== null && daysUntil <= 30)) && (
                          <button
                            onClick={() => navigate('/evidence/upload')}
                            className="btn btn-small btn-primary"
                          >
                            Renew
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default CompetenceDashboardPage;
