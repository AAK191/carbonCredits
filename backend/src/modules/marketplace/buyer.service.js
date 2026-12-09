import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { BuyerProfile } from '../../models/BuyerProfile.js';
import { MarketplaceListing } from '../../models/MarketplaceListing.js';
import { Transaction } from '../../models/Transaction.js';
import { CREDIT_UNIT_SCALE } from '../../config/constants.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/pagination.js';
import { fromUnits, toUnits } from '../../utils/credits.js';
import { appendAuditEvent } from '../audit/audit.service.js';
import { PUBLIC_STATUSES, toPublicListing } from './marketplace.service.js';
import { notify, notifyCompany } from '../notifications/notification.service.js';

const toMoney = (value) => Math.round(value * 100) / 100;

const makeReceiptNumber = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `CBI-DEMO-${date}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

export const toTransactionView = (t) => ({
  _id: t._id,
  receiptNumber: t.receiptNumber,
  quantity: fromUnits(t.quantityUnits),
  pricePerUnit: t.pricePerUnit,
  totalAmount: t.totalAmount,
  listingSnapshot: t.listingSnapshot,
  simulated: t.simulated,
  label: t.label,
  createdAt: t.createdAt,
});

// Purchase flow:
// 1. Read the listing inside the transaction.
// 2. Decrement availableUnits only if enough remain at write time. The filter makes this atomic.
// 3. Record the transaction in the same unit of work, so the decrement and the record commit together.
// Two buyers racing for the last units cannot both succeed: one write matches, the other matches nothing.
export const purchaseCredits = async (buyer, listingId, quantity) => {
  const units = toUnits(quantity);
  let result = null;
    let listingCompany = null;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const listing = await MarketplaceListing.findById(listingId).session(session).lean();
      if (!listing || listing.status === 'WITHDRAWN') throw new ApiError(404, 'Listing not found');
      if (listing.status !== 'ACTIVE') {
              listingCompany = listing.company;
        throw new ApiError(409, 'This listing is not available for purchase');
      }

      const updated = await MarketplaceListing.findOneAndUpdate(
        { _id: listing._id, status: 'ACTIVE', availableUnits: { $gte: units } },
        { $inc: { availableUnits: -units } },
        { new: true, session }
      ).lean();

      if (!updated) {
        const current = await MarketplaceListing.findById(listing._id).session(session).lean();
        const remaining = current ? fromUnits(current.availableUnits) : 0;
        throw new ApiError(409, `Only ${remaining} tCO2e remain available`);
      }

      if (updated.availableUnits === 0) {
        await MarketplaceListing.updateOne(
          { _id: listing._id, availableUnits: 0 },
          { status: 'SOLD_OUT' },
          { session }
        );
      }

      const totalAmount = toMoney(fromUnits(units) * listing.indicativePricePerUnit);

      const [transaction] = await Transaction.create(
        [
          {
            receiptNumber: makeReceiptNumber(),
            listing: listing._id,
            buyer: buyer._id,
            company: listing.company,
            quantityUnits: units,
            pricePerUnit: listing.indicativePricePerUnit,
            totalAmount,
            listingSnapshot: {
              projectName: listing.projectName,
              companyName: listing.companyName,
              challengeCode: listing.challenge.code,
              sector: listing.sector,
              state: listing.state,
            },
            buyerSnapshot: { name: buyer.name, email: buyer.email },
          },
        ],
        { session }
      );

      result = {
        transaction: toTransactionView(transaction.toObject()),
        remainingQuantity: fromUnits(updated.availableUnits),
      };
    });
  } finally {
    await session.endSession();
  }

  // Written after commit, so a rolled-back purchase never leaves an audit entry behind.
  await appendAuditEvent({
    entityType: 'TRANSACTION',
    entityId: result.transaction._id,
    action: 'SIMULATED_PURCHASE_COMPLETED',
    actorId: buyer._id,
    details: {
      listingId: String(listingId),
      quantityUnits: units,
      totalAmount: result.transaction.totalAmount,
      receiptNumber: result.transaction.receiptNumber,
      simulated: true,
    },
  });

    await notify({
    recipient: buyer._id,
    type: 'PURCHASE_RECORDED',
    title: 'Simulated purchase recorded',
    message: `Receipt ${result.transaction.receiptNumber} for ${result.transaction.quantity} tCO2e (simulated).`,
    link: '/buyer/transactions',
  });

  await notifyCompany(listingCompany, {
    type: 'CREDITS_PURCHASED',
    title: 'Simulated credits purchased',
    message: `${result.transaction.quantity} tCO2e of simulated credits was purchased from your listing.`,
    link: '/company/credits',
  });

  return result;
};

export const listTransactions = async (buyer, { page, limit }) => {
  const filter = { buyer: buyer._id };
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);
  return {
    transactions: items.map(toTransactionView),
    pagination: buildPagination({ page, limit, total }),
  };
};

// Another buyer's receipt returns 404, so receipt numbers cannot be probed.
export const getTransaction = async (buyer, id) => {
  const transaction = await Transaction.findOne({ _id: id, buyer: buyer._id }).lean();
  if (!transaction) throw new ApiError(404, 'Transaction not found');
  return toTransactionView(transaction);
};

export const getBuyerProfile = (buyer) => BuyerProfile.findOne({ user: buyer._id }).lean();

export const saveBuyerProfile = (buyer, data) =>
  BuyerProfile.findOneAndUpdate(
    { user: buyer._id },
    { ...data, user: buyer._id },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();

export const saveListing = async (buyer, listingId) => {
  const exists = await MarketplaceListing.exists({
    _id: listingId,
    status: { $in: PUBLIC_STATUSES },
  });
  if (!exists) throw new ApiError(404, 'Listing not found');

  await BuyerProfile.updateOne(
    { user: buyer._id },
    { $addToSet: { savedListings: listingId } },
    { upsert: true }
  );
};

export const unsaveListing = (buyer, listingId) =>
  BuyerProfile.updateOne({ user: buyer._id }, { $pull: { savedListings: listingId } });

export const listSavedListings = async (buyer) => {
  const profile = await BuyerProfile.findOne({ user: buyer._id }).select('savedListings').lean();
  const ids = profile?.savedListings ?? [];
  if (ids.length === 0) return [];

  const listings = await MarketplaceListing.find({
    _id: { $in: ids },
    status: { $in: PUBLIC_STATUSES },
  }).lean();

  return listings.map(toPublicListing);
};