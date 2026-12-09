import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'auditor-security-test-secret-at-least-32-chars';
process.env.BCRYPT_ROUNDS = '10';
process.env.CLIENT_URL = 'http://localhost:5173';

const { MongoMemoryReplSet } = await import('mongodb-memory-server');
const replset = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.MONGODB_URI = replset.getUri();

const { default: mongoose } = await import('mongoose');
const { default: request } = await import('supertest');
const { default: bcrypt } = await import('bcryptjs');
const { default: app } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { AuditorOrganization } = await import('../src/models/AuditorOrganization.js');
const { AuditorInvite } = await import('../src/models/AuditorInvite.js');
const { AuditEvent } = await import('../src/models/AuditEvent.js');

const api = (path) => `/api/v1${path}`;
const ADMIN = { email: 'admin@test.local', password: 'Admin-Test-2026' };
const AUDITOR = {
  email: 'asha@veera.test',
  name: 'Asha Rao',
  accreditationId: 'VEERA-AUD-0042',
  password: 'Auditor-Test-2026',
};

let adminToken;
let organization;
let auditorToken;

const adminAuth = () => ({ Authorization: `Bearer ${adminToken}` });

before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  await User.create({
    name: 'Test Admin',
    email: ADMIN.email,
    passwordHash: await bcrypt.hash(ADMIN.password, 10),
    role: 'ADMIN',
  });
  const login = await request(app).post(api('/auth/login')).send(ADMIN);
  adminToken = login.body.data.token;

  organization = await AuditorOrganization.create({
    name: 'Veera Organisation',
    allowedDomains: ['@veera.test'],
    contractReferenceId: 'VEERA-2026-001',
    contractExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
  });
});

after(async () => {
  await mongoose.disconnect();
  await replset.stop();
});

test('public registration cannot create an auditor account', async () => {
  const res = await request(app)
    .post(api('/auth/register'))
    .send({ name: 'Fake Auditor', email: 'fake@test.local', password: 'Password123', role: 'AUDITOR' });
  assert.equal(res.status, 400);
});

test('an invitation must use the contracted email domain', async () => {
  const res = await request(app)
    .post(api('/admin/auditors/invite'))
    .set(adminAuth())
    .send({
      email: 'someone@gmail.com',
      name: 'Outsider',
      accreditationId: 'VEERA-AUD-9999',
      organizationId: String(organization._id),
    });
  assert.equal(res.status, 400);
});

test('an invited auditor activates once, then signs in', async () => {
  const invite = await request(app)
    .post(api('/admin/auditors/invite'))
    .set(adminAuth())
    .send({ ...AUDITOR, organizationId: String(organization._id) });
  assert.equal(invite.status, 201);

  const activationToken = new URL(invite.body.data.activationUrl).searchParams.get('token');
  assert.ok(activationToken && activationToken.length > 30);

  const accept = await request(app)
    .post(api('/auth/accept-auditor-invite'))
    .send({ token: activationToken, password: AUDITOR.password });
  assert.equal(accept.status, 201);
  assert.equal(accept.body.data.user.role, 'AUDITOR');

  // The same link must not work twice.
  const reuse = await request(app)
    .post(api('/auth/accept-auditor-invite'))
    .send({ token: activationToken, password: AUDITOR.password });
  assert.equal(reuse.status, 400);

  const login = await request(app)
    .post(api('/auth/login'))
    .send({ email: AUDITOR.email, password: AUDITOR.password });
  assert.equal(login.status, 200);
  auditorToken = login.body.data.token;
});

test('suspending a contracted organization blocks its auditors immediately', async () => {
  const suspend = await request(app)
    .patch(api(`/admin/auditor-organizations/${organization._id}`))
    .set(adminAuth())
    .send({ isActive: false, reason: 'Contract under review' });
  assert.equal(suspend.status, 200);

  const denied = await request(app)
    .post(api('/auth/login'))
    .send({ email: AUDITOR.email, password: AUDITOR.password });
  assert.equal(denied.status, 403);
  assert.match(denied.body.message, /suspended/i);

  // An existing session is also refused on its next request.
  const existing = await request(app)
    .get(api('/auth/me'))
    .set('Authorization', `Bearer ${auditorToken}`);
  assert.equal(existing.status, 403);

  const event = await AuditEvent.findOne({ action: 'LOGIN_DENIED' }).lean();
  assert.ok(event, 'login denial is recorded in the audit log');
  assert.equal(event.details.reason, 'ORGANIZATION_SUSPENDED');
});

test('an expired invitation cannot be activated', async () => {
  const token = 'x'.repeat(40);
  await AuditorInvite.create({
    email: 'late@veera.test',
    name: 'Late Auditor',
    accreditationId: 'VEERA-AUD-0777',
    organization: organization._id,
    tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
    expiresAt: new Date(Date.now() - 1000),
    invitedBy: new mongoose.Types.ObjectId(),
  });

  const res = await request(app)
    .post(api('/auth/accept-auditor-invite'))
    .send({ token, password: AUDITOR.password });
  assert.equal(res.status, 400);
});