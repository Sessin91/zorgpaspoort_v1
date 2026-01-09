import apiClient from './client';

export interface Identity {
  id: string;
  email: string;
  displayName: string;
  type: 'PROFESSIONAL' | 'VALIDATOR' | 'ORG_ADMIN' | 'SYSTEM_AGENT';
  contextJson: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateIdentityDto {
  displayName?: string;
  contextJson?: Record<string, unknown>;
}

export interface ShareLinkDto {
  scope?: Record<string, unknown>;
  validityHours?: number;
}

export interface ShareLinkResponse {
  shareUrl: string;
  token: string;
  expiresAt: string;
}

export const identityApi = {
  getMe: async (): Promise<Identity> => {
    const response = await apiClient.get<Identity>('/identities/me');
    return response.data;
  },

  updateMe: async (data: UpdateIdentityDto): Promise<{ message: string; identity: Identity }> => {
    const response = await apiClient.patch<{ message: string; identity: Identity }>('/identities/me', data);
    return response.data;
  },

  createShareLink: async (data: ShareLinkDto): Promise<ShareLinkResponse> => {
    const response = await apiClient.post<ShareLinkResponse>('/identities/me/share-link', data);
    return response.data;
  },
};

export default identityApi;
