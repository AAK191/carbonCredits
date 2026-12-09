import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

// Set environment variables before any application module loads.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration-test-secret-at-least-32-characters';
process.env.BCRYPT_ROUNDS = '10';
process.env.CLIENT_URL = 'http://localhost:5173';

const { MongoMemoryReplSet } = await import('mongodb-memory-server');
const replset = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.MONGODB_URI = replset.getUri();

const { default: mongoose } = await import('mongoose');
const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Challenge } = await import('../src/models/Challenge.js');
const { AuditEvent } = await import('../src/models/AuditEvent.js');
const { MarketplaceListing } = await import('../src/models/MarketplaceListing.js');
const { purchaseCredits } = await import('../src/modules/marketplace/buyer.service.js');
const { verifyChain } = await import('../src/modules/audit/audit.service.js');

const api = (path) => `/api/v1${path}`;
const PASSWORD = 'Password123';
let challenge;

const register = (body) => request(app).post(api('/auth/register')).send(body);

async function createCompany(label) {
  const email = `${label}@test.local`;
  const reg = await register({ name: label, email, password: PASSWORD, role: 'COMPANY' });
  const token = reg.body.data.token;

  await request(app)
    .put(api('/companies/me'))
    .set('Authorization', `Bearer ${token}`)
    .send({
      companyName: `${label} Industries`,
      officialEmail: email,
      sector: 'SUGAR_MANUFACTURING',
      companySize: 'SMALL',
      registrationNumber: `REG-${label.toUpperCase()}`,
      state: 'Karnataka',
      district: 'Belagavi',
      address: 'Test address line',
      contactPerson: 'Tester',
      phone: '9800000000',
      description: '',
    })
    .expect(200);

  return { token, email };
}

before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  challenge = await Challenge.create({
    code: 'EE-T01',
    title: 'Integration test challenge',
    description: 'A description long enough for the schema validation.',
    objective: 'Objective text for the test.',
    category: 'ENERGY_EFFICIENCY',
    applicableSectors: ['SUGAR_MANUFACTURING'],
    difficulty: 'EASY',
    expectedDurationDays: 30,
    implementationSteps: ['Step one'],
    requiredMeasurements: [],
    requiredDocuments: [],
    evaluationCriteria: ['Criterion one'],
    isActive: true,
  });
});

after(async () => {
  await mongoose.disconnect();
  await replset.stop();
});

test('public registration cannot create an ADMIN account', async () => {
  const res = await register({
    name: 'Mallory',
    email: 'mallory@test.local',
    password: PASSWORD,
    role: 'ADMIN',
  });
  assert.equal(res.status, 400);
});

test('login sets an httpOnly session cookie and writes need the CSRF header', async () => {
  await register({ name: 'Cookie User', email: 'cookie@test.local', password: PASSWORD, role: 'COMPANY' });

  const login = await request(app)
    .post(api('/auth/login'))
    .send({ email: 'cookie@test.local', password: PASSWORD });
  assert.equal(login.status, 200);

  const cookie = login.headers['set-cookie'].find((c) => c.startsWith('cb_session='));
  assert.ok(cookie, 'session cookie is set');
  assert.match(cookie, /HttpOnly/i);
  const sessionCookie = cookie.split(';')[0];

  const me = await request(app).get(api('/auth/me')).set('Cookie', sessionCookie);
  assert.equal(me.status, 200);

  const withoutHeader = await request(app)
    .patch(api('/auth/me'))
    .set('Cookie', sessionCookie)
    .send({ name: 'New Name' });
  assert.equal(withoutHeader.status, 403);

  const withHeader = await request(app)
    .patch(api('/auth/me'))
    .set('Cookie', sessionCookie)
    .set('X-CB-Request', '1')
    .send({ name: 'New Name' });
  assert.equal(withHeader.status, 200);
});

test('logout revokes tokens issued before it', async () => {
  await register({ name: 'Revoke User', email: 'revoke@test.local', password: PASSWORD, role: 'BUYER' });
  const login = await request(app)
    .post(api('/auth/login'))
    .send({ email: 'revoke@test.local', password: PASSWORD });
  const token = login.body.data.token;

  const logout = await request(app)
    .post(api('/auth/logout'))
    .set('Authorization', `Bearer ${token}`);
  assert.equal(logout.status, 200);

  const after = await request(app).get(api('/auth/me')).set('Authorization', `Bearer ${token}`);
  assert.equal(after.status, 401);
});

