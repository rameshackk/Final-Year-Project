import 'dotenv/config';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

import { prisma } from '../src/prisma.js';
import { SessionState, LedgerType } from '@prisma/client';

async function main() {
  console.log('🔍 Locating Admin and Ramesh users...');

  const admin = await prisma.user.findFirst({
    where: {
      OR: [
        { email: 'admin@skillswap.dev' },
        { role: 'ADMIN' },
      ],
    },
  });

  let ramesh = await prisma.user.findFirst({
    where: {
      OR: [
        { name: { contains: 'ramesh', mode: 'insensitive' } },
        { email: { contains: 'ramesh', mode: 'insensitive' } },
      ],
    },
  });

  if (!admin) {
    throw new Error('Admin user not found in database');
  }

  if (!ramesh) {
    console.log('Creating Ramesh user...');
    ramesh = await prisma.user.create({
      data: {
        email: 'rameshpec28@gmail.com',
        name: 'Ramesh',
        passwordHash: admin.passwordHash,
        creditBalance: 100,
        verificationTier: 2,
        trustScore: 85.0,
        status: 'ACTIVE',
        bio: 'Senior Software Engineer specializing in modern cloud architecture and React.',
      },
    });
  } else {
    // Ensure Ramesh has credits and active status
    if (ramesh.creditBalance < 10) {
      ramesh = await prisma.user.update({
        where: { id: ramesh.id },
        data: { creditBalance: 100, status: 'ACTIVE' },
      });
    }
  }

  console.log(`👤 Admin: ${admin.name} (${admin.id})`);
  console.log(`👤 Ramesh: ${ramesh.name} (${ramesh.id})`);

  // Find or create skill for Admin
  const skill = await prisma.skill.findFirst({
    where: { name: { contains: 'React', mode: 'insensitive' } },
  }) || (await prisma.skill.findFirst());

  if (!skill) {
    throw new Error('No skills found in database');
  }

  // Ensure Admin has a SkillOffer for this skill
  const offer = await prisma.skillOffer.upsert({
    where: {
      userId_skillId: {
        userId: admin.id,
        skillId: skill.id,
      },
    },
    update: {
      isActive: true,
      creditCost: 2,
    },
    create: {
      userId: admin.id,
      skillId: skill.id,
      headline: 'Advanced React 19 & Distributed Systems Architecture',
      description: 'Hands-on architectural guidance on scalable web apps and system design.',
      proficiency: 5,
      creditCost: 2,
      isVerified: true,
      isActive: true,
    },
  });

  console.log(`📚 Admin Offer: ${offer.headline} (${skill.name})`);

  // Create a Scheduled Session where Admin is Teacher, Ramesh is Learner
  const scheduledStart = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now
  const scheduledEnd = new Date(Date.now() + 3 * 60 * 60 * 1000);   // 3 hours from now

  const session = await prisma.session.create({
    data: {
      teacherId: admin.id,
      learnerId: ramesh.id,
      skillId: skill.id,
      state: SessionState.SCHEDULED,
      creditAmount: 2,
      scheduledStart,
      scheduledEnd,
      startedAt: null,
      endedAt: null,
      matchScore: 0.95,
    },
    include: {
      teacher: { select: { id: true, name: true, email: true } },
      learner: { select: { id: true, name: true, email: true } },
      skill: { select: { id: true, name: true } },
    },
  });

  // Lock 2 credits from Ramesh into Escrow ledger
  await prisma.ledgerEntry.create({
    data: {
      userId: ramesh.id,
      type: LedgerType.ESCROW_LOCK,
      amount: -2,
      balanceAfter: ramesh.creditBalance - 2,
      sessionId: session.id,
      memo: `Escrow lock: Scheduled peer session on ${skill.name} with ${admin.name}`,
    },
  });

  // Deduct 2 credits from Ramesh's available balance
  await prisma.user.update({
    where: { id: ramesh.id },
    data: { creditBalance: { decrement: 2 } },
  });

  console.log('\n🎉 SUCCESS! Created Live Peer Learning Session:');
  console.log({
    sessionId: session.id,
    teacher: `${session.teacher.name} (${session.teacher.email})`,
    learner: `${session.learner.name} (${session.learner.email})`,
    skill: session.skill.name,
    status: session.state,
    escrowLockedCredits: session.creditAmount,
    scheduledTime: `${scheduledStart.toLocaleString()} - ${scheduledEnd.toLocaleString()}`,
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
