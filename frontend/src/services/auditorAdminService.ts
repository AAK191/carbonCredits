import { api } from './api';
import type { ApiResponse } from '../types/auth';

export interface AuditorOrganization {
  _id: string;
  name: string;
  allowedDomains: string[];
  contractReferenceId: string;
  contractExpiresAt: string;
  contractStatus: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED';
  accreditedAuditors: number;
  isActive: boolean;
  accreditedStandards?: string[];
}

export interface AuditorInviteRow {
  _id: string;
  email: string;
  name: string;
  accreditationId: string;
  organization: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
}

export const auditorAdminService = {
  organizations: () =>
    api
      .get<ApiResponse<{ organizations: AuditorOrganization[] }>>('/admin/auditor-organizations')
      .then((r) => r.data.data.organizations),

  createOrganization: (payload: {
    name: string;
    allowedDomains: string[];
    contractReferenceId: string;
    contractExpiresAt: string;
    accreditedStandards: string[];
  }) => api.post('/admin/auditor-organizations', payload).then((r) => r.data.data.organization),

  updateOrganization: (
    id: string,
    payload: { isActive?: boolean; reason?: string; contractExpiresAt?: string }
  ) => api.patch(`/admin/auditor-organizations/${id}`, payload).then((r) => r.data.data.organization),

  invite: (payload: { email: string; name: string; accreditationId: string; organizationId: string }) =>
    api
      .post<ApiResponse<{ invite: AuditorInviteRow; activationUrl: string; expiresAt: string }>>(
        '/admin/auditors/invite',
        payload
      )
      .then((r) => r.data.data),

  invites: () =>
    api
      .get<ApiResponse<{ invites: AuditorInviteRow[] }>>('/admin/auditors/invites', {
        params: { status: 'PENDING' },
      })
      .then((r) => r.data.data.invites),

  inviteStatus: (token: string) =>
    api
      .get<ApiResponse<{ state: 'READY' | 'ALREADY_ACTIVATED' | 'INVALID' | 'INACTIVE_ORG' }>>(
        '/auth/auditor-invite-info',
        { params: { token } }
      )
      .then((r) => r.data.data),

  revokeInvite: (id: string) => api.post(`/admin/auditors/invites/${id}/revoke`),
};