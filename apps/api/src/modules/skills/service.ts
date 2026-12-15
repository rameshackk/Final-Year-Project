import { prisma } from '../../prisma.js';
import { CreateSkillOfferInput, UpdateSkillOfferInput, CreateSkillWantInput, UpdateAvailabilityInput } from './schema.js';
import { ReviewStatus } from '@prisma/client';
import { aiServiceClient } from '../../clients/aiService.client.js';
import { formatVectorForPg } from '../../utils/vector.js';
import { logger } from '../../config/logger.js';

/** Embed an offer/want in the background so semantic matching has a vector ready. */
function embedInBackground(table: 'SkillOffer' | 'SkillWant', id: string, text: string) {
  void aiServiceClient
    .embedSingle(text)
    .then((vec) => prisma.$executeRawUnsafe(`UPDATE "${table}" SET embedding = $1::vector WHERE id = $2`, formatVectorForPg(vec), id))
    .catch((err) => logger.debug({ err, table, id }, 'Background embedding skipped'));
}

export class SkillService {
  async getAllSkills() {
    return prisma.skill.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async getMyOffers(userId: string) {
    return prisma.skillOffer.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createOffer(userId: string, data: CreateSkillOfferInput) {
    // 1. Check if user is verified for this specific skill (C1 Competence Gate)
    const approvedCredential = await prisma.credential.findFirst({
      where: {
        userId,
        skillId: data.skillId,
        status: ReviewStatus.APPROVED,
      },
    });

    const isVerified = !!approvedCredential;

    // Enforce C1 gate: Cannot activate offer if not Tier 2 verified for this skill
    if (data.isActive && !isVerified) {
      const err = new Error(
        'C1 Competence Gate: You must complete Tier 2 verification (Certificate or Quiz) for this specific skill before activating an offer.'
      );
      (err as any).statusCode = 400;
      throw err;
    }

    const saved = await prisma.skillOffer.upsert({
      where: {
        userId_skillId: {
          userId,
          skillId: data.skillId,
        },
      },
      create: {
        userId,
        skillId: data.skillId,
        headline: data.headline,
        description: data.description,
        proficiency: data.proficiency,
        creditCost: data.creditCost,
        isActive: data.isActive,
        isVerified,
        verifiedVia: approvedCredential?.method,
        verifiedAt: approvedCredential?.createdAt,
      },
      update: {
        headline: data.headline,
        description: data.description,
        proficiency: data.proficiency,
        creditCost: data.creditCost,
        isActive: isVerified ? data.isActive : false,
      },
      include: { skill: true },
    });
    embedInBackground('SkillOffer', saved.id, `${saved.headline}. ${saved.description}. Skill: ${saved.skill.name} ${saved.skill.category}`);
    return saved;
  }

  async updateOffer(userId: string, offerId: string, data: UpdateSkillOfferInput) {
    const offer = await prisma.skillOffer.findUnique({
      where: { id: offerId },
    });

    if (!offer || offer.userId !== userId) {
      const err = new Error('Offer not found or unauthorized');
      (err as any).statusCode = 404;
      throw err;
    }

    if (data.isActive && !offer.isVerified) {
      const approvedCredential = await prisma.credential.findFirst({
        where: {
          userId,
          skillId: offer.skillId,
          status: ReviewStatus.APPROVED,
        },
      });

      if (!approvedCredential) {
        const err = new Error(
          'C1 Competence Gate: Offer cannot activate below Tier 2 verification for this skill.'
        );
        (err as any).statusCode = 400;
        throw err;
      }
    }

    const updated = await prisma.skillOffer.update({
      where: { id: offerId },
      data: {
        ...(data.headline && { headline: data.headline }),
        ...(data.description && { description: data.description }),
        ...(data.proficiency && { proficiency: data.proficiency }),
        ...(data.creditCost && { creditCost: data.creditCost }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: { skill: true },
    });
    if (data.headline || data.description) {
      embedInBackground('SkillOffer', updated.id, `${updated.headline}. ${updated.description}. Skill: ${updated.skill.name} ${updated.skill.category}`);
    }
    return updated;
  }

  async deleteOffer(userId: string, offerId: string) {
    const offer = await prisma.skillOffer.findUnique({
      where: { id: offerId },
    });

    if (!offer || offer.userId !== userId) {
      const err = new Error('Offer not found or unauthorized');
      (err as any).statusCode = 404;
      throw err;
    }

    await prisma.skillOffer.delete({ where: { id: offerId } });
    return { success: true, message: 'Skill offer deleted successfully.' };
  }

  async createWant(userId: string, data: CreateSkillWantInput) {
    const want = await prisma.skillWant.create({
      data: {
        userId,
        skillId: data.skillId,
        description: data.description,
        targetLevel: data.targetLevel,
      },
      include: { skill: true },
    });
    embedInBackground('SkillWant', want.id, `${want.description}. Target skill: ${want.skill.name}`);
    return want;
  }

  async deleteWant(userId: string, wantId: string) {
    const want = await prisma.skillWant.findUnique({ where: { id: wantId } });
    if (!want || want.userId !== userId) {
      const err = new Error('Learning goal not found or unauthorized');
      (err as any).statusCode = 404;
      throw err;
    }
    await prisma.skillWant.delete({ where: { id: wantId } });
    return { success: true };
  }

  async getMyAvailability(userId: string) {
    return prisma.availabilitySlot.findMany({ where: { userId }, orderBy: [{ dayOfWeek: 'asc' }, { startMin: 'asc' }] });
  }

  async getMyWants(userId: string) {
    return prisma.skillWant.findMany({
      where: { userId },
      include: { skill: true },
    });
  }

  async updateAvailability(userId: string, data: UpdateAvailabilityInput) {
    return prisma.$transaction(async (tx) => {
      await tx.availabilitySlot.deleteMany({ where: { userId } });
      await tx.availabilitySlot.createMany({
        data: data.slots.map((s) => ({
          userId,
          dayOfWeek: s.dayOfWeek,
          startMin: s.startMin,
          endMin: s.endMin,
        })),
      });

      return tx.availabilitySlot.findMany({ where: { userId } });
    });
  }
}

export const skillService = new SkillService();
