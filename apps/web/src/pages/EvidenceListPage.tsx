import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { evidenceApi, EvidenceRecord, EvidenceStatus, EvidenceType } from '../api/evidence';

export function EvidenceListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<EvidenceStatus | ''>('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const { data: evidence, isLoading, error, refetch } = useQuery<EvidenceRecord[]>({
    queryKey: ['evidence', statusFilter],
    queryFn: () => evidenceApi.list(statusFilter ? { status: statusFilter } : undefined),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => evidenceApi.revoke(id),
    onSuccess: () => {
      setSuccessMessage('Evidence revoked successfully');
      setErrorMessage('');
      queryClient.invalidateQueries({ queryKey: ['evidence'] });
    },
    onError: (err: Error & { response?: { data?: { message?: string } } }) => {
      setErrorMessage(err.response?.data?.message || 'Failed to revoke evidence');
      setSuccessMessage('');
    },
  });

  const handleRevoke = (id: string) => {
    if (window.confirm('Are you sure you want to revoke this evidence? This action cannot be undone.')) {
      revokeMutation.mutate(id);
    }
  };

  const getStatusBadgeClass = (status: EvidenceStatus) => {
    switch (status) {
      case EvidenceStatus.APPROVED:
        return 'badge-success';
      case EvidenceStatus.PENDING_AI:
      case EvidenceStatus.PENDING_PEER:
        return 'badge-warning';
      case EvidenceStatus.REJECTED:
      case EvidenceStatus.REVOKED:
        return 'badge-error';
      default:
        return '';
    }
  };

  const getTypeLabel = (type: EvidenceType) => {
    switch (type) {
      case EvidenceType.DOCUMENT_BLOB:
        return 'Document';
      case EvidenceType.PEER_VERIFICATION:
        return 'Peer Verification';
      case EvidenceType.AI_VERDICT:
        return 'AI Verdict';
      case EvidenceType.REVOCATION:
        return 'Revocation';
      case EvidenceType.GEO_CHECKIN:
        return 'Geo Check-in';
      case EvidenceType.SYSTEM_SIGNAL:
        return 'System Signal';
      default:
        return type;
    }
  };

  if (isLoading) {
    return <div className="loading">Loading evidence...</div>;
  }

  if (error) {
    return (
      <div className="error-page">
        <p>Error loading evidence. Please try again.</p>
        <button onClick={() => refetch()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="evidence-list-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/dashboard')} className="nav-link">
            Dashboard
          </button>
          <button onClick={() => navigate('/evidence/upload')} className="nav-link">
            Upload Evidence
          </button>
        </nav>
      </header>

      <main className="page-content">
        <div className="page-card">
          <div className="page-header">
            <h2>My Evidence</h2>
            <button
              onClick={() => navigate('/evidence/upload')}
              className="btn btn-primary"
            >
              + Upload New Evidence
            </button>
          </div>

          {successMessage && (
            <div className="alert alert-success">{successMessage}</div>
          )}

          {errorMessage && (
            <div className="alert alert-error">{errorMessage}</div>
          )}

          <div className="filter-bar">
            <label htmlFor="status-filter">Filter by status:</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as EvidenceStatus | '')}
            >
              <option value="">All</option>
              <option value={EvidenceStatus.PENDING_AI}>Pending AI</option>
              <option value={EvidenceStatus.PENDING_PEER}>Pending Peer Review</option>
              <option value={EvidenceStatus.APPROVED}>Approved</option>
              <option value={EvidenceStatus.REJECTED}>Rejected</option>
              <option value={EvidenceStatus.REVOKED}>Revoked</option>
            </select>
          </div>

          {evidence && evidence.length === 0 ? (
            <div className="empty-state-large">
              <h3>No Evidence Found</h3>
              <p>You haven't submitted any evidence yet.</p>
              <button
                onClick={() => navigate('/evidence/upload')}
                className="btn btn-primary"
              >
                Upload Your First Evidence
              </button>
            </div>
          ) : (
            <div className="evidence-table-container">
              <table className="evidence-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Competence</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Hash</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {evidence?.map((item) => (
                    <tr key={item.id}>
                      <td>{new Date(item.recordedAt).toLocaleDateString()}</td>
                      <td>
                        {item.definition?.name || 'Unknown'}
                        {item.definition?.sector && (
                          <span className="sector-tag">{item.definition.sector}</span>
                        )}
                      </td>
                      <td>{getTypeLabel(item.type)}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(item.status)}`}>
                          {item.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        {item.checksumHash ? (
                          <span className="hash-preview" title={item.checksumHash}>
                            {item.checksumHash.substring(0, 12)}...
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            onClick={() => navigate(`/evidence/${item.id}`)}
                            className="btn btn-small"
                          >
                            View
                          </button>
                          {item.status === EvidenceStatus.APPROVED && (
                            <button
                              onClick={() => handleRevoke(item.id)}
                              className="btn btn-small btn-danger"
                              disabled={revokeMutation.isPending}
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default EvidenceListPage;
