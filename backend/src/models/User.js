import mongoose from 'mongoose';

export const ROLES = ['COMPANY', 'AUDITOR', 'BUYER', 'ADMIN'];
export const APPROVAL_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    approvalStatus: { type: String, enum: APPROVAL_STATUSES, default: 'APPROVED' },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    // Incremented on logout. Tokens carrying an older version are rejected.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);