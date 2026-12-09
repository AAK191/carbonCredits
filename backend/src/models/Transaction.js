import mongoose from 'mongoose';

const TRANSACTION_LABEL = 'SIMULATED TRANSACTION — NO REAL PAYMENT OR CREDIT TRANSFER';

const transactionSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'MarketplaceListing', required: true, index: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },

    quantityUnits: { type: Number, required: true, min: 1, validate: Number.isInteger },
    pricePerUnit: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },

    // Copied at purchase time so the receipt stays accurate if the listing changes later.
    listingSnapshot: {
      projectName: String,
      companyName: String,
      challengeCode: String,
      sector: String,
      state: String,
    },
    buyerSnapshot: { name: String, email: String },

    simulated: { type: Boolean, default: true, immutable: true },
    label: { type: String, default: TRANSACTION_LABEL, immutable: true },
  },
  { timestamps: true }
);

// Append-only, matching the audit log.
const rejectChange = function () {
  throw new Error('Transactions are append-only and cannot be modified or deleted');
};

transactionSchema.pre(
  [
    'updateOne',
    'updateMany',
    'findOneAndUpdate',
    'replaceOne',
    'deleteOne',
    'deleteMany',
    'findOneAndDelete',
  ],
  rejectChange
);

transactionSchema.pre('save', function () {
  if (!this.isNew) {
    throw new Error('Transactions are append-only and cannot be modified');
  }
});

export const Transaction = mongoose.model('Transaction', transactionSchema);