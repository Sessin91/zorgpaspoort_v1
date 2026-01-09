import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { evidenceApi, EvidenceRecord, EvidenceStatus } from '../api/evidence';

export function EvidenceDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const { data: evidence, isLoading, error } = useQuery<EvidenceRecord>({
    queryKey: ['evidence', id],
    queryFn: () => evidenceApi.getById(id!),
    enabled: !!id,
  });

  const revokeMutation = useMutation({
    mutationFn: () => evidenceApi.revoke(id!),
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

  const handleRevoke = () => {
    if (window.confirm('Are you sure you want to revoke this evidence? This action cannot be undone.')) {
      revokeMutation.mutate();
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

  if (isLoading) {
    return <div className="loading">Loading evidence details...</div>;
  }

  if (error || !evidence) {
    return (
      <div className="error-page">
        <p>Error loading evidence. It may not exist or you don't have access.</p>
        <button onClick={() => navigate('/evidence')} className="btn btn-primary">
          Back to Evidence List
        </button>
      </div>
    );
  }

  return (
    <div className="evidence-detail-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/evidence')} className="nav-link">
            Back to Evidence
          </button>
          <button onClick={() => navigate('/dashboard')} className="nav-link">
            Dashboard
          </button>
        </nav>
      </header>

      <main className="page-content">
        <div className="page-card">
          <div className="page-header">
            <h2>Evidence Details</h2>
            <span className={`badge ${getStatusBadgeClass(evidence.status)}`}>
              {evidence.status.replace('_', ' ')}
            </span>
          </div>

          {successMessage && (
            <div className="alert alert-success">{successMessage}</div>
          )}

          {errorMessage && (
            <div className="alert alert-error">{errorMessage}</div>
          )}

          <div className="detail-section">
            <h3>Competence Information</h3>
            <div className="detail-grid">
              <div className="detail-field">
                <label>Competence</label>
                <p>{evidence.definition?.name || 'Unknown'}</p>
              </div>
              <div className="detail-field">
                <label>Sector</label>
                <p>{evidence.definition?.sector || 'N/A'}</p>
              </div>
              <div className="detail-field">
                <label>Risk Level</label>
                <p className={`risk-${evidence.definition?.riskLevel?.toLowerCase()}`}>
                  {evidence.definition?.riskLevel || 'N/A'}
                </p>
              </div>
              <div className="detail-field">
                <label>Validity Period</label>
                <p>{evidence.definition?.expiryDays || 'N/A'} days</p>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h3>Evidence Information</h3>
            <div className="detail-grid">
              <div className="detail-field">
                <label>Evidence ID</label>
                <p className="monospace">{evidence.id}</p>
              </div>
              <div className="detail-field">
                <label>Type</label>
                <p>{evidence.type.replace('_', ' ')}</p>
              </div>
              <div className="detail-field">
                <label>Submitted</label>
                <p>{new Date(evidence.recordedAt).toLocaleString()}</p>
              </div>
              <div className="detail-field">
                <label>Status</label>
                <p>{evidence.status.replace('_', ' ')}</p>
              </div>
            </div>
          </div>

          {evidence.checksumHash && (
            <div className="detail-section">
              <h3>Integrity Verification</h3>
              <div className="detail-field full-width">
                <label>SHA-256 Hash</label>
                <p className="monospace hash-full">{evidence.checksumHash}</p>
              </div>
            </div>
          )}

          {evidence.payload && Object.keys(evidence.payload).length > 0 && (
            <div className="detail-section">
              <h3>File Information</h3>
              <div className="detail-grid">
                {'fileName' in evidence.payload && evidence.payload.fileName != null && (
                  <div className="detail-field">
                    <label>File Name</label>
                    <p>{String(evidence.payload.fileName)}</p>
                  </div>
                )}
                {'mimeType' in evidence.payload && evidence.payload.mimeType != null && (
                  <div className="detail-field">
                    <label>File Type</label>
                    <p>{String(evidence.payload.mimeType)}</p>
                  </div>
                )}
                {'size' in evidence.payload && evidence.payload.size != null && (
                  <div className="detail-field">
                    <label>File Size</label>
                    <p>{(Number(evidence.payload.size) / 1024).toFixed(2)} KB</p>
                  </div>
                )}
                {'aiResult' in evidence.payload && evidence.payload.aiResult != null && (
                  <div className="detail-field full-width">
                    <label>AI Analysis</label>
                    <div className="ai-result">
                      <pre>{JSON.stringify(evidence.payload.aiResult, null, 2)}</pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {evidence.contextJson && Object.keys(evidence.contextJson).length > 0 && (
            <div className="detail-section">
              <h3>Additional Context</h3>
              <div className="detail-grid">
                {Object.entries(evidence.contextJson).map(([key, value]) => (
                  <div key={key} className="detail-field">
                    <label>{key}</label>
                    <p>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="detail-actions">
            <button
              onClick={() => navigate('/evidence')}
              className="btn btn-secondary"
            >
              Back to List
            </button>
            {evidence.status === EvidenceStatus.APPROVED && (
              <button
                onClick={handleRevoke}
                className="btn btn-danger"
                disabled={revokeMutation.isPending}
              >
                {revokeMutation.isPending ? 'Revoking...' : 'Revoke Evidence'}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default EvidenceDetailPage;
