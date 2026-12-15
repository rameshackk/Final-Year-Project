/**
 * Demo population for showing the matching pipeline in a viva / review.
 * Run AFTER the base seed:   npm run prisma:seed-demo --workspace=apps/api
 *
 * Creates 40 teachers (password: Password123!) across 14 skills with different
 * descriptions, proficiency, credit cost, availability and trust, including some
 * "popular" teachers with many recent sessions and some brand-new ones, so the
 * fairness re-ranker and the explanation panel have something to show.
 * Safe to re-run: users are upserted by email.
 */
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

import { PrismaClient, LedgerType, ReviewStatus, VerifyMethod, SessionState } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const EXTRA_SKILLS = [
  { name: 'Guitar', category: 'Music & Arts', description: 'Chords, strumming patterns and playing your first songs.' },
  { name: 'Spoken English', category: 'Languages', description: 'Fluency, pronunciation and confident conversation.' },
  { name: 'Data Structures & Algorithms', category: 'Programming', description: 'Problem solving for coding interviews and placements.' },
  { name: 'Machine Learning', category: 'Data & AI', description: 'Regression, classification and model evaluation with scikit-learn.' },
  { name: 'Excel & Data Analysis', category: 'Data & AI', description: 'Formulas, pivot tables and reporting dashboards.' },
  { name: 'Graphic Design', category: 'Design', description: 'Posters, logos and social media creatives with Canva and Photoshop.' },
  { name: 'Public Speaking', category: 'Languages', description: 'Overcoming stage fear and structuring presentations.' },
  { name: 'Personal Finance', category: 'Business', description: 'Budgeting, SIPs, mutual funds and tax basics.' },
];

