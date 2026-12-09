import { Router } from 'express';
import { z } from 'zod';
import { ASSIGNMENT_STATUSES } from '../../config/constants.js';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate, validateQuery } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { assignAuditor } from '../reviews/review.service.js';
import { getEligibilityReport } from '../reviews/assignment.eligibility.js';
import * as admin from './admin.service.js';

const router = Router();
router.use(authenticate, authorize('ADMIN'));

const paging = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
};

const companiesQuery = z.object({ search: z.string().trim().max(100).optional(), ...paging });
const usersQuery = z.object({
  role: z.enum(['BUYER', 'AUDITOR']),
  approvalStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  search: z.string().trim().max(100).optional(),
  ...paging,
});
const assignmentsQuery = z.object({ status: z.enum(ASSIGNMENT_STATUSES).optional(), ...paging });
const submissionsQuery = z.object({
  state: z.preprocess(
    (value) => (value === undefined || value === '' ? 'awaiting' : value),
    z.enum(['awaiting', 'in_review', 'decided', 'all'])
  ),
  ...paging,
});
const pagingQuery = z.object(paging);

const statusBody = z.object({ isActive: z.boolean() }).strict();
const approvalBody = z.object({ approvalStatus: z.enum(['APPROVED', 'REJECTED']) }).strict();
const assignBody = z
  .object({
    mode: z.enum(['manual', 'round_robin']).default('manual'),
    auditorId: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid auditor identifier').optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine((d) => d.mode === 'round_robin' || Boolean(d.auditorId), {
    message: 'Choose an auditor from the eligible list',
    path: ['auditorId'],
  });

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const summary = await admin.getDashboard();
    sendSuccess(res, 200, 'Dashboard retrieved', { summary });
  })
);

router.get(
  '/companies',
  validateQuery(companiesQuery),
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Companies retrieved', await admin.listCompanies(req.validatedQuery));
  })
);

router.get(
  '/users',
  validateQuery(usersQuery),
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Users retrieved', await admin.listUsers(req.validatedQuery));
  })
);

router.patch(
  '/users/:id/status',
  validate(statusBody),
  asyncHandler(async (req, res) => {
    const user = await admin.setUserActive(req.user, req.params.id, req.body.isActive);
    sendSuccess(res, 200, 'Account status updated', { user });
  })
);

router.patch(
  '/users/:id/approval',
  validate(approvalBody),
  asyncHandler(async (req, res) => {
    const user = await admin.setApproval(req.user, req.params.id, req.body.approvalStatus);
    sendSuccess(res, 200, 'Approval updated', { user });
  })
);

router.get(
  '/assignments',
  validateQuery(assignmentsQuery),
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Assignments retrieved', await admin.listAssignments(req.validatedQuery));
  })
);

router.get(
  '/submissions',
  validateQuery(submissionsQuery),
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Submissions retrieved', await admin.listSubmissions(req.validatedQuery));
  })
);

// Read-only list of who may be assigned, and who is excluded and why.
router.get(
  '/submissions/:submissionId/eligible-auditors',
  asyncHandler(async (req, res) => {
    const report = await getEligibilityReport(req.params.submissionId);
    sendSuccess(res, 200, 'Eligibility retrieved', report);
  })
);

router.post(
  '/submissions/:submissionId/assign-auditor',
  validate(assignBody),
  asyncHandler(async (req, res) => {
    const result = await assignAuditor(req.user, req.params.submissionId, req.body);
    sendSuccess(res, 200, 'Auditor assigned', result);
  })
);

router.get(
  '/transactions',
  validateQuery(pagingQuery),
  asyncHandler(async (req, res) => {
    sendSuccess(res, 200, 'Transactions retrieved', await admin.listTransactions(req.validatedQuery));
  })
);

export default router;