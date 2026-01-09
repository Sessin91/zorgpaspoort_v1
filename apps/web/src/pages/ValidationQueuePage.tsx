import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { validationApi, PendingValidation } from '../api/validation';
import { EvidenceStatus } from '../api/evidence';

export function ValidationQueuePage() {
  const navigate = useNavigate();

  const { data: pendingValidations, isLoading, error, refetch } = useQuery<PendingValidation[]>({
    queryKey: ['pending-validations'],
    queryFn: () => validationApi.getPendingQueue(),
  });

  const getStatusBadgeClass = (status: EvidenceStatus) => {
    switch (status) {
      case EvidenceStatus.PENDING_PEER:
        return 'badge-warning';
      default:
        return '';
    }
  };

  if (isLoading) {
    return <div className="loading">Loading validation queue...</div>;
  }

  if (error) {
    return (
      <div className="error-page">
        <p>Error loading validation queue. Please try again.</p>
        <button onClick={() => refetch()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="validation-queue-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/dashboard')} className="nav-link">
            Dashboard
          </button>
          <button onClick={() => navigate('/evidence')} className="nav-link">
            My Evidence
          </button>
        </nav>
      </header>

      <main className="page-content">
        <div className="page-card">
          <div className="page-header">
            <h2>Validation Queue</h2>
            <span className="queue-count">
              {pendingValidations?.length || 0} pending
            </span>
          </div>

          <p className="page-description">
            Review and validate evidence submitted by other professionals. You can only validate competences you hold yourself.
          </p>

          {pendingValidations && pendingValidations.length === 0 ? (
            <div className="empty-state-large">
              <h3>No Pending Validations</h3>
              <p>There are no evidence submissions awaiting your validation.</p>
              <p className="hint-text">
                You can only validate competences for which you hold a valid certification.
              </p>
            </div>
          ) : (
            <div className="validation-list">
              {pendingValidations?.map((validation) => (
                <div key={validation.id} className="validation-card">
                  <div className="validation-card-header">
                    <div className="validation-info">
                      <h4>{validation.definition?.name || 'Unknown Competence'}</h4>
                      <span className={`badge ${getStatusBadgeClass(validation.status)}`}>
                        Pending Review
                      </span>
                    </div>
                    <span className="sector-tag">
                      {validation.definition?.sector || 'N/A'}
                    </span>
                  </div>

                  <div className="validation-card-body">
                    <div className="validation-detail">
                      <label>Submitted by:</label>
                      <span>{validation.identity?.displayName || validation.identity?.email || 'Unknown'}</span>
                    </div>
                    <div className="validation-detail">
                      <label>Submitted:</label>
                      <span>{new Date(validation.recordedAt).toLocaleDateString()}</span>
                    </div>
                    <div className="validation-detail">
                      <label>Risk Level:</label>
                      <span className={`risk-${validation.definition?.riskLevel?.toLowerCase()}`}>
                        {validation.definition?.riskLevel || 'N/A'}
                      </span>
                    </div>
                    {validation.checksumHash && (
                      <div className="validation-detail">
                        <label>File Hash:</label>
                        <span className="hash-preview">
                          {validation.checksumHash.substring(0, 16)}...
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="validation-card-actions">
                    <button
                      onClick={() => navigate(`/validations/${validation.id}`)}
                      className="btn btn-primary"
                    >
                      Review Evidence
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default ValidationQueuePage;
