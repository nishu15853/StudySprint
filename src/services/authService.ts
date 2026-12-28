import { apiRequest, setCsrfToken } from '@/services/api';
import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from '@/types/auth';

export const authService = {
  async fetchCsrf(): Promise<string> {
    const data = await apiRequest<{ csrfToken: string }>('/api/auth/csrf', {
      skipUnauthorizedHook: true,
    });
    setCsrfToken(data.csrfToken);
    return data.csrfToken;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const data = await apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: payload,
      skipUnauthorizedHook: true,
    });
    setCsrfToken(data.csrfToken);
    return data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const data = await apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
      skipUnauthorizedHook: true,
    });
    setCsrfToken(data.csrfToken);
    return data;
  },

  async logout(): Promise<void> {
    await apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
      skipUnauthorizedHook: true,
    });
    setCsrfToken(null);
  },

  async getCurrentUser(): Promise<AuthResponse> {
    const data = await apiRequest<AuthResponse>('/api/auth/me', {
      skipUnauthorizedHook: true,
    });
    setCsrfToken(data.csrfToken);
    return data;
  },

  async getProfile(): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/api/users/profile');
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<{ user: AuthUser }> {
    return apiRequest<{ user: AuthUser }>('/api/users/profile', {
      method: 'PATCH',
      body: payload,
    });
  },
};
