/**
 * Seeds demo data on deploy. Safe to run on every deploy:
 * - empty database: base users + 40 demo teachers
 * - existing users but no demo teachers yet: only the 40 demo teachers (additive, never deletes)
 * - demo teachers already present: does nothing
 * Used by scripts/vercel-build.mjs when the Vercel env var SEED_ON_BUILD=1.
 */
import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const users = await prisma.user.count();
const demo = await prisma.user.count({ where: { email: { endsWith: '@demo.skillswap.dev' } } });
await prisma.$disconnect();
if (users === 0) {
  console.log('[bootstrap] empty database, seeding base + demo data...');
  execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
  execSync('npx tsx prisma/seed-demo.ts', { stdio: 'inherit' });
} else if (demo === 0) {
  console.log(`[bootstrap] ${users} users found, adding demo teachers...`);
  execSync('npx tsx prisma/seed-demo.ts', { stdio: 'inherit' });
} else {
  console.log(`[bootstrap] ${users} users (${demo} demo teachers) found, skipping seed.`);
}
