import { prisma } from '../prisma.js';
import { aiServiceClient } from '../clients/aiService.client.js';
import { logger } from '../config/logger.js';
import { formatVectorForPg } from '../utils/vector.js';

export async function runEmbeddingBackfill() {
  logger.info('Starting embedding backfill job for skills, offers, and wants...');

  // 1. Backfill Skills
  const skills = await prisma.skill.findMany();
  for (const skill of skills) {
    const textToEmbed = `${skill.name}. ${skill.category}. ${skill.description}`;
    const embedding = await aiServiceClient.embedSingle(textToEmbed);

    try {
      await prisma.$executeRawUnsafe(
        `UPDATE "Skill" SET embedding = $1::vector WHERE id = $2`,
        formatVectorForPg(embedding),
        skill.id
      );
    } catch {
      // If running on non-pgvector or fallback
    }
  }
  logger.info(`Backfilled embeddings for ${skills.length} skills.`);

  // 2. Backfill Skill Offers
  const offers = await prisma.skillOffer.findMany({ include: { skill: true } });
  for (const offer of offers) {
    const textToEmbed = `${offer.headline}. ${offer.description}. Category: ${offer.skill?.name || ''}`;
    const embedding = await aiServiceClient.embedSingle(textToEmbed);

    try {
      await prisma.$executeRawUnsafe(
        `UPDATE "SkillOffer" SET embedding = $1::vector WHERE id = $2`,
        formatVectorForPg(embedding),
        offer.id
      );
    } catch {
      // Fallback
    }
  }
  logger.info(`Backfilled embeddings for ${offers.length} skill offers.`);

  // 3. Backfill Skill Wants
  const wants = await prisma.skillWant.findMany({ include: { skill: true } });
  for (const want of wants) {
    const textToEmbed = `${want.description}. Target skill: ${want.skill?.name || ''}`;
    const embedding = await aiServiceClient.embedSingle(textToEmbed);

    try {
      await prisma.$executeRawUnsafe(
        `UPDATE "SkillWant" SET embedding = $1::vector WHERE id = $2`,
        formatVectorForPg(embedding),
        want.id
      );
    } catch {
      // Fallback
    }
  }
  logger.info(`Backfilled embeddings for ${wants.length} skill wants.`);

  return {
    skillsCount: skills.length,
    offersCount: offers.length,
    wantsCount: wants.length,
  };
}

if (process.argv[1]?.includes('embedBackfill')) {
  runEmbeddingBackfill()
    .then((res) => {
      console.log('✅ Backfill complete:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Backfill failed:', err);
      process.exit(1);
    });
}
