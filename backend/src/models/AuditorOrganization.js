import mongoose from 'mongoose';
import { MVP_STANDARDS } from '../config/constants.js';

const auditorOrganizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 160 },

    // Email domains whose addresses may receive an invitation, for example "@veera.org".
    allowedDomains: {
      type: [String],
      validate: {
        validator: (domains) => domains.length > 0,
        message: 'At least one allowed domain is required',
      },
    },

    contractReferenceId: { type: String, required: true, trim: true, maxlength: 80 },
    contractExpiresAt: { type: Date, required: true },

    // Set to false to suspend every auditor from this organization at once.
    isActive: { type: Boolean, default: true, index: true },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // The standards this VVB is accredited to verify. An auditor from this VVB
    // can only be assigned to projects whose target standard appears here.
    accreditedStandards: {
      type: [{ type: String, enum: MVP_STANDARDS }],
      default: [],
    },
  },
  { timestamps: true }
);

export const AuditorOrganization = mongoose.model('AuditorOrganization', auditorOrganizationSchema);