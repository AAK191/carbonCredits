import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { Pagination } from '../types/challenge';
import type { BrowseParams, BuyerProfile, Listing, Transaction } from '../types/marketplace';

const clean = <T extends object>(params: T): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  );

export const marketplaceService = {
  browse: (params: BrowseParams) =>
    api
      .get<ApiResponse<{ listings: Listing[]; pagination: Pagination }>>('/marketplace/listings', {
        params: clean(params),
      })
      .then((r) => r.data.data),

  states: () =>
    api
      .get<ApiResponse<{ states: string[] }>>('/marketplace/listings/filters')
      .then((r) => r.data.data.states),

  detail: (id: string) =>
    api
      .get<ApiResponse<{ listing: Listing }>>(`/marketplace/listings/${id}`)
      .then((r) => r.data.data.listing),

  purchase: (id: string, quantity: number) =>
    api
      .post<ApiResponse<{ transaction: Transaction; remainingQuantity: number }>>(
        `/marketplace/listings/${id}/purchase`,
        { quantity }
      )
      .then((r) => r.data.data),

  transactions: (params: { page: number; limit: number }) =>
    api
      .get<ApiResponse<{ transactions: Transaction[]; pagination: Pagination }>>(
        '/marketplace/transactions/me',
        { params }
      )
      .then((r) => r.data.data),

  saved: () =>
    api
      .get<ApiResponse<{ listings: Listing[] }>>('/marketplace/saved')
      .then((r) => r.data.data.listings),

  save: (id: string) => api.post(`/marketplace/saved/${id}`),

  unsave: (id: string) => api.delete(`/marketplace/saved/${id}`),

  getBuyerProfile: () =>
    api
      .get<ApiResponse<{ profile: BuyerProfile | null }>>('/marketplace/buyer/profile')
      .then((r) => r.data.data.profile),

  saveBuyerProfile: (payload: BuyerProfile) =>
    api
      .put<ApiResponse<{ profile: BuyerProfile }>>('/marketplace/buyer/profile', payload)
      .then((r) => r.data.data.profile),
};