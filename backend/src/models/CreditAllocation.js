import mongoose from 'mongoose';
import { ALLOCATION_STATUSES } from '../config/constants.js';

const creditAllocationSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EligibilityAssessment',
      required: true,
      unique: true, // one allocation per assessment
    },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'ChallengeAssignment', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },

    estimatedTco2e: { type: Number, required: true, min: 0 },
    simulatedQuantity: { type: Number, required: true, min: 0.0001 },
    unit: { type: String, default: 'tCO2e (simulated)' },

    // Hard-wired. The service layer also refuses any request that tries to set it.
    isOfficiallyIssued: {
      type: Boolean,
      default: false,
      immutable: true,
      validate: { validator: (value) => value === false, message: 'Allocations can never be officially issued' },
    },

    status: { type: String, enum: ALLOCATION_STATUSES, default: 'DEMO_APPROVED' },
    label: {
      type: String,
      default: 'SIMULATED CARBON CREDITS — NOT OFFICIALLY ISSUED',
      immutable: true,
    },

    allocatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    allocatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const CreditAllocation = mongoose.model('CreditAllocation', creditAllocationSchema);