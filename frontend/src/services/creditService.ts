import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { CreditAllocationView, CreditTotals } from '../types/credit';

export const creditService = {
  mine: () =>
    api
      .get<ApiResponse<{ allocations: CreditAllocationView[]; totals: CreditTotals }>>('/credits/me')
      .then((r) => r.data.data),
};