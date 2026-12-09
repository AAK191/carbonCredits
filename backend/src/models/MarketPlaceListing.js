import mongoose from 'mongoose';
import { LISTING_STATUSES, SECTORS, CHALLENGE_CATEGORIES } from '../config/constants.js';

const listingSchema = new mongoose.Schema(
  {
    allocation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CreditAllocation',
      required: true,
      unique: true, // one listing per allocation
    },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'ChallengeAssignment', required: true },

    // Snapshots taken at listing time. Registration numbers, addresses and contacts are never copied in.
    projectName: { type: String, required: true, trim: true, maxlength: 160 },
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    sector: { type: String, enum: SECTORS, required: true, index: true },
    state: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true },
    challenge: {
      code: { type: String, required: true },
      title: { type: String, required: true },
      category: { type: String, enum: CHALLENGE_CATEGORIES, required: true },
      objective: { type: String, default: '' },
    },

    estimatedTco2e: { type: Number, required: true, min: 0 },
    totalUnits: { type: Number, required: true, min: 1, validate: Number.isInteger },
    availableUnits: { type: Number, required: true, min: 0, validate: Number.isInteger },

    // Demonstration price per tCO2e in INR. Not a market price.
    indicativePricePerUnit: { type: Number, required: true, min: 0 },

    status: { type: String, enum: LISTING_STATUSES, default: 'ACTIVE', index: true },

    evidence: {
      integrityPassed: { type: Boolean, required: true },
      documentCount: { type: Number, required: true, min: 0 },
    },

    // Standard and registry details. These describe the project, not a completed issuance.
    standard: { type: String, default: 'UNDECIDED' },
    verifiedBy: { type: String, trim: true, maxlength: 160, default: '' }, // VVB organization name
    registrySerial: { type: String, trim: true, maxlength: 120, default: '' }, // set only after registry issuance
    evidenceAuditTrail: { type: Boolean, default: false },

    isOfficiallyIssued: {
      type: Boolean,
      default: false,
      immutable: true,
      validate: { validator: (value) => value === false, message: 'Listings can never be officially issued' },
    },
    label: {
      type: String,
      default: 'SIMULATED CARBON CREDITS — NOT OFFICIALLY ISSUED',
      immutable: true,
    },

    listedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    listedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

listingSchema.index({ status: 1, sector: 1, state: 1 });
listingSchema.index({ status: 1, indicativePricePerUnit: 1 });

export const MarketplaceListing = mongoose.model('MarketplaceListing', listingSchema);