const TEACHERS: Array<[string, string, string, string, number, number]> = [
  // [skill, headline, description, name, proficiency, cost]
  ['Guitar', 'Acoustic guitar for absolute beginners', 'Open chords, strumming rhythm and your first three songs in a month.', 'Arjun Mehta', 4, 2],
  ['Guitar', 'Fingerstyle and music theory on guitar', 'Scales, fretboard navigation and fingerpicking arrangements.', 'Priya Raman', 5, 3],
  ['Guitar', 'Play Tamil and Bollywood songs on guitar', 'Learn chord progressions of popular film songs quickly.', 'Karthik S', 3, 1],
  ['Spoken English', 'Speak English confidently in interviews', 'Pronunciation drills, fluency practice and mock HR interviews.', 'Divya Nair', 5, 2],
  ['Spoken English', 'Daily conversation English for beginners', 'Everyday vocabulary, sentence building and listening practice.', 'Meena K', 4, 1],
  ['Spoken English', 'Accent neutralisation and intonation', 'Phonetics, stress patterns and clarity for presentations.', 'Rahul Verma', 5, 3],
  ['Data Structures & Algorithms', 'Crack placement coding rounds', 'Arrays, two pointers, recursion and dynamic programming for interviews.', 'Santhosh Kumar', 5, 3],
  ['Data Structures & Algorithms', 'Graphs and trees made simple', 'BFS, DFS, shortest paths and tree traversals with LeetCode practice.', 'Lakshmi P', 4, 2],
  ['Data Structures & Algorithms', 'DSA in Java from scratch', 'Time complexity, sorting, linked lists and stacks for beginners.', 'Vignesh R', 3, 1],
  ['Machine Learning', 'Machine learning with scikit-learn', 'Regression, classification, feature engineering and avoiding overfitting.', 'Ananya Iyer', 5, 3],
  ['Machine Learning', 'Teach computers to predict from data', 'Intuitive introduction to ML models with real datasets.', 'Mohammed Faiz', 4, 2],
  ['Machine Learning', 'Deep learning foundations in PyTorch', 'Neural networks, backpropagation and training on GPU.', 'Sneha Joseph', 5, 4],
  ['Excel & Data Analysis', 'Excel for office reports', 'VLOOKUP, XLOOKUP, pivot tables and charts for your boss.', 'Ravi Shankar', 4, 1],
  ['Excel & Data Analysis', 'Dashboards in Excel and Power BI', 'Turn raw sales data into interactive dashboards.', 'Pooja Das', 5, 2],
  ['Graphic Design', 'Design Instagram posters that pop', 'Typography, colour and layout for social media creatives.', 'Nisha George', 4, 2],
  ['Graphic Design', 'Logo and brand identity design', 'Illustrator, vectors and building a simple brand kit.', 'Aditya Rao', 5, 3],
  ['Public Speaking', 'Beat stage fear', 'Breathing, structure and storytelling for your first speech.', 'Farah Khan', 4, 1],
  ['Public Speaking', 'Presentations that persuade', 'Slide design, delivery and handling Q&A with confidence.', 'Gokul N', 5, 2],
  ['Personal Finance', 'Manage your first salary', 'Budgeting, emergency fund, SIPs and avoiding credit card debt.', 'Harini V', 4, 1],
  ['Personal Finance', 'Mutual funds and tax saving', 'ELSS, index funds, 80C and planning for long-term wealth.', 'Suresh Babu', 5, 2],
  ['React & TypeScript', 'React hooks and component design', 'useState, useEffect, custom hooks and typed props in TypeScript.', 'Keerthana M', 5, 3],
  ['React & TypeScript', 'Build your first website with React', 'Pages, routing and forms for complete beginners.', 'Dinesh Kumar', 3, 1],
  ['Python & FastAPI', 'Python programming for beginners', 'Variables, loops, functions and automating boring tasks.', 'Revathi S', 4, 1],
  ['Python & FastAPI', 'REST APIs with FastAPI', 'Pydantic models, async endpoints and deploying an API.', 'Imran Ali', 5, 2],
  ['Docker & Kubernetes', 'Docker for developers', 'Images, containers, compose files and shipping apps anywhere.', 'Bharath R', 4, 2],
  ['Docker & Kubernetes', 'Deploy apps to the cloud with containers', 'From Dockerfile to a running service on a managed cluster.', 'Kavya L', 3, 1],
  ['PostgreSQL & pgvector', 'SQL queries and database design', 'Joins, indexes, normalisation and writing reports from tables.', 'Naveen T', 4, 2],
  ['UI/UX & Design Systems', 'Figma for app design', 'Wireframes, prototypes and usability testing for mobile apps.', 'Shalini P', 4, 2],
  ['System Design & Architecture', 'System design interview prep', 'Load balancers, caching, queues and scaling to millions of users.', 'Prakash J', 5, 4],
  ['Guitar', 'Electric guitar riffs and solos', 'Power chords, pentatonic scale and improvisation basics.', 'Joel Thomas', 4, 2],
  ['Spoken English', 'Group discussion and GD practice', 'Structured speaking for placement group discussions.', 'Aishwarya B', 4, 1],
  ['Machine Learning', 'NLP and text classification', 'Tokenisation, embeddings and sentiment analysis projects.', 'Vikram Singh', 4, 2],
  ['Data Structures & Algorithms', 'Competitive programming in C++', 'STL, greedy algorithms and contest strategy.', 'Hari Prasad', 5, 3],
  ['Excel & Data Analysis', 'Excel formulas from zero', 'SUM, IF, COUNTIF and cleaning messy spreadsheets.', 'Lavanya R', 3, 1],
  ['Graphic Design', 'Canva quick wins', 'Make posters, resumes and presentations in minutes.', 'Tanvi Shah', 3, 1],
  ['Public Speaking', 'Voice modulation and body language', 'Toastmasters-style drills to sound and look confident.', 'Ramesh Iyer', 5, 2],
  ['Personal Finance', 'Stock market basics for students', 'Shares, demat accounts, fundamentals and risk.', 'Abdul Rahman', 4, 2],
  ['React & TypeScript', 'State management with Redux and Zustand', 'Global state patterns for larger React apps.', 'Sowmya K', 5, 3],
  ['Python & FastAPI', 'Data analysis with pandas', 'DataFrames, cleaning, grouping and plotting with matplotlib.', 'Gayathri M', 4, 2],
  ['Docker & Kubernetes', 'Kubernetes the practical way', 'Pods, deployments, services and Helm charts in production.', 'Manoj Kumar', 5, 3],
];

const slotPatterns = [
  [{ dayOfWeek: 1, startMin: 1140, endMin: 1260 }, { dayOfWeek: 3, startMin: 1140, endMin: 1260 }],
  [{ dayOfWeek: 6, startMin: 600, endMin: 780 }, { dayOfWeek: 0, startMin: 600, endMin: 780 }],
  [{ dayOfWeek: 2, startMin: 1080, endMin: 1200 }, { dayOfWeek: 4, startMin: 1080, endMin: 1200 }],
  [{ dayOfWeek: 5, startMin: 1200, endMin: 1320 }, { dayOfWeek: 6, startMin: 900, endMin: 1020 }],
  [{ dayOfWeek: 0, startMin: 1020, endMin: 1200 }],
];

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 12);
  for (const s of EXTRA_SKILLS) {
    await prisma.skill.upsert({ where: { name: s.name }, update: {}, create: s });
  }
  const skills = Object.fromEntries((await prisma.skill.findMany()).map((s) => [s.name, s]));
  const anyLearner = await prisma.user.findUnique({ where: { email: 'admin@skillswap.dev' } });

  let i = 0;
  for (const [skillName, headline, description, name, proficiency, creditCost] of TEACHERS) {
    const skill = skills[skillName];
    if (!skill) continue;
    const email = `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@demo.skillswap.dev`;
    // Mix of profiles: every 5th teacher is "popular", every 4th is brand new
    const popular = i % 5 === 0;
    const isNew = i % 4 === 3;
    const trust = isNew ? 40 : popular ? 88 + (i % 7) : 55 + ((i * 7) % 30);
    const balance = 4 + (i % 9);
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
        name,
        bio: `${headline}. Peer teacher on SkillSwap.`,
        verificationTier: 2,
        trustScore: trust,
        isProvisional: isNew,
        creditBalance: balance,
        ledgerEntries: {
          create: { type: LedgerType.ONBOARDING, amount: balance, balanceAfter: balance, memo: 'Demo seed balance' },
        },
        availability: { create: slotPatterns[i % slotPatterns.length] },
      },
    });
    const existingCred = await prisma.credential.findFirst({ where: { userId: user.id, skillId: skill.id } });
    if (!existingCred) {
      await prisma.credential.create({
        data: { userId: user.id, skillId: skill.id, method: VerifyMethod.QUIZ, quizScore: 0.8 + (i % 3) * 0.05, status: ReviewStatus.APPROVED },
      });
    }
    await prisma.skillOffer.upsert({
      where: { userId_skillId: { userId: user.id, skillId: skill.id } },
      update: {},
      create: {
        userId: user.id,
        skillId: skill.id,
        headline,
        description,
        proficiency,
        creditCost,
        isVerified: true,
        verifiedVia: VerifyMethod.QUIZ,
        verifiedAt: new Date(),
        isActive: true,
      },
    });
    // Popular teachers get recent completed sessions so the exposure discount kicks in
    if (popular && anyLearner) {
      const existing = await prisma.session.count({ where: { teacherId: user.id } });
      if (existing === 0) {
        for (let k = 0; k < 6; k++) {
          await prisma.session.create({
            data: {
              teacherId: user.id,
              learnerId: anyLearner.id,
              skillId: skill.id,
              creditAmount: creditCost,
              state: SessionState.COMPLETED,
              createdAt: new Date(Date.now() - (k + 1) * 864e5),
              confirmedAt: new Date(Date.now() - k * 864e5),
            },
          });
        }
      }
    }
    i++;
  }
  console.log(`Demo seed complete: ${TEACHERS.length} teachers across ${EXTRA_SKILLS.length + 6} skills.`);
  console.log('Tip: run "npm run embed:backfill --workspace=apps/api" with the AI service up to precompute vectors.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
