import mongoose from 'mongoose';
import { INVITE_STATUSES } from '../config/constants.js';

const auditorInviteSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    accreditationId: { type: String, required: true, trim: true, maxlength: 60 },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AuditorOrganization',
      required: true,
    },

    // Only a hash of the token is stored. A database leak does not expose usable links.
    tokenHash: { type: String, required: true, unique: true, match: /^[a-f0-9]{64}$/ },

    status: { type: String, enum: INVITE_STATUSES, default: 'PENDING' },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

auditorInviteSchema.index({ email: 1, status: 1 });

export const AuditorInvite = mongoose.model('AuditorInvite', auditorInviteSchema);