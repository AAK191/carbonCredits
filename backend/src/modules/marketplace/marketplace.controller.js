import * as market from './marketplace.service.js';
import * as buyer from './buyer.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

// Public browsing
export const browse = asyncHandler(async (req, res) => {
  const data = await market.browseListings(req.validatedQuery);
  sendSuccess(res, 200, 'Listings retrieved', data);
});

export const filters = asyncHandler(async (req, res) => {
  const states = await market.listStates();
  sendSuccess(res, 200, 'Filters retrieved', { states });
});

export const detail = asyncHandler(async (req, res) => {
  const listing = await market.getPublicListing(req.params.id);
  sendSuccess(res, 200, 'Listing retrieved', { listing });
});

// Buyer purchasing and history
export const purchase = asyncHandler(async (req, res) => {
  const data = await buyer.purchaseCredits(req.user, req.params.id, req.body.quantity);
  sendSuccess(res, 201, 'Simulated purchase recorded', data);
});

export const myTransactions = asyncHandler(async (req, res) => {
  const data = await buyer.listTransactions(req.user, req.validatedQuery);
  sendSuccess(res, 200, 'Transactions retrieved', data);
});

export const transactionDetail = asyncHandler(async (req, res) => {
  const transaction = await buyer.getTransaction(req.user, req.params.id);
  sendSuccess(res, 200, 'Transaction retrieved', { transaction });
});

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await buyer.getBuyerProfile(req.user);
  sendSuccess(res, 200, 'Buyer profile retrieved', { profile });
});

export const saveProfile = asyncHandler(async (req, res) => {
  const profile = await buyer.saveBuyerProfile(req.user, req.body);
  sendSuccess(res, 200, 'Buyer profile saved', { profile });
});

export const savedList = asyncHandler(async (req, res) => {
  const listings = await buyer.listSavedListings(req.user);
  sendSuccess(res, 200, 'Saved projects retrieved', { listings });
});

export const saveOne = asyncHandler(async (req, res) => {
  await buyer.saveListing(req.user, req.params.id);
  sendSuccess(res, 200, 'Project saved');
});

export const unsaveOne = asyncHandler(async (req, res) => {
  await buyer.unsaveListing(req.user, req.params.id);
  sendSuccess(res, 200, 'Project removed from saved');
});

// Admin listing management
export const adminCreate = asyncHandler(async (req, res) => {
  const listing = await market.createListing(req.user, req.body);
  sendSuccess(res, 201, 'Listing published', { listing });
});

export const adminList = asyncHandler(async (req, res) => {
  const listings = await market.listAllListings();
  sendSuccess(res, 200, 'Listings retrieved', { listings });
});

export const adminUpdate = asyncHandler(async (req, res) => {
  const listing = await market.updateListing(req.user, req.params.id, req.body);
  sendSuccess(res, 200, 'Listing updated', { listing });
});