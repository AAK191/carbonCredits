import mongoose from 'mongoose';
import { SECTORS, CHALLENGE_CATEGORIES, DIFFICULTIES } from '../config/constants.js';

const measurementSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    unit: { type: String, required: true },
    phase: { type: String, enum: ['BASELINE', 'CURRENT'], required: true },
  },
  { _id: false }
);

const challengeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    objective: { type: String, required: true, trim: true, maxlength: 500 },
    category: { type: String, enum: CHALLENGE_CATEGORIES, required: true },
    applicableSectors: {
      type: [{ type: String, enum: SECTORS }],
      validate: {
        validator: (value) => value.length > 0,
        message: 'At least one sector is required',
      },
    },
    difficulty: { type: String, enum: DIFFICULTIES, required: true },
    expectedDurationDays: { type: Number, required: true, min: 1, max: 730 },
    implementationSteps: { type: [String], default: [] },
    requiredMeasurements: { type: [measurementSchema], default: [] },
    requiredDocuments: { type: [String], default: [] },
    evaluationCriteria: { type: [String], default: [] },
    methodologyRef: { type: String, trim: true, maxlength: 200, default: '' },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

challengeSchema.index({ applicableSectors: 1, isActive: 1 });
challengeSchema.index({ category: 1, isActive: 1 });

export const Challenge = mongoose.model('Challenge', challengeSchema);