export const SECTOR_VALUES = [
  'SUGAR_MANUFACTURING',
  'FOUNDRY',
  'RICE_MILL',
  'GENERAL_MANUFACTURING',
  'AGRICULTURE',
  'BIOMASS_BIOCHAR',
] as const;

export type Sector = (typeof SECTOR_VALUES)[number];

export const COMPANY_SIZE_VALUES = ['MICRO', 'SMALL', 'MEDIUM', 'LARGE'] as const;
export type CompanySize = (typeof COMPANY_SIZE_VALUES)[number];

export interface CompanyFormValues {
  companyName: string;
  officialEmail: string;
  sector: Sector;
  companySize: CompanySize;
  registrationNumber: string;
  state: string;
  district: string;
  address: string;
  contactPerson: string;
  phone: string;
  description: string;
}

export interface CompanyProfile extends CompanyFormValues {
  _id: string;
  owner: string;
}