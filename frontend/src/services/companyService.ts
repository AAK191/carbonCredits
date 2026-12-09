import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { CompanyFormValues, CompanyProfile } from '../types/company';

export const companyService = {
  getMine: () =>
    api
      .get<ApiResponse<{ company: CompanyProfile | null }>>('/companies/me')
      .then((r) => r.data.data.company),

  save: (payload: CompanyFormValues) =>
    api
      .put<ApiResponse<{ company: CompanyProfile }>>('/companies/me', payload)
      .then((r) => r.data.data.company),
};