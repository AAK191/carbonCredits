import { Router } from 'express';
import * as controller from './marketplace.controller.js';
import {
  browseQuerySchema,
  createListingSchema,
  updateListingSchema,
  purchaseSchema,
  pagingQuerySchema,
  buyerProfileSchema,
} from './marketplace.validation.js';
import { validate, validateQuery } from '../../middleware/validate.middleware.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';

const router = Router();

// Public browsing. No sign-in needed. Declared before "/listings/:id" so "filters" is not read as an id.
router.get('/listings', validateQuery(browseQuerySchema), controller.browse);
router.get('/listings/filters', controller.filters);
router.get('/listings/:id', controller.detail);

// Buyer routes
const buyerOnly = [authenticate, authorize('BUYER')];

router.post('/listings/:id/purchase', ...buyerOnly, validate(purchaseSchema), controller.purchase);
router.get('/transactions/me', ...buyerOnly, validateQuery(pagingQuerySchema), controller.myTransactions);
router.get('/transactions/:id', ...buyerOnly, controller.transactionDetail);

router.get('/buyer/profile', ...buyerOnly, controller.getProfile);
router.put('/buyer/profile', ...buyerOnly, validate(buyerProfileSchema), controller.saveProfile);

router.get('/saved', ...buyerOnly, controller.savedList);
router.post('/saved/:id', ...buyerOnly, controller.saveOne);
router.delete('/saved/:id', ...buyerOnly, controller.unsaveOne);

// Admin listing management
const adminOnly = [authenticate, authorize('ADMIN')];

router.post('/admin/listings', ...adminOnly, validate(createListingSchema), controller.adminCreate);
router.get('/admin/listings', ...adminOnly, controller.adminList);
router.patch('/admin/listings/:id', ...adminOnly, validate(updateListingSchema), controller.adminUpdate);

export default router;