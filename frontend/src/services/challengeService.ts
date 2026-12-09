import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { Challenge, ChallengeCategory, Difficulty, Pagination } from '../types/challenge';
import type { Sector } from '../types/company';

export interface ChallengeQuery {
  view: 'recommended' | 'all';
  sector?: Sector;
  category?: ChallengeCategory;
  difficulty?: Difficulty;
  search?: string;
  page: number;
  limit: number;
}

export const challengeService = {
  list: (params: ChallengeQuery) =>
    api
      .get<ApiResponse<{ challenges: Challenge[]; pagination: Pagination }>>('/challenges', { params })
      .then((r) => r.data.data),

  getOne: (id: string) =>
    api
      .get<ApiResponse<{ challenge: Challenge }>>(`/challenges/${id}`)
      .then((r) => r.data.data.challenge),
};