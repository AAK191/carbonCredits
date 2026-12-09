import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Company } from '../models/Company.js';
import { AuditorProfile } from '../models/AuditorProfile.js';
import { BuyerProfile } from '../models/BuyerProfile.js';
import { Challenge } from '../models/Challenge.js';
import { ChallengeAssignment } from '../models/ChallengeAssignment.js';
import { Submission } from '../models/Submission.js';
import { appendAuditEvent } from '../modules/audit/audit.service.js';

// Demo data is fictional. The script refuses to run against production unless overridden.
if (env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
  console.error('Refusing to seed demo data in production. Set ALLOW_DEMO_SEED=true to override.');
  process.exit(1);
}

const DEMO_DOMAIN = 'carbonbridge-demo.test';
const DEMO_PASSWORD =
  process.env.DEMO_PASSWORD || `Demo-${crypto.randomBytes(6).toString('hex')}1`;

const companyProfile = ({ companyName, sector, registrationNumber, district, contactPerson }) => ({
  companyName: `${companyName} (Demo)`,
  officialEmail: `records@${DEMO_DOMAIN}`,
  sector,
  companySize: 'MEDIUM',
  registrationNumber,
  state: 'Karnataka',
  district,
  address: 'Fictional demonstration address',
  contactPerson,
  phone: '9800000000',
  description: 'FICTIONAL demonstration organization. Not a real company.',
});

const COMPANIES = [
  {
    owner: { name: 'Demo Operations, ABC Sugar', email: `ops.sugar@${DEMO_DOMAIN}` },
    profile: companyProfile({
      companyName: 'ABC Sugar Industries',
      sector: 'SUGAR_MANUFACTURING',
      registrationNumber: 'KA-DEMO-SUG-001',
      district: 'Belagavi',
      contactPerson: 'Demo Contact A',
    }),
    challengeCode: 'EE-001',
    // A partially completed draft, so the workspace shows incomplete work.
    draft: [
      { key: 'electricityKwh', phase: 'BASELINE', value: 412000 },
      { key: 'productionQuantity', phase: 'BASELINE', value: 9800 },
      { key: 'reportingPeriod', phase: 'BASELINE', periodStart: '2025-11-01', periodEnd: '2026-01-31' },
      { key: 'electricityKwh', phase: 'CURRENT' },
    ],
  },
  {
    owner: { name: 'Demo Operations, Belgaum Foundry', email: `ops.foundry@${DEMO_DOMAIN}` },
    profile: companyProfile({
      companyName: 'Belgaum Foundry Works',
      sector: 'FOUNDRY',
      registrationNumber: 'KA-DEMO-FDY-001',
      district: 'Belagavi',
      contactPerson: 'Demo Contact B',
    }),
    challengeCode: 'EE-003',
  },
  {
    owner: { name: 'Demo Operations, GreenRice', email: `ops.rice@${DEMO_DOMAIN}` },
    profile: companyProfile({
      companyName: 'GreenRice Mills',
      sector: 'RICE_MILL',
      registrationNumber: 'KA-DEMO-RCE-001',
      district: 'Raichur',
      contactPerson: 'Demo Contact C',
    }),
    challengeCode: 'EE-005',
  },
  {
    owner: { name: 'Demo Operations, Karnataka Agro', email: `ops.agro@${DEMO_DOMAIN}` },
    profile: companyProfile({
      companyName: 'Karnataka Agro Solutions',
      sector: 'AGRICULTURE',
      registrationNumber: 'KA-DEMO-AGR-001',
      district: 'Dharwad',
      contactPerson: 'Demo Contact D',
    }),
    challengeCode: 'AG-001',
  },
];

const AUDITORS = [
  {
    name: 'Demo Auditor, Deccan',
    email: `auditor.deccan@${DEMO_DOMAIN}`,
    profile: {
      organization: 'Deccan Verification Services (Demo)',
      specializations: ['Energy audits', 'Boiler systems'],
      yearsOfExperience: 9,
      location: 'Hubballi, Karnataka',
      credentials: 'Demonstration credential, not a real certification',
    },
  },
  {
    name: 'Demo Auditor, Western Ghats',
    email: `auditor.wghats@${DEMO_DOMAIN}`,
    profile: {
      organization: 'Western Ghats Assurance Partners (Demo)',
      specializations: ['Agricultural biomass', 'Rice mill operations'],
      yearsOfExperience: 6,
      location: 'Pune, Maharashtra',
      credentials: 'Demonstration credential, not a real certification',
    },
  },
];

