import mongoose from 'mongoose';
import { ORGANIZATION_TYPES } from '../config/constants.js';

const buyerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    organization: { type: String, trim: true, maxlength: 160, default: '' },
    organizationType: { type: String, enum: ORGANIZATION_TYPES, default: 'OTHER' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    contactPerson: { type: String, trim: true, maxlength: 120, default: '' },
    savedListings: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MarketplaceListing' }],
      default: [],
    },
  },
  { timestamps: true }
);

export const BuyerProfile = mongoose.model('BuyerProfile', buyerProfileSchema);