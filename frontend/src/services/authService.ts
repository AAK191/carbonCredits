import { api } from './api';
import type { User } from '../types/auth';

interface AuthResponse {
  user: User;
  token?: string;
}

export type AuditorInvitePreviewState =
  | 'READY'
  | 'ALREADY_ACTIVATED'
  | 'INACTIVE_ORG'
  | 'INVALID';

export interface AuditorInvitePreview {
  state: AuditorInvitePreviewState;
  message?: string;
  name?: string;
  email?: string;
  accreditationId?: string;
  organization?: string;
  expiresAt?: string;
}

export const authService = {
  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const res = await api.post('/auth/login', payload);
    return res.data.data;
  },

  async register(payload: {
    name: string;
    email: string;
    password: string;
    role: 'COMPANY' | 'BUYER';
  }): Promise<AuthResponse> {
    const res = await api.post('/auth/register', payload);
    return res.data.data;
  },

  async acceptAuditorInvite(payload: { token: string; password: string }): Promise<AuthResponse> {
    const res = await api.post('/auth/accept-auditor-invite', payload);
    return res.data.data;
  },

  async me(): Promise<User> {
    const res = await api.get('/auth/me');
    return res.data.data.user ?? res.data.data;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async getAuditorInviteInfo(token: string): Promise<AuditorInvitePreview> {
    const res = await api.get('/auth/auditor-invite-info', {
      params: { token },
    });
    return res.data.data.invite;
  },
};