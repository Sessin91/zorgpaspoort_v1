import apiClient from './client';
import { EvidenceRecord } from './evidence';

export interface PendingValidation extends EvidenceRecord {
  identity?: {
    id: string;
    displayName: string;
    email: string;
  };
}

export interface ValidationDetails {
  evidence: PendingValidation;
  canValidate: boolean;
}

export interface VerdictDto {
  status: 'APPROVED' | 'REJECTED';
  reAuthToken: string;
  comment?: string;
}

export interface VerdictResponse {
  message: string;
  verificationId: string;
}

export const validationApi = {
  // Get pending validations queue
  async getPendingQueue(): Promise<PendingValidation[]> {
    const response = await apiClient.get<PendingValidation[]>('/validations/pending');
    return response.data;
  },

  // Get validation details for specific evidence
  async getValidationDetails(evidenceId: string): Promise<ValidationDetails> {
    const response = await apiClient.get<ValidationDetails>(`/validations/${evidenceId}`);
    return response.data;
  },

  // Submit verdict (approve/reject)
  async submitVerdict(
    evidenceId: string,
    verdict: VerdictDto
  ): Promise<VerdictResponse> {
    const response = await apiClient.post<VerdictResponse>(
      `/validations/${evidenceId}/verdict`,
      verdict
    );
    return response.data;
  },
};

export default validationApi;
