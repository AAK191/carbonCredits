import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { Pagination } from '../types/challenge';
import type {
  AssignedItem,
  AuditorDashboard,
  AuditorProfile,
  AuditorProfilePayload,
  Checklist,
  IntegrityCheck,
  ReviewDecision,
  ReviewDetail,
} from '../types/review';

export const auditorService = {
  getProfile: () =>
    api
      .get<ApiResponse<{ profile: AuditorProfile | null }>>('/auditors/me')
      .then((r) => r.data.data.profile),

  saveProfile: (payload: AuditorProfilePayload) =>
    api
      .put<ApiResponse<{ profile: AuditorProfile }>>('/auditors/me', payload)
      .then((r) => r.data.data.profile),

  dashboard: () =>
    api
      .get<ApiResponse<{ summary: AuditorDashboard }>>('/auditors/dashboard')
      .then((r) => r.data.data.summary),

  assignments: (params: { status: 'all' | 'pending' | 'completed'; page: number; limit: number }) =>
    api
      .get<ApiResponse<{ assignments: AssignedItem[]; pagination: Pagination }>>('/auditors/assignments', { params })
      .then((r) => r.data.data),

  reviewDetail: (submissionId: string) =>
    api
      .get<ApiResponse<ReviewDetail>>(`/reviews/submissions/${submissionId}`)
      .then((r) => r.data.data),

  startReview: (submissionId: string) =>
    api.post(`/reviews/submissions/${submissionId}/start`),

  verifyEvidence: (submissionId: string, evidenceId: string) =>
    api
      .post<ApiResponse<{ check: IntegrityCheck }>>(
        `/reviews/submissions/${submissionId}/evidence/${evidenceId}/verify`
      )
      .then((r) => r.data.data.check),

  decide: (
    submissionId: string,
    payload: { decision: ReviewDecision; comment: string; checklist: Checklist }
  ) =>
    api
      .post(`/reviews/submissions/${submissionId}/decision`, payload)
      .then((r) => r.data.data),
};