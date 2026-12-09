import type { Sector } from './company';
import type { ChallengeCategory } from './challenge';

export type ListingStatus = 'ACTIVE' | 'PAUSED' | 'SOLD_OUT' | 'WITHDRAWN';

export interface Listing {
  _id: string;
  projectName: string;
  companyName: string;
  sector: Sector;
  state: string;
  district: string;
  challenge: { code: string; title: string; category: ChallengeCategory; objective: string };
  estimatedTco2e: number;
  totalQuantity: number;
  availableQuantity: number;
  pricePerUnit: number;
  status: ListingStatus;
  auditDecision: 'CLEARED';
  evidenceVerification: { integrityPassed: boolean; documentCount: number };
  listedAt: string;
  isOfficiallyIssued: false;
  label: string;
  standard: string;
  verifiedBy: string;
  registrySerial: string;
  evidenceAuditTrail: boolean;
}

export interface Transaction {
  _id: string;
  receiptNumber: string;
  quantity: number;
  pricePerUnit: number;
  totalAmount: number;
  listingSnapshot: { projectName: string; companyName: string; challengeCode: string; sector: string; state: string };
  simulated: true;
  label: string;
  createdAt: string;
}

export interface BuyerProfile {
  organization: string;
  organizationType: 'CORPORATE' | 'NGO' | 'GOVERNMENT' | 'OTHER';
  location: string;
  contactPerson: string;
}

export interface BrowseParams {
  q?: string;
  sector?: string;
  state?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'quantity_desc';
  page: number;
  limit: number;
}