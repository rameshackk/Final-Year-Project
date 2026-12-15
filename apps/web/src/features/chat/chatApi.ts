import { apiClient } from '../../lib/apiClient.js';

export interface ChatMessage {
  id: string;
  sessionId: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender: { id: string; name: string; avatarUrl?: string | null };
}

export const chatApi = {
  async list(sessionId: string): Promise<ChatMessage[]> {
    const res = await apiClient.get(`/sessions/${sessionId}/messages`);
    return res.data.data;
  },
  async send(sessionId: string, body: string): Promise<ChatMessage> {
    const res = await apiClient.post(`/sessions/${sessionId}/messages`, { body });
    return res.data.data;
  },
};
