import { apiClient } from '../../lib/apiClient.js';
import { UserProfile } from '@skillswap/shared-types';

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
  timezone?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: UserProfile;
  accessToken: string;
}

export interface OnboardingDto {
  bio?: string;
  timezone?: string;
  skillsOffer?: Array<{
    skillId: string;
    headline: string;
    description: string;
    proficiency: number;
    creditCost: number;
  }>;
  skillsWant?: Array<{
    skillId: string;
    description: string;
    targetLevel: number;
  }>;
  availability?: Array<{
    dayOfWeek: number;
    startMin: number;
    endMin: number;
  }>;
  phone?: string;
  otp?: string;
}

export const authApi = {
  async register(data: RegisterDto): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>('/auth/register', data);
    return res.data;
  },

  async login(data: LoginDto): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>('/auth/login', data);
    return res.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async verifyPhone(phone: string, otp: string): Promise<{ success: boolean; verificationTier: number; message: string }> {
    const res = await apiClient.post('/auth/verify-phone', { phone, otp });
    return res.data;
  },

  async getMe(): Promise<UserProfile> {
    const res = await apiClient.get<UserProfile>('/users/me');
    return res.data;
  },

  async completeOnboarding(data: OnboardingDto): Promise<UserProfile> {
    const res = await apiClient.post<UserProfile>('/users/onboarding', data);
    return res.data;
  },
};
