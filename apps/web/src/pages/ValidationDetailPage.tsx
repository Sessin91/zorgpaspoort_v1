import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { validationApi, ValidationDetails } from '../api/validation';
import { authApi } from '../api/auth';

export function ValidationDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [comment, setComment] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showReAuthModal, setShowReAuthModal] = useState(false);
  const [pendingVerdict, setPendingVerdict] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [password, setPassword] = useState('');
  const [reAuthLoading, setReAuthLoading] = useState(false);

  const { data: details, isLoading, error } = useQuery<ValidationDetails>({
    queryKey: ['validation-details', id],
    queryFn: () => validationApi.getValidationDetails(id!),
    enabled: !!id,
  });

  const verdictMutation = useMutation({
    mutationFn: async (reAuthToken: string) => {
      if (!pendingVerdict) throw new Error('No verdict selected');
      return validationApi.submitVerdict(id!, {
        status: pendingVerdict,
        reAuthToken,
        comment: comment.trim() || undefined,
      });
    },
    onSuccess: (data) => {
      setSuccessMessage(data.message);
      setErrorMessage('');
      setShowReAuthModal(false);
      queryClient.invalidateQueries({ queryKey: ['pending-validations'] });
      setTimeout(() => {
        navigate('/validations');
      }, 2000);
    },
    onError: (err: Error & { response?: { data?: { message?: string } } }) => {
      setErrorMessage(err.response?.data?.message || err.message || 'Failed to submit verdict');
      setSuccessMessage('');
    },
  });

  const handleVerdictClick = (verdict: 'APPROVED' | 'REJECTED') => {
    // Require comment for rejections
    if (verdict === 'REJECTED' && !comment.trim()) {
      setErrorMessage('Please provide a reason for rejection');
      return;
    }
    setPendingVerdict(verdict);
    setShowReAuthModal(true);
    setPassword('');
    setErrorMessage('');
  };

  const handleReAuth = async () => {
    if (!password.trim()) {
      setErrorMessage('Please enter your password');
      return;
    }

    setReAuthLoading(true);
    try {
      const result = await authApi.reAuthenticate(password);
      verdictMutation.mutate(result.reAuthToken);
    } catch (err) {
      const error = err as Error & { response?: { data?: { message?: string } } };
      setErrorMessage(error.response?.data?.message || 'Re-authentication failed');
    } finally {
      setReAuthLoading(false);
    }
  };

  if (isLoading) {
    return <div className="loading">Loading validation details...</div>;
  }

  if (error || !details) {
    return (
      <div className="error-page">
        <p>Error loading validation. You may not be eligible to validate this competence.</p>
        <button onClick={() => navigate('/validations')} className="btn btn-primary">
          Back to Queue
        </button>
      </div>
    );
  }

  const evidence = details.evidence;

  return (
    <div className="validation-detail-page">
      <header className="dashboard-header">
        <h1>Het ZorgPaspoort</h1>
        <nav className="header-nav">
          <button onClick={() => navigate('/validations')} className="nav-link">
            Back to Queue
          </button>
          <button onClick={() => navigate('/dashboard')} className="nav-link">
            Dashboard
          </button>
        </nav>
      </header>

      <main className="page-content">
        <div className="page-card">
          <div className="page-header">
            <h2>Review Evidence</h2>
            {details.canValidate && (
              <span className="badge badge-success">Eligible to Validate</span>
            )}
          </div>

          {successMessage && (
            <div className="alert alert-success">{successMessage}</div>
          )}

          {errorMessage && !showReAuthModal && (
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
            <h3>Submitted By</h3>
            <div className="detail-grid">
              <div className="detail-field">
                <label>Name</label>
                <p>{evidence.identity?.displayName || 'Unknown'}</p>
              </div>
              <div className="detail-field">
                <label>Email</label>
                <p>{evidence.identity?.email || 'Unknown'}</p>
              </div>
              <div className="detail-field">
                <label>Submitted On</label>
                <p>{new Date(evidence.recordedAt).toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h3>Evidence Details</h3>
            <div className="detail-grid">
              <div className="detail-field">
                <label>Evidence ID</label>
                <p className="monospace">{evidence.id}</p>
              </div>
              <div className="detail-field">
                <label>Type</label>
                <p>{evidence.type.replace('_', ' ')}</p>
              </div>
              {evidence.checksumHash && (
                <div className="detail-field full-width">
                  <label>SHA-256 Hash</label>
                  <p className="monospace hash-full">{evidence.checksumHash}</p>
                </div>
              )}
            </div>
          </div>

          {'fileName' in evidence.payload && evidence.payload.fileName != null && (
            <div className="detail-section">
              <h3>File Information</h3>
              <div className="detail-grid">
                <div className="detail-field">
                  <label>File Name</label>
                  <p>{String(evidence.payload.fileName)}</p>
                </div>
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
              </div>
            </div>
          )}

          {'aiResult' in evidence.payload && evidence.payload.aiResult != null && (
            <div className="detail-section">
              <h3>AI Analysis Result</h3>
              <div className="ai-result">
                <pre>{JSON.stringify(evidence.payload.aiResult, null, 2)}</pre>
              </div>
            </div>
          )}

          <div className="detail-section">
            <h3>Your Verdict</h3>
            <p className="section-description">
              Please review the evidence carefully before submitting your verdict.
              You will be required to re-authenticate to confirm your decision.
            </p>

            <div className="form-group">
              <label htmlFor="comment">Comment (Required for rejection)</label>
              <textarea
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment explaining your decision... (required when rejecting)"
                rows={3}
                disabled={verdictMutation.isPending}
              />
            </div>

            <div className="verdict-actions">
              <button
                onClick={() => handleVerdictClick('REJECTED')}
                className="btn btn-danger btn-large"
                disabled={verdictMutation.isPending || !!successMessage}
              >
                Reject Evidence
              </button>
              <button
                onClick={() => handleVerdictClick('APPROVED')}
                className="btn btn-success btn-large"
                disabled={verdictMutation.isPending || !!successMessage}
              >
                Approve Evidence
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Re-authentication Modal */}
      {showReAuthModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Re-authenticate to Confirm</h3>
            <p>
              You are about to <strong>{pendingVerdict?.toLowerCase()}</strong> this evidence.
              Please enter your password to confirm.
            </p>

            {errorMessage && (
              <div className="alert alert-error">{errorMessage}</div>
            )}

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoFocus
                disabled={reAuthLoading || verdictMutation.isPending}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleReAuth();
                }}
              />
            </div>

            <div className="modal-actions">
              <button
                onClick={() => {
                  setShowReAuthModal(false);
                  setPendingVerdict(null);
                  setErrorMessage('');
                }}
                className="btn btn-secondary"
                disabled={reAuthLoading || verdictMutation.isPending}
              >
                Cancel
              </button>
              <button
                onClick={handleReAuth}
                className={`btn ${pendingVerdict === 'APPROVED' ? 'btn-success' : 'btn-danger'}`}
                disabled={reAuthLoading || verdictMutation.isPending}
              >
                {reAuthLoading || verdictMutation.isPending
                  ? 'Confirming...'
                  : `Confirm ${pendingVerdict}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ValidationDetailPage;
