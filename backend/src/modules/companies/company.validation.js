import { z } from 'zod';
import { SECTORS, COMPANY_SIZES } from '../../config/constants.js';

export const companyProfileSchema = z.object({
  companyName: z.string().trim().min(2, 'Enter the company name').max(160),
  officialEmail: z.string().trim().toLowerCase().email('Enter a valid official email'),
  sector: z.enum(SECTORS, { error: 'Select a valid sector' }),
  companySize: z.enum(COMPANY_SIZES, { error: 'Select a valid company size' }),
  registrationNumber: z.string().trim().min(3, 'Enter the registration number').max(40),
  state: z.string().trim().min(2, 'Enter the state').max(80),
  district: z.string().trim().min(2, 'Enter the district').max(80),
  address: z.string().trim().min(5, 'Enter the address').max(300),
  contactPerson: z.string().trim().min(2, 'Enter the contact person').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, 'Enter a valid phone number (10 to 15 digits)'),
  description: z.string().trim().max(1000).default(''),
});