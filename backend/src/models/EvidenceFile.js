import mongoose from 'mongoose';
import { EVIDENCE_STATUSES } from '../config/constants.js';

const evidenceSchema = new mongoose.Schema(
  {
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
      index: true,
    },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'ChallengeAssignment', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    documentType: { type: String, required: true, trim: true, maxlength: 200 },
    originalName: { type: String, required: true, maxlength: 255 },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 1 },
    sha256: { type: String, required: true, match: /^[a-f0-9]{64}$/ },

    // Versions are counted per assignment, so evidence carries across review cycles.
    version: { type: Number, required: true, min: 1 },
    supersedes: { type: mongoose.Schema.Types.ObjectId, ref: 'EvidenceFile', default: null },
    status: { type: String, enum: EVIDENCE_STATUSES, default: 'ACTIVE' },

    // Internal storage reference. Removed from API responses by the service layer.
    storage: {
      provider: { type: String, default: 'cloudinary' },
      publicId: { type: String, required: true },
      resourceType: { type: String, default: 'raw' },
    },

    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

evidenceSchema.index({ assignment: 1, documentType: 1, version: 1 }, { unique: true });
evidenceSchema.index({ assignment: 1, documentType: 1, status: 1 });

export const EvidenceFile = mongoose.model('EvidenceFile', evidenceSchema);