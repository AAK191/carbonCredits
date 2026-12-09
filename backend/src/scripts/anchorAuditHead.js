import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { verifyChain, getHead } from '../modules/audit/audit.service.js';

// Verifies the audit chain and writes the head hash to a file.
// Copy the file somewhere outside the database. A full rewrite of the
// database would then no longer match the anchor.
const run = async () => {
  await mongoose.connect(env.MONGODB_URI);

  try {
    const chain = await verifyChain();
    const head = await getHead();
    const exportedAt = new Date().toISOString();

    const record = {
      exportedAt,
      chainValid: chain.valid,
      eventsChecked: chain.eventsChecked,
      head: head ? { sequence: head.sequence, hash: head.hash } : null,
      failure: chain.valid ? null : { brokenAt: chain.brokenAt, reason: chain.reason },
    };

    const dir = process.env.ANCHOR_DIR || path.resolve('anchors');
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `audit-anchor-${exportedAt.replace(/[:.]/g, '-')}.json`);
    await fs.writeFile(file, JSON.stringify(record, null, 2));

    console.log(`Anchor written: ${file}`);
    console.log(`Chain valid: ${chain.valid} (${chain.eventsChecked} events checked)`);

    if (!chain.valid) {
      console.error(`Chain verification FAILED at sequence ${chain.brokenAt}: ${chain.reason}`);
      process.exitCode = 1;
    }
  } finally {
    await mongoose.disconnect();
  }
};

run().catch(async (err) => {
  console.error('Anchor export failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});