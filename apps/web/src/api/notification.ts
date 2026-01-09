import apiClient from './client';

export enum NotificationType {
  EXPIRY_WARNING = 'EXPIRY_WARNING',
  VALIDATION_REQUEST = 'VALIDATION_REQUEST',
  VALIDATION_APPROVED = 'VALIDATION_APPROVED',
  VALIDATION_REJECTED = 'VALIDATION_REJECTED',
  EVIDENCE_SUBMITTED = 'EVIDENCE_SUBMITTED',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
}

export interface Notification {
  id: string;
  identityId: string;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, unknown>;
  isRead: boolean;
  pushSent: boolean;
  createdAt: string;
}

export const notificationApi = {
  // Get notifications
  async getNotifications(options?: {
    unreadOnly?: boolean;
    limit?: number;
  }): Promise<Notification[]> {
    const params = new URLSearchParams();
    if (options?.unreadOnly) params.append('unread_only', 'true');
    if (options?.limit) params.append('limit', options.limit.toString());

    const response = await apiClient.get<Notification[]>('/notifications', { params });
    return response.data;
  },

  // Get unread count
  async getUnreadCount(): Promise<{ count: number }> {
    const response = await apiClient.get<{ count: number }>('/notifications/unread-count');
    return response.data;
  },

  // Mark as read
  async markAsRead(notificationId: string): Promise<Notification> {
    const response = await apiClient.post<Notification>(
      `/notifications/${notificationId}/read`
    );
    return response.data;
  },

  // Mark all as read
  async markAllAsRead(): Promise<{ message: string }> {
    const response = await apiClient.post<{ message: string }>('/notifications/read-all');
    return response.data;
  },
};

export default notificationApi;
