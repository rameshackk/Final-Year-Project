import { apiClient } from '../../lib/apiClient.js';

export interface ServerNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  link?: string | null;
  readAt?: string | null;
  createdAt: string;
}

export const notificationsApi = {
  async list(): Promise<{ items: ServerNotification[]; unread: number }> {
    const res = await apiClient.get('/notifications');
    return res.data.data;
  },
  async markRead(id: string) {
    await apiClient.patch(`/notifications/${id}/read`, {});
  },
  async markAllRead() {
    await apiClient.patch('/notifications/read-all', {});
  },
  async clear() {
    await apiClient.delete('/notifications');
  },
};
