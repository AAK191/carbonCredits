import mongoose from 'mongoose';
import { ASSIGNMENT_STATUSES, TARGET_STANDARDS } from '../config/constants.js';

const assignmentSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge', required: true },
    status: { type: String, enum: ASSIGNMENT_STATUSES, default: 'IN_PROGRESS' },
    // The methodology or standard the project intends to be verified against.
    // Chosen by the factory, confirmed by the VVB during audit.
    targetStandard: { type: String, enum: TARGET_STANDARDS, default: 'UNDECIDED' },
    // isOpen is true while the assignment is active. Only open assignments block
    // a new one for the same challenge. Cleared or rejected work can be restarted.
    isOpen: { type: Boolean, default: true },
    startedAt: { type: Date, default: Date.now },
    closedAt: { type: Date },
  },
  { timestamps: true }
);

// Enforced by MongoDB, so two simultaneous "Start" clicks cannot both succeed.
assignmentSchema.index(
  { company: 1, challenge: 1 },
  { unique: true, partialFilterExpression: { isOpen: true } }
);
assignmentSchema.index({ company: 1, status: 1 });

export const ChallengeAssignment = mongoose.model('ChallengeAssignment', assignmentSchema);