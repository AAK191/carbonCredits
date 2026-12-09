import type { Sector } from '../types/company';
import type { AssignmentStatus, ChallengeCategory, Difficulty } from '../types/challenge';

export const SECTOR_LABELS: Record<Sector, string> = {
  SUGAR_MANUFACTURING: 'Sugar Manufacturing',
  FOUNDRY: 'Foundry',
  RICE_MILL: 'Rice Mill',
  GENERAL_MANUFACTURING: 'General Manufacturing',
  AGRICULTURE: 'Agriculture',
  BIOMASS_BIOCHAR: 'Biomass and Biochar',
};

export const SECTOR_OPTIONS = (Object.keys(SECTOR_LABELS) as Sector[]).map((value) => ({
  value,
  label: SECTOR_LABELS[value],
}));

export const COMPANY_SIZE_OPTIONS = [
  { value: 'MICRO', label: 'Micro' },
  { value: 'SMALL', label: 'Small' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LARGE', label: 'Large' },
];

export const CATEGORY_LABELS: Record<ChallengeCategory, string> = {
  ENERGY_EFFICIENCY: 'Energy Efficiency',
  RENEWABLE_ENERGY: 'Renewable Energy',
  AGRICULTURE: 'Agriculture',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};


export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  IN_PROGRESS: 'In progress',
  SUBMITTED: 'Submitted',
  CHANGES_REQUESTED: 'Changes requested',
  UNCLEAR: 'Unclear',
  CLEARED: 'Cleared',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Exited',
};
