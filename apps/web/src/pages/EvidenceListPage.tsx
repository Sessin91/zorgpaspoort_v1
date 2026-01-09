import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { evidenceApi, competenceApi, EvidenceRecord, EvidenceStatus, EvidenceType, CompetenceDefinition } from '../api/evidence';

export function EvidenceListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<EvidenceStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<EvidenceType | ''>('');
  const [definitionFilter, setDefinitionFilter] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch competence definitions for the filter dropdown
  const { data: definitions } = useQuery<CompetenceDefinition[]>({
    queryKey: ['competence-definitions'],
    queryFn: () => competenceApi.getDefinitions(),
  });

  const { data: evidence, isLoading, error, refetch } = useQuery<EvidenceRecord[]>({
    queryKey: ['evidence', statusFilter, typeFilter, definitionFilter],
    queryFn: () => {
      const filters: { status?: EvidenceStatus; type?: EvidenceType; definitionId?: string } = {};
      if (statusFilter) filters.status = statusFilter;
      if (typeFilter) filters.type = typeFilter;
      if (definitionFilter) filters.definitionId = definitionFilter;
      return evidenceApi.list(Object.keys(filters).length > 0 ? filters : undefined);
    },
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
            <div className="filter-group">
              <label htmlFor="status-filter">Status:</label>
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

            <div className="filter-group">
              <label htmlFor="type-filter">Type:</label>
              <select
                id="type-filter"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as EvidenceType | '')}
              >
                <option value="">All</option>
                <option value={EvidenceType.DOCUMENT_BLOB}>Document</option>
                <option value={EvidenceType.PEER_VERIFICATION}>Peer Verification</option>
                <option value={EvidenceType.AI_VERDICT}>AI Verdict</option>
                <option value={EvidenceType.GEO_CHECKIN}>Geo Check-in</option>
                <option value={EvidenceType.SYSTEM_SIGNAL}>System Signal</option>
                <option value={EvidenceType.REVOCATION}>Revocation</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="definition-filter">Competence:</label>
              <select
                id="definition-filter"
                value={definitionFilter}
                onChange={(e) => setDefinitionFilter(e.target.value)}
              >
                <option value="">All</option>
                {definitions?.map((def) => (
                  <option key={def.id} value={def.id}>
                    {def.name}
                  </option>
                ))}
              </select>
            </div>

            {(statusFilter || typeFilter || definitionFilter) && (
              <button
                className="btn btn-small btn-secondary"
                onClick={() => {
                  setStatusFilter('');
                  setTypeFilter('');
                  setDefinitionFilter('');
                }}
              >
                Clear Filters
              </button>
            )}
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
