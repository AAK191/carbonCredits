import mongoose from 'mongoose';

const auditorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

    // Display name, copied from the contracted organization at activation.
    // Kept as a string so the company conflict-of-interest check keeps working.
    organization: { type: String, trim: true, maxlength: 160, default: '' },
    auditorOrganization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AuditorOrganization',
      default: null,
      index: true,
    },

    // Set by the administrator during invitation. Auditors cannot edit it.
    accreditationId: { type: String, trim: true, maxlength: 60, unique: true, sparse: true },
    isVerified: { type: Boolean, default: false, index: true },
    verifiedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Editable by the auditor.
    specializations: { type: [String], default: [] },
    yearsOfExperience: { type: Number, min: 0, max: 60, default: 0 },
    location: { type: String, trim: true, maxlength: 120, default: '' },
  },
  { timestamps: true }
);

export const AuditorProfile = mongoose.model('AuditorProfile', auditorProfileSchema);