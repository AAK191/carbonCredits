import type { Sector } from './company';

export type ChallengeCategory = 'ENERGY_EFFICIENCY' | 'RENEWABLE_ENERGY' | 'AGRICULTURE';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type AssignmentStatus =
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'CHANGES_REQUESTED'
  | 'UNCLEAR'
  | 'CLEARED'
  | 'REJECTED'
  | 'WITHDRAWN';
  

export interface MeasurementField {
  key: string;
  label: string;
  unit: string;
  phase: 'BASELINE' | 'CURRENT';
}

export interface Challenge {
  _id: string;
  code: string;
  title: string;
  description: string;
  objective: string;
  category: ChallengeCategory;
  applicableSectors: Sector[];
  difficulty: Difficulty;
  expectedDurationDays: number;
  implementationSteps: string[];
  requiredMeasurements: MeasurementField[];
  requiredDocuments: string[];
  evaluationCriteria: string[];
  methodologyRef?: string;
  isActive: boolean;
  // Computed by the backend for the signed-in company.
  isRecommended?: boolean;
  myAssignment?: { id: string; status: AssignmentStatus } | null;
}

export interface Assignment {
  _id: string;
  company: string;
  challenge: Pick<Challenge, '_id' | 'code' | 'title' | 'category' | 'difficulty' | 'expectedDurationDays'>;
  status: AssignmentStatus;
  isOpen: boolean;
  startedAt: string;
  createdAt: string;
  targetStandard?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AssignmentSummary {
  availableChallenges: number;
  totalAssignments: number;
  inProgress: number;
  submitted: number;
  changesRequested: number;
  unclear: number;
  cleared: number;
  rejected: number;
}