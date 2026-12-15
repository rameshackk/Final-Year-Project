import { apiClient } from '../../lib/apiClient.js';

export interface PublicReview {
  id: string;
  sessionId: string;
  subjectId: string;
  rating: number; // 1..5
  comment: string;
  displayAnon: boolean;
  displayAuthor: string;
  createdAt: string;
}

export interface SubjectReviewsResponse {
  reviews: PublicReview[];
  total: number;
  averageRating: number;
}

export const reviewsApi = {
  async createReview(payload: {
    sessionId: string;
    rating: number;
    comment: string;
    displayAnon?: boolean;
  }): Promise<PublicReview> {
    const res = await apiClient.post<any>('/reviews', payload);
    return res.data?.data ?? res.data;
  },

  async getSubjectReviews(
    userId: string,
    options: { limit?: number; offset?: number } = {}
  ): Promise<SubjectReviewsResponse> {
    const params = new URLSearchParams();
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.offset) params.append('offset', options.offset.toString());

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<any>(`/reviews/subject/${userId}${query}`);
    return res.data?.data ?? res.data;
  },

  async getSessionReviews(sessionId: string): Promise<PublicReview[]> {
    const res = await apiClient.get<any>(`/reviews/session/${sessionId}`);
    return res.data?.data ?? res.data;
  },
};
