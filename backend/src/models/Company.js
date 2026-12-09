import mongoose from 'mongoose';
import { SECTORS, COMPANY_SIZES } from '../config/constants.js';

const companySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    officialEmail: { type: String, required: true, trim: true, lowercase: true },
    sector: { type: String, enum: SECTORS, required: true, index: true },
    companySize: { type: String, enum: COMPANY_SIZES, required: true },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    district: { type: String, required: true, trim: true, maxlength: 80 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    contactPerson: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

export const Company = mongoose.model('Company', companySchema);