import { apiFetch } from './apiClient';
import type { User } from '../types/task';

export interface AuthResponse {
  token?: string;
  user: User;
  requiresEmailVerification?: boolean;
  message?: string;
}

export const authService = {
  async getMode(): Promise<{ provider: 'supabase' | 'local' }> {
    return apiFetch('/api/auth/mode');
  },

  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    return apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    return apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async logout(): Promise<void> {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return apiFetch('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(
    email: string,
    token: string,
    newPassword: string
  ): Promise<{ message: string }> {
    return apiFetch('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, token, newPassword }),
    });
  },

  async getMe(): Promise<{ user: User }> {
    return apiFetch('/api/auth/me');
  },

  async updateProfile(name: string): Promise<{ user: User }> {
    return apiFetch('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ message: string }> {
    return apiFetch('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};