const BUYERS = [
  {
    name: 'Demo Buyer, Green Fund',
    email: `buyer.greenfund@${DEMO_DOMAIN}`,
    profile: {
      organization: 'Green Fund Trust (Demo)',
      organizationType: 'NGO',
      location: 'Pune, Maharashtra',
      contactPerson: 'Demo Contact',
    },
  },
  {
    name: 'Demo Buyer, Lotus',
    email: `buyer.lotus@${DEMO_DOMAIN}`,
    profile: {
      organization: 'Lotus Carbon Partners (Demo)',
      organizationType: 'CORPORATE',
      location: 'Bengaluru, Karnataka',
      contactPerson: 'Demo Contact',
    },
  },
  {
    name: 'Demo Buyer, State Office',
    email: `buyer.state@${DEMO_DOMAIN}`,
    profile: {
      organization: 'Bharat Clean Energy Office (Demo)',
      organizationType: 'GOVERNMENT',
      location: 'New Delhi',
      contactPerson: 'Demo Contact',
    },
  },
];

const run = async () => {
  await mongoose.connect(env.MONGODB_URI);

  try {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, env.BCRYPT_ROUNDS);
    const created = [];
    const existing = [];
    const accountEmails = [];

    const ensureUser = async ({ name, email, role, approvalStatus = 'APPROVED' }) => {
      accountEmails.push({ role, email });
      const found = await User.findOne({ email });
      if (found) {
        existing.push(email);
        return found;
      }
      const user = await User.create({ name, email, role, approvalStatus, passwordHash });
      created.push(email);
      await appendAuditEvent({
        entityType: 'USER',
        entityId: user._id,
        action: 'DEMO_ACCOUNT_SEEDED',
        actorId: null,
        details: { role, demo: true },
      });
      return user;
    };

    for (const entry of COMPANIES) {
      const owner = await ensureUser({ name: entry.owner.name, email: entry.owner.email, role: 'COMPANY' });

      let company = await Company.findOne({ owner: owner._id });
      if (!company) company = await Company.create({ owner: owner._id, ...entry.profile });

      const challenge = await Challenge.findOne({ code: entry.challengeCode });
      if (!challenge) {
        throw new Error(`Challenge ${entry.challengeCode} is missing. Run npm run seed:challenges first.`);
      }

      const openAssignment = await ChallengeAssignment.findOne({
        company: company._id,
        challenge: challenge._id,
        isOpen: true,
      });
      if (openAssignment) continue;

      const assignment = await ChallengeAssignment.create({
        company: company._id,
        challenge: challenge._id,
      });

      await appendAuditEvent({
        entityType: 'ASSIGNMENT',
        entityId: assignment._id,
        action: 'CHALLENGE_SELECTED',
        actorId: null,
        details: { challengeCode: challenge.code, companyId: String(company._id), demo: true },
      });

      if (entry.draft) {
        const submission = await Submission.create({
          assignment: assignment._id,
          company: company._id,
          cycle: 1,
          status: 'DRAFT',
          measurements: entry.draft,
        });
        await appendAuditEvent({
          entityType: 'SUBMISSION',
          entityId: submission._id,
          action: 'SUBMISSION_CREATED',
          actorId: null,
          details: { cycle: 1, assignmentId: String(assignment._id), demo: true },
        });
      }
    }

    for (const entry of AUDITORS) {
      const user = await ensureUser({ ...entry, role: 'AUDITOR' });
      if (!(await AuditorProfile.exists({ user: user._id }))) {
        await AuditorProfile.create({ user: user._id, ...entry.profile });
      }
    }

    for (const entry of BUYERS) {
      const user = await ensureUser({ ...entry, role: 'BUYER' });
      if (!(await BuyerProfile.exists({ user: user._id }))) {
        await BuyerProfile.create({ user: user._id, ...entry.profile });
      }
    }

    console.log('\nDemo data ready. Every record is fictional and labelled as demonstration data.');
    console.log(`Accounts created: ${created.length}. Already present: ${existing.length}.`);
    console.log(`\nDemo password for newly created accounts: ${DEMO_PASSWORD}`);
    console.log('Existing accounts keep the password they were created with. Set DEMO_PASSWORD to reuse one value.\n');
    for (const { role, email } of accountEmails) {
      console.log(`  ${role.padEnd(8)} ${email}`);
    }
    console.log('\nThe admin account is created separately with npm run seed:admin.');
    console.log('Evidence files are not seeded. Real uploads need Cloudinary and are created in the app.');
  } finally {
    await mongoose.disconnect();
  }
};

run().catch(async (err) => {
  console.error('Demo seeding failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});