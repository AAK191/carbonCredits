import mongoose from 'mongoose';
import { SUBMISSION_STATUSES } from '../config/constants.js';

const entrySchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    phase: { type: String, enum: ['BASELINE', 'CURRENT'], required: true },
    value: { type: Number, min: 0 },
    periodStart: { type: String }, // YYYY-MM-DD
    periodEnd: { type: String },
  },
  { _id: false }
);

const submissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChallengeAssignment',
      required: true,
      index: true,
    },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    cycle: { type: Number, default: 1, min: 1 },
    status: { type: String, enum: SUBMISSION_STATUSES, default: 'DRAFT' },
    measurements: { type: [entrySchema], default: [] },
    calculation: { type: mongoose.Schema.Types.Mixed, default: null },
    submittedAt: { type: Date },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Set by an administrator. Only the assigned auditor can see this submission in their queue.
    auditor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    assignedAt: { type: Date },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

submissionSchema.index({ assignment: 1, cycle: 1 }, { unique: true });

export const Submission = mongoose.model('Submission', submissionSchema);