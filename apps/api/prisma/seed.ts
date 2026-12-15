import 'dotenv/config';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

import { PrismaClient, Role, UserStatus, LedgerType, VerifyMethod } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting SkillSwap database seed...');

  // 1. Seed Skills catalogue
  const skillsData = [
    { name: 'React & TypeScript', category: 'Frontend Web', description: 'Modern frontend development with typed React and Vite.' },
    { name: 'Python & FastAPI', category: 'Backend & AI', description: 'High-performance async REST APIs and microservices.' },
    { name: 'Docker & Kubernetes', category: 'DevOps & Cloud', description: 'Containerization, cluster management and CI/CD pipelines.' },
    { name: 'PostgreSQL & pgvector', category: 'Database & Data', description: 'Relational data modeling, indexing, and vector similarity search.' },
    { name: 'System Design & Architecture', category: 'Engineering', description: 'Scalable distributed system patterns and transactional integrity.' },
    { name: 'UI/UX & Design Systems', category: 'Design', description: 'Accessible typography, design tokens, and Radix/Tailwind components.' },
  ];

  const skills: Record<string, any> = {};
  for (const s of skillsData) {
    const skill = await prisma.skill.upsert({
      where: { name: s.name },
      update: {},
      create: s,
    });
    skills[s.name] = skill;
  }
  console.log(`✅ Seeded ${Object.keys(skills).length} skills.`);

  const hashedPassword = await bcrypt.hash('Password123!', 12);
  const adminPassword = await bcrypt.hash('Admin1234!', 12);

  // 2. Seed Admin User
  const admin = await prisma.user.upsert({
    where: { email: 'admin@skillswap.dev' },
    update: {},
    create: {
      email: 'admin@skillswap.dev',
      passwordHash: adminPassword,
      name: 'System Administrator',
      role: Role.ADMIN,
      verificationTier: 3,
      trustScore: 98.0,
      isProvisional: false,
      creditBalance: 100,
      status: UserStatus.ACTIVE,
      bio: 'Platform safety supervisor and dispute arbiter.',
    },
  });

  await prisma.ledgerEntry.create({
    data: {
      userId: admin.id,
      type: LedgerType.ONBOARDING,
      amount: 100,
      balanceAfter: 100,
      memo: 'Initial admin provisioning grant',
    },
  });

  // 3. Seed Alice (DevOps Specialist - Tier 2)
  const alice = await prisma.user.upsert({
    where: { email: 'alice@skillswap.dev' },
    update: {},
    create: {
      email: 'alice@skillswap.dev',
      passwordHash: hashedPassword,
      name: 'Alice Johnson',
      role: Role.LEARNER,
      verificationTier: 2,
      trustScore: 86.5,
      isProvisional: false,
      creditBalance: 15,
      status: UserStatus.ACTIVE,
      bio: 'Cloud Architect & Kubernetes enthusiast with 6 years experience in production infrastructure.',
    },
  });

  await prisma.ledgerEntry.create({
    data: {
      userId: alice.id,
      type: LedgerType.ONBOARDING,
      amount: 15,
      balanceAfter: 15,
      memo: 'Welcome onboarding credit grant',
    },
  });

  await prisma.skillOffer.upsert({
    where: { userId_skillId: { userId: alice.id, skillId: skills['Docker & Kubernetes'].id } },
    update: {},
    create: {
      userId: alice.id,
      skillId: skills['Docker & Kubernetes'].id,
      headline: 'Hands-on Production Kubernetes & Helm Deep Dive',
      description: 'Master microservice orchestration, ingress controllers, pod scheduling, and resilient deployments.',
      proficiency: 5,
      creditCost: 3,
      isVerified: true,
      verifiedVia: VerifyMethod.CERTIFICATE,
      verifiedAt: new Date(),
      isActive: true,
    },
  });

  await prisma.availabilitySlot.createMany({
    data: [
      { userId: alice.id, dayOfWeek: 1, startMin: 600, endMin: 720 },
      { userId: alice.id, dayOfWeek: 3, startMin: 600, endMin: 720 },
      { userId: alice.id, dayOfWeek: 5, startMin: 840, endMin: 960 },
    ],
  });

  // 4. Seed Bob (Backend & AI Expert - Tier 2)
  const bob = await prisma.user.upsert({
    where: { email: 'bob@skillswap.dev' },
    update: {},
    create: {
      email: 'bob@skillswap.dev',
      passwordHash: hashedPassword,
      name: 'Bob Chen',
      role: Role.LEARNER,
      verificationTier: 2,
      trustScore: 79.2,
      isProvisional: false,
      creditBalance: 12,
      status: UserStatus.ACTIVE,
      bio: 'Async Python ninja. Passionate about LLM fine-tuning, embeddings, and high-concurrency APIs.',
    },
  });

  await prisma.ledgerEntry.create({
    data: {
      userId: bob.id,
      type: LedgerType.ONBOARDING,
      amount: 12,
      balanceAfter: 12,
      memo: 'Welcome onboarding credit grant',
    },
  });

  await prisma.skillOffer.upsert({
    where: { userId_skillId: { userId: bob.id, skillId: skills['Python & FastAPI'].id } },
    update: {},
    create: {
      userId: bob.id,
      skillId: skills['Python & FastAPI'].id,
      headline: 'Architecting Scalable Microservices with FastAPI & PyTorch',
      description: 'From async dependency injection to high-throughput vector similarity inference.',
      proficiency: 4,
      creditCost: 2,
      isVerified: true,
      verifiedVia: VerifyMethod.QUIZ,
      verifiedAt: new Date(),
      isActive: true,
    },
  });

  await prisma.availabilitySlot.createMany({
    data: [
      { userId: bob.id, dayOfWeek: 2, startMin: 780, endMin: 900 },
      { userId: bob.id, dayOfWeek: 4, startMin: 780, endMin: 900 },
    ],
  });

  // 5. Seed Carol (Learner & React Explorer - Tier 1)
  const carol = await prisma.user.upsert({
    where: { email: 'carol@skillswap.dev' },
    update: {},
    create: {
      email: 'carol@skillswap.dev',
      passwordHash: hashedPassword,
      name: 'Carol Davis',
      role: Role.LEARNER,
      verificationTier: 1,
      trustScore: 40.0,
      isProvisional: true,
      creditBalance: 8,
      status: UserStatus.ACTIVE,
      bio: 'Frontend developer transitioning into distributed systems and vector databases.',
    },
  });

  await prisma.ledgerEntry.create({
    data: {
      userId: carol.id,
      type: LedgerType.ONBOARDING,
      amount: 8,
      balanceAfter: 8,
      memo: 'Welcome onboarding credit grant',
    },
  });

  await prisma.skillWant.create({
    data: {
      userId: carol.id,
      skillId: skills['Docker & Kubernetes'].id,
      description: 'I want to deploy my full-stack web applications to Kubernetes with automated CI/CD.',
      targetLevel: 4,
    },
  });

  console.log('✅ Seed completed successfully: 1 Admin + 3 Test Users (Alice, Bob, Carol) created.');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
