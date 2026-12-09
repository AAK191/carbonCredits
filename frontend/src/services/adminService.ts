import type { AxiosResponse } from 'axios';
import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { Challenge, ChallengeCategory, Pagination } from '../types/challenge';
import type {
  AdminAllocation,
  AdminAssignment,
  AdminCompany,
  AdminListing,
  AdminSubmission,
  AdminTransaction,
  AdminUser,
  AuditEventRecord,
  ChainResult,
  ChallengeAdmin,
  DashboardSummary,
  EligibilityItem,
  EligibilityReport,
  EmissionFactorRecord,
} from '../types/admin';

const unwrap = <T>(request: Promise<AxiosResponse<ApiResponse<T>>>) =>
  request.then((r) => r.data.data);

export interface PageParams {
  page: number;
  limit: number;
}

export interface ChallengePayload {
  code: string;
  title: string;
  description: string;
  objective: string;
  category: ChallengeCategory;
  applicableSectors: string[];
  difficulty: string;
  expectedDurationDays: number;
  implementationSteps: string[];
  requiredMeasurements: { key: string; label: string; unit: string; phase: 'BASELINE' | 'CURRENT' }[];
  requiredDocuments: string[];
  evaluationCriteria: string[];
  isActive: boolean;
}

export const adminService = {
  dashboard: () =>
    unwrap<{ summary: DashboardSummary }>(api.get('/admin/dashboard')).then((d) => d.summary),

  companies: (params: PageParams & { search?: string }) =>
    unwrap<{ companies: AdminCompany[]; pagination: Pagination }>(
      api.get('/admin/companies', { params })
    ),

  users: (params: PageParams & { role: 'BUYER' | 'AUDITOR'; approvalStatus?: string; search?: string }) =>
    unwrap<{ users: AdminUser[]; pagination: Pagination }>(api.get('/admin/users', { params })),

  setUserStatus: (id: string, isActive: boolean) =>
    unwrap(api.patch(`/admin/users/${id}/status`, { isActive })),

  setApproval: (id: string, approvalStatus: 'APPROVED' | 'REJECTED') =>
    unwrap(api.patch(`/admin/users/${id}/approval`, { approvalStatus })),

  assignments: (params: PageParams & { status?: string }) =>
    unwrap<{ assignments: AdminAssignment[]; pagination: Pagination }>(
      api.get('/admin/assignments', { params })
    ),

  submissions: (params: PageParams & { state: string }) =>
    unwrap<{ submissions: AdminSubmission[]; pagination: Pagination }>(
      api.get('/admin/submissions', { params })
    ),

  eligibleAuditors: (submissionId: string) =>
    unwrap<EligibilityReport>(api.get(`/admin/submissions/${submissionId}/eligible-auditors`)),

  assignAuditor: (
    submissionId: string,
    body: { mode: 'manual' | 'round_robin'; auditorId?: string; reason?: string }
  ) =>
    unwrap<{ assignedTo: { name: string; organization: string } }>(
      api.post(`/admin/submissions/${submissionId}/assign-auditor`, body)
    ),

  transactions: (params: PageParams) =>
    unwrap<{ transactions: AdminTransaction[]; pagination: Pagination }>(
      api.get('/admin/transactions', { params })
    ),

  challenges: (params: PageParams) =>
    unwrap<{ challenges: Challenge[]; pagination: Pagination }>(
      api.get('/challenges', { params: { view: 'all', includeInactive: 'true', ...params } })
    ),

  challenge: (id: string) =>
    unwrap<{ challenge: ChallengeAdmin }>(api.get(`/challenges/${id}`)).then((d) => d.challenge),

  createChallenge: (payload: ChallengePayload) =>
    unwrap<{ challenge: ChallengeAdmin }>(api.post('/challenges', payload)).then((d) => d.challenge),

  updateChallenge: (id: string, payload: Partial<ChallengePayload>) =>
    unwrap<{ challenge: ChallengeAdmin }>(api.patch(`/challenges/${id}`, payload)).then((d) => d.challenge),

  eligibility: (status: 'unassessed' | 'eligible' | 'not_eligible' | 'all') =>
    unwrap<{ items: EligibilityItem[] }>(api.get('/credits/eligible', { params: { status } })).then(
      (d) => d.items
    ),

  assess: (payload: { assignmentId: string; eligible: boolean; reason: string }) =>
    unwrap(api.post('/credits/assessments', payload)),

  allocations: () =>
    unwrap<{ allocations: AdminAllocation[] }>(api.get('/credits/allocations')).then((d) => d.allocations),

  allocate: (payload: { assessmentId: string; simulatedQuantity: number }) =>
    unwrap(api.post('/credits/allocations', payload)),

  listings: () =>
    unwrap<{ listings: AdminListing[] }>(api.get('/marketplace/admin/listings')).then((d) => d.listings),

  createListing: (payload: { allocationId: string; projectName: string; indicativePricePerUnit: number }) =>
    unwrap(api.post('/marketplace/admin/listings', payload)),

  updateListing: (id: string, payload: { status?: 'ACTIVE' | 'PAUSED' | 'WITHDRAWN'; indicativePricePerUnit?: number }) =>
    unwrap(api.patch(`/marketplace/admin/listings/${id}`, payload)),

  auditEvents: (params: PageParams & { entityType?: string }) =>
    unwrap<{ events: AuditEventRecord[]; pagination: Pagination }>(api.get('/audit/events', { params })),

  verifyChain: () => unwrap<{ result: ChainResult }>(api.get('/audit/verify')).then((d) => d.result),

  chainHead: () =>
    unwrap<{ head: { sequence: number; hash: string; timestamp: string } | null }>(
      api.get('/audit/head')
    ).then((d) => d.head),

  factors: () =>
    unwrap<{ factors: EmissionFactorRecord[] }>(api.get('/emission-factors')).then((d) => d.factors),

  createFactor: (payload: {
    key: string;
    value: number;
    source: string;
    validFrom: string;
    validTo?: string;
  }) => unwrap(api.post('/emission-factors', payload)),
};