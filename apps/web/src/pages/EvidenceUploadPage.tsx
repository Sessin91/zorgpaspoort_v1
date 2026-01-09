import { useState, useRef, FormEvent } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { evidenceApi, competenceApi, CompetenceDefinition } from '../api/evidence';

export function EvidenceUploadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedDefinition, setSelectedDefinition] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [contextFields, setContextFields] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [uploadProgress, setUploadProgress] = useState<{
    jobId: string;
    status: string;
  } | null>(null);

  // Fetch competence definitions
  const { data: definitions, isLoading: loadingDefinitions } = useQuery<CompetenceDefinition[]>({
    queryKey: ['competence-definitions'],
    queryFn: () => competenceApi.getDefinitions(),
  });

  // Submit mutation
  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile || !selectedDefinition) {
        throw new Error('Please select a file and competence type');
      }

      const context = Object.keys(contextFields).length > 0
        ? Object.fromEntries(
            Object.entries(contextFields).filter(([, v]) => v.trim())
          )
        : undefined;

      return evidenceApi.submit(selectedFile, selectedDefinition, context);
    },
    onSuccess: (data) => {
      setSuccessMessage(`Evidence submitted! Job ID: ${data.jobId}`);
      setUploadProgress({ jobId: data.jobId, status: data.status });
      setErrorMessage('');

      // Start polling for job status
      pollJobStatus(data.jobId);
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      setErrorMessage(error.response?.data?.message || error.message || 'Failed to submit evidence');
      setSuccessMessage('');
    },
  });

  const pollJobStatus = async (jobId: string) => {
    const maxAttempts = 30;
    let attempts = 0;

    const poll = async () => {
      if (attempts >= maxAttempts) {
        setUploadProgress(prev => prev ? { ...prev, status: 'timeout' } : null);
        return;
      }

      try {
        const status = await evidenceApi.getJobStatus(jobId);
        setUploadProgress({ jobId, status: status.status });

        if (status.status === 'completed' || status.status === 'failed') {
          // Done polling
          if (status.status === 'completed') {
            setSuccessMessage('Evidence processed successfully!');
          } else {
            setErrorMessage(`Processing failed: ${status.error || 'Unknown error'}`);
          }
          return;
        }

        // Continue polling
        attempts++;
        setTimeout(poll, 1000);
      } catch {
        // Job might not be found yet, continue polling
        attempts++;
        setTimeout(poll, 1000);
      }
    };

    poll();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');
    setUploadProgress(null);
    submitMutation.mutate();
  };

  const handleAddContextField = () => {
    const fieldName = prompt('Enter context field name:');
    if (fieldName && fieldName.trim()) {
      setContextFields(prev => ({ ...prev, [fieldName.trim()]: '' }));
    }
  };

  const handleRemoveContextField = (key: string) => {
    setContextFields(prev => {
      const newFields = { ...prev };
      delete newFields[key];
      return newFields;
    });
  };

  const selectedDef = definitions?.find(d => d.id === selectedDefinition);

  return (
    <div className="evidence-upload-page">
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
          <h2>Upload Evidence</h2>
          <p className="page-description">
            Submit evidence to demonstrate your competence. All files are verified with hash integrity checks.
          </p>

          {successMessage && (
            <div className="alert alert-success">{successMessage}</div>
          )}

          {errorMessage && (
            <div className="alert alert-error">{errorMessage}</div>
          )}

          {uploadProgress && (
            <div className="upload-progress">
              <div className="progress-label">
                Processing Status: <strong>{uploadProgress.status}</strong>
              </div>
              <div className="progress-bar">
                <div
                  className={`progress-fill ${uploadProgress.status === 'completed' ? 'complete' : ''} ${uploadProgress.status === 'failed' ? 'error' : ''}`}
                  style={{
                    width: uploadProgress.status === 'completed' ? '100%' :
                           uploadProgress.status === 'failed' ? '100%' : '60%'
                  }}
                />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="evidence-form">
            <div className="form-section">
              <h3>1. Select Competence Type</h3>

              <div className="form-group">
                <label htmlFor="definition">Competence Definition *</label>
                {loadingDefinitions ? (
                  <p className="loading-text">Loading definitions...</p>
                ) : (
                  <select
                    id="definition"
                    value={selectedDefinition}
                    onChange={(e) => setSelectedDefinition(e.target.value)}
                    disabled={submitMutation.isPending}
                    required
                  >
                    <option value="">-- Select a competence --</option>
                    {definitions?.map(def => (
                      <option key={def.id} value={def.id}>
                        {def.name} ({def.sector})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedDef && (
                <div className="definition-info">
                  <p><strong>Description:</strong> {selectedDef.description || 'No description'}</p>
                  <p><strong>Validity:</strong> {selectedDef.expiryDays} days</p>
                  <p><strong>Risk Level:</strong> <span className={`risk-${selectedDef.riskLevel.toLowerCase()}`}>{selectedDef.riskLevel}</span></p>
                  {selectedDef.aiAutomationAllowed && (
                    <p className="ai-note">AI verification enabled for this competence</p>
                  )}
                </div>
              )}
            </div>

            <div className="form-section">
              <h3>2. Upload Document</h3>

              <div className="form-group">
                <label htmlFor="file">Evidence File (PDF, Image) *</label>
                <div className="file-upload-area">
                  <input
                    ref={fileInputRef}
                    id="file"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onChange={handleFileChange}
                    disabled={submitMutation.isPending}
                    required
                  />
                  {selectedFile && (
                    <div className="file-info">
                      <p><strong>File:</strong> {selectedFile.name}</p>
                      <p><strong>Size:</strong> {(selectedFile.size / 1024).toFixed(2)} KB</p>
                      <p><strong>Type:</strong> {selectedFile.type}</p>
                    </div>
                  )}
                </div>
                <p className="field-hint">
                  Files are verified using SHA-256 hash to ensure integrity.
                </p>
              </div>
            </div>

            <div className="form-section">
              <div className="section-header">
                <h3>3. Additional Context (Optional)</h3>
                <button
                  type="button"
                  onClick={handleAddContextField}
                  className="btn btn-small"
                  disabled={submitMutation.isPending}
                >
                  + Add Field
                </button>
              </div>

              {Object.entries(contextFields).map(([key, value]) => (
                <div key={key} className="form-group context-field">
                  <label htmlFor={`context-${key}`}>{key}</label>
                  <div className="input-with-action">
                    <input
                      id={`context-${key}`}
                      type="text"
                      value={value}
                      onChange={(e) => setContextFields(prev => ({ ...prev, [key]: e.target.value }))}
                      placeholder={`Enter ${key}`}
                      disabled={submitMutation.isPending}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveContextField(key)}
                      className="btn btn-danger btn-small"
                      disabled={submitMutation.isPending}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              {Object.keys(contextFields).length === 0 && (
                <p className="empty-state">
                  No additional context fields. Click "Add Field" to add metadata like certificate number, issue date, etc.
                </p>
              )}
            </div>

            <div className="form-actions-row">
              <button
                type="button"
                onClick={() => navigate('/evidence')}
                className="btn btn-secondary"
                disabled={submitMutation.isPending}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitMutation.isPending || !selectedFile || !selectedDefinition}
              >
                {submitMutation.isPending ? 'Uploading...' : 'Submit Evidence'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default EvidenceUploadPage;
