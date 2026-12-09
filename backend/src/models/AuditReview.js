import mongoose from 'mongoose';
import { REVIEW_DECISIONS, REVIEW_CHECKLIST_KEYS, INTEGRITY_RESULTS } from '../config/constants.js';

const checklistSchema = new mongoose.Schema(
  Object.fromEntries(REVIEW_CHECKLIST_KEYS.map((key) => [key, { type: Boolean, default: false }])),
  { _id: false }
);

const integritySchema = new mongoose.Schema(
  {
    evidenceId: { type: String, required: true },
    documentType: { type: String },
    version: { type: Number },
    storedHash: { type: String },
    computedHash: { type: String, default: null },
    result: { type: String, enum: INTEGRITY_RESULTS },
    checkedAt: { type: String },
  },
  { _id: false }
);

const auditReviewSchema = new mongoose.Schema(
  {
    submission: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true, unique: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'ChallengeAssignment', required: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    auditor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    cycle: { type: Number, required: true, min: 1 },
    startedAt: { type: Date, default: Date.now },
    decision: { type: String, enum: REVIEW_DECISIONS, default: null },
    comment: { type: String, trim: true, maxlength: 2000, default: '' },
    checklist: { type: checklistSchema, default: () => ({}) },
    integritySnapshot: { type: [integritySchema], default: [] },
    decidedAt: { type: Date },
  },
  { timestamps: true }
);

auditReviewSchema.index({ assignment: 1, cycle: 1 });

export const AuditReview = mongoose.model('AuditReview', auditReviewSchema);