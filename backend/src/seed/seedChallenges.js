import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Challenge } from '../models/Challenge.js';
import { CHALLENGES } from './data/challenges.js';

// Upserts by challenge code, so the script can be re-run without creating duplicates.
const run = async () => {
  await mongoose.connect(env.MONGODB_URI);

  const operations = CHALLENGES.map((challenge) => ({
    updateOne: {
      filter: { code: challenge.code },
      update: { $set: challenge },
      upsert: true,
    },
  }));

  const result = await Challenge.bulkWrite(operations);
  console.log(
    `Challenges seeded: ${result.upsertedCount} created, ${result.modifiedCount} updated`
  );

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error('Challenge seeding failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});