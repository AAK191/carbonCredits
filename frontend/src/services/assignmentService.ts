import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { Assignment, AssignmentStatus, AssignmentSummary, Pagination } from '../types/challenge';

export const assignmentService = {
  start: (challengeId: string) =>
    api
      .post<ApiResponse<{ assignment: Assignment }>>('/assignments', { challengeId })
      .then((r) => r.data.data.assignment),

  list: (params: { status?: AssignmentStatus; page: number; limit: number }) =>
    api
      .get<ApiResponse<{ assignments: Assignment[]; pagination: Pagination }>>('/assignments/me', { params })
      .then((r) => r.data.data),

  summary: () =>
    api
      .get<ApiResponse<{ summary: AssignmentSummary }>>('/assignments/me/summary')
      .then((r) => r.data.data.summary),

  withdraw: (id: string) =>
  api
    .post<ApiResponse<{ assignment: Assignment }>>(`/assignments/${id}/withdraw`)
    .then((r) => r.data.data.assignment),
   
  setStandard: (id: string, standard: string) =>
  api
    .patch<ApiResponse<{ assignment: Assignment }>>(`/assignments/${id}/standard`, { standard })
    .then((r) => r.data.data.assignment),
};