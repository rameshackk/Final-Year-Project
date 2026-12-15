/**
 * Seeds an empty database (base users + 40 demo teachers). Safe to run on every
 * deploy: it does nothing when users already exist. Used by scripts/vercel-build.mjs
 * when the Vercel env var SEED_ON_BUILD=1.
 */
import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const users = await prisma.user.count();
await prisma.$disconnect();
if (users > 0) {
  console.log(`[bootstrap] ${users} users found, skipping seed.`);
} else {
  console.log('[bootstrap] empty database, seeding demo data...');
  execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
  execSync('npx tsx prisma/seed-demo.ts', { stdio: 'inherit' });
}
