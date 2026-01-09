import apiClient from './client';

export enum EvidenceType {
  DOCUMENT_BLOB = 'DOCUMENT_BLOB',
  PEER_VERIFICATION = 'PEER_VERIFICATION',
  SYSTEM_SIGNAL = 'SYSTEM_SIGNAL',
  GEO_CHECKIN = 'GEO_CHECKIN',
  AI_VERDICT = 'AI_VERDICT',
  REVOCATION = 'REVOCATION',
}

export enum EvidenceStatus {
  PENDING_AI = 'PENDING_AI',
  PENDING_PEER = 'PENDING_PEER',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  REVOKED = 'REVOKED',
}

export interface EvidenceRecord {
  id: string;
  identityId: string;
  definitionId: string;
  validatorId?: string;
  type: EvidenceType;
  payload: Record<string, unknown>;
  contextJson: Record<string, unknown>;
  checksumHash?: string;
  status: EvidenceStatus;
  recordedAt: string;
  definition?: CompetenceDefinition;
}

export interface CompetenceDefinition {
  id: string;
  code: string;
  name: string;
  description?: string;
  sector: string;
  expiryDays: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  aiAutomationAllowed: boolean;
  isActive: boolean;
}

export interface SubmitEvidenceDto {
  definitionId: string;
  context?: Record<string, unknown>;
}

export interface SubmitEvidenceResponse {
  message: string;
  jobId: string;
  evidenceId: string;
  status: EvidenceStatus;
}

export interface JobStatus {
  status: string;
  evidenceId?: string;
  error?: string;
}

// Helper function to calculate SHA-256 hash of a file
export async function calculateFileHash(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export const evidenceApi = {
  // Submit evidence with file
  async submit(
    file: File,
    definitionId: string,
    context?: Record<string, unknown>
  ): Promise<SubmitEvidenceResponse> {
    // Calculate file hash for integrity verification
    const fileHash = await calculateFileHash(file);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('definitionId', definitionId);
    if (context) {
      formData.append('context', JSON.stringify(context));
    }

    const response = await apiClient.post<SubmitEvidenceResponse>(
      '/evidence/submit',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          'X-File-Hash': fileHash,
        },
      }
    );
    return response.data;
  },

  // List evidence records
  async list(filters?: {
    status?: EvidenceStatus;
    type?: EvidenceType;
    definitionId?: string;
  }): Promise<EvidenceRecord[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.type) params.append('type', filters.type);
    if (filters?.definitionId) params.append('definition_id', filters.definitionId);

    const response = await apiClient.get<EvidenceRecord[]>('/evidence', { params });
    return response.data;
  },

  // Get evidence by ID
  async getById(id: string): Promise<EvidenceRecord> {
    const response = await apiClient.get<EvidenceRecord>(`/evidence/${id}`);
    return response.data;
  },

  // Get job status
  async getJobStatus(jobId: string): Promise<JobStatus> {
    const response = await apiClient.get<JobStatus>(`/evidence/job/${jobId}`);
    return response.data;
  },

  // Revoke evidence
  async revoke(id: string): Promise<{ message: string; revocationId: string }> {
    const response = await apiClient.post<{ message: string; revocationId: string }>(
      `/evidence/${id}/revoke`
    );
    return response.data;
  },
};

export type CompetenceStatus = 'VALID' | 'PENDING' | 'EXPIRED' | 'REVOKED';

export interface CompetenceState {
  id: string;
  identityId: string;
  definitionId: string;
  status: CompetenceStatus;
  validUntil: string | null;
  lastEvidenceId: string | null;
  updatedAt: string;
  definition?: CompetenceDefinition;
}

export const competenceApi = {
  // Get competence definitions
  async getDefinitions(sector?: string): Promise<CompetenceDefinition[]> {
    const params = sector ? { sector } : {};
    const response = await apiClient.get<CompetenceDefinition[]>(
      '/competences/definitions',
      { params }
    );
    return response.data;
  },

  // Get current user's competence states
  async getMyStates(status?: string): Promise<CompetenceState[]> {
    const params = status ? { status } : {};
    const response = await apiClient.get<CompetenceState[]>('/competences/my-states', { params });
    return response.data;
  },
};

export default evidenceApi;
