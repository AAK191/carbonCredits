import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import companyRoutes from '../modules/companies/company.routes.js';
import challengeRoutes from '../modules/challenges/challenge.routes.js';
import assignmentRoutes from '../modules/assignments/assignment.routes.js';
import submissionRoutes from '../modules/submissions/submission.routes.js';
import evidenceRoutes from '../modules/evidence/evidence.routes.js';
import emissionFactorRoutes from '../modules/calculations/emissionFactor.routes.js';
import auditorRoutes from '../modules/auditors/auditor.routes.js';
import auditorAdminRoutes from '../modules/auditors/auditorAdmin.routes.js';
import reviewRoutes from '../modules/reviews/review.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import auditRoutes from '../modules/audit/audit.routes.js';
import creditRoutes from '../modules/credits/credit.routes.js';
import marketplaceRoutes from '../modules/marketplace/marketplace.routes.js';
import notificationRoutes from '../modules/notifications/notification.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/companies', companyRoutes);
router.use('/challenges', challengeRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/submissions', submissionRoutes);
router.use('/evidence', evidenceRoutes);
router.use('/emission-factors', emissionFactorRoutes);
router.use('/auditors', auditorRoutes);
router.use('/reviews', reviewRoutes);
router.use('/admin', auditorAdminRoutes);
router.use('/admin', adminRoutes);
router.use('/audit', auditRoutes);
router.use('/credits', creditRoutes);
router.use('/marketplace', marketplaceRoutes);
router.use('/notifications', notificationRoutes);

export default router;