test('a company cannot read another company assignment', async () => {
  const alpha = await createCompany('alpha');
  const beta = await createCompany('beta');

  const start = await request(app)
    .post(api('/assignments'))
    .set('Authorization', `Bearer ${alpha.token}`)
    .send({ challengeId: String(challenge._id) });
  assert.equal(start.status, 201);
  const assignmentId = start.body.data.assignment._id;

  const ownerView = await request(app)
    .get(api(`/assignments/${assignmentId}`))
    .set('Authorization', `Bearer ${alpha.token}`);
  assert.equal(ownerView.status, 200);

  // 404 rather than 403, so the existence of other companies' records cannot be probed.
  const otherView = await request(app)
    .get(api(`/assignments/${assignmentId}`))
    .set('Authorization', `Bearer ${beta.token}`);
  assert.equal(otherView.status, 404);
});

test('starting a challenge twice returns the same open assignment', async () => {
  const gamma = await createCompany('gamma');
  const first = await request(app)
    .post(api('/assignments'))
    .set('Authorization', `Bearer ${gamma.token}`)
    .send({ challengeId: String(challenge._id) });
  assert.equal(first.status, 201);

  const second = await request(app)
    .post(api('/assignments'))
    .set('Authorization', `Bearer ${gamma.token}`)
    .send({ challengeId: String(challenge._id) });
  assert.equal(second.status, 201);
  assert.equal(second.body.data.assignment._id, first.body.data.assignment._id);
});

test('exiting a challenge frees it for a new start', async () => {
  const delta = await createCompany('delta');
  const started = await request(app)
    .post(api('/assignments'))
    .set('Authorization', `Bearer ${delta.token}`)
    .send({ challengeId: String(challenge._id) });
  const id = started.body.data.assignment._id;

  const exit = await request(app)
    .post(api(`/assignments/${id}/withdraw`))
    .set('Authorization', `Bearer ${delta.token}`)
    .set('X-CB-Request', '1');
  assert.equal(exit.status, 200);
  assert.equal(exit.body.data.assignment.status, 'WITHDRAWN');

  const restart = await request(app)
    .post(api('/assignments'))
    .set('Authorization', `Bearer ${delta.token}`)
    .send({ challengeId: String(challenge._id) });
  assert.equal(restart.status, 201);
  assert.notEqual(restart.body.data.assignment._id, id);
});

test('audit events cannot be updated or deleted, and the chain verifies', async () => {
  const first = await AuditEvent.findOne().sort({ sequence: 1 });
  assert.ok(first, 'audit events exist from earlier tests');

  await assert.rejects(() => AuditEvent.updateOne({ _id: first._id }, { action: 'TAMPERED' }));
  await assert.rejects(() => AuditEvent.deleteOne({ _id: first._id }));

  const result = await verifyChain();
  assert.equal(result.valid, true);
});

test('two simultaneous purchases cannot oversell the last units', async () => {
  const buyer = await User.create({
    name: 'Race Buyer',
    email: 'race-buyer@test.local',
    passwordHash: 'not-used-in-this-test',
    role: 'BUYER',
  });

  const listing = await MarketplaceListing.create({
    allocation: new mongoose.Types.ObjectId(),
    company: new mongoose.Types.ObjectId(),
    assignment: new mongoose.Types.ObjectId(),
    projectName: 'Race Project',
    companyName: 'Race Co',
    sector: 'SUGAR_MANUFACTURING',
    state: 'Karnataka',
    district: 'Belagavi',
    challenge: { code: 'EE-T01', title: 'Test', category: 'ENERGY_EFFICIENCY', objective: 'Test' },
    estimatedTco2e: 1,
    totalUnits: 1,
    availableUnits: 1,
    indicativePricePerUnit: 100,
    status: 'ACTIVE',
    evidence: { integrityPassed: true, documentCount: 1 },
    listedBy: new mongoose.Types.ObjectId(),
  });

  // 0.0001 tCO2e is one storage unit, the smallest purchase.
  const results = await Promise.allSettled([
    purchaseCredits(buyer, listing._id, 0.0001),
    purchaseCredits(buyer, listing._id, 0.0001),
  ]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');

  assert.equal(fulfilled.length, 1, 'exactly one purchase succeeds');
  assert.equal(rejected.length, 1, 'exactly one purchase is refused');
  assert.equal(rejected[0].reason.statusCode, 409);
});