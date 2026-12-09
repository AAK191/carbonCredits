import mongoose from 'mongoose';

const emissionFactorSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, uppercase: true, trim: true, index: true },
    value: { type: Number, required: true, min: 0 }, // outputUnit per inputUnit
    inputUnit: { type: String, required: true, default: 'kWh' },
    outputUnit: { type: String, required: true, default: 'tCO2e' },
    source: { type: String, required: true, trim: true, maxlength: 300 },
    validFrom: { type: Date, required: true },
    validTo: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

emissionFactorSchema.index({ key: 1, validFrom: -1 });

export const EmissionFactor = mongoose.model('EmissionFactor', emissionFactorSchema);