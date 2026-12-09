import mongoose from 'mongoose';
import { ELIGIBILITY_STATUSES } from '../config/constants.js';

const eligibilityAssessmentSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChallengeAssignment',
      required: true,
      unique: true, // one assessment per cleared challenge
    },
    submission: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    review: { type: mongoose.Schema.Types.ObjectId, ref: 'AuditReview', required: true },

    status: { type: String, enum: ELIGIBILITY_STATUSES, required: true },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },

    // Snapshot taken at assessment time. Not recalculated afterwards.
    snapshot: {
      estimatedTco2e: { type: Number, default: null },
      reductionPercent: { type: Number, default: null },
      avoidedElectricityKwh: { type: Number, default: null },
      emissionFactor: { type: mongoose.Schema.Types.Mixed, default: null },
      calculationStatus: { type: String },
      integrityPassed: { type: Boolean, required: true },
      evidenceCount: { type: Number, required: true },
    },

    assessedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const EligibilityAssessment = mongoose.model('EligibilityAssessment', eligibilityAssessmentSchema);