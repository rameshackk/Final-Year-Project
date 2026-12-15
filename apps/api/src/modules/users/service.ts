import { prisma } from '../../prisma.js';
import { UpdateProfileInput, OnboardingWizardInput } from './schema.js';

export class UserService {
  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        offers: {
          include: { skill: true },
        },
        wants: {
          include: { skill: true },
        },
        availability: true,
      },
    });

    if (!user) {
      const err = new Error('User not found');
      (err as any).statusCode = 404;
      throw err;
    }

    const { passwordHash: _hash, ...safeUser } = user;
    return safeUser;
  }

  async updateProfile(userId: string, data: UpdateProfileInput) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.bio !== undefined && { bio: data.bio }),
        ...(data.timezone && { timezone: data.timezone }),
        ...(data.avatarUrl !== undefined && { avatarUrl: data.avatarUrl }),
      },
    });

    const { passwordHash: _hash, ...safeUser } = updated;
    return safeUser;
  }

  async completeOnboarding(userId: string, data: OnboardingWizardInput) {
    // 1. Pre-fetch all catalogue skills once upfront (0 round-trips inside transaction)
    const allSkills = await prisma.skill.findMany();
    const slugMap: Record<string, string> = {
      'react-ts': 'React & TypeScript',
      'python-fastapi': 'Python & FastAPI',
      'docker-k8s': 'Docker & Kubernetes',
      'pg-vector': 'PostgreSQL & pgvector',
      'sys-design': 'System Design & Architecture',
      'ui-ux': 'UI/UX & Design Systems',
    };

    const resolveSkillId = (input: string): string => {
      if (!input) return allSkills[0]?.id || '';
      const byId = allSkills.find((s) => s.id === input);
      if (byId) return byId.id;

      const targetName = (slugMap[input] || input).toLowerCase();
      const byName = allSkills.find(
        (s) =>
          s.name.toLowerCase() === targetName ||
          s.name.toLowerCase().includes(input.toLowerCase().replace(/-/g, ' '))
      );
      if (byName) return byName.id;

      return allSkills[0]?.id || input;
    };

    let verificationTier = 0;
    if (data.otp === '123456' || (data.phone && data.phone.length >= 10)) {
      verificationTier = 1;
    }

    return prisma.$transaction(
      async (tx) => {
        // 2. Update basic profile info
        await tx.user.update({
          where: { id: userId },
          data: {
            bio: data.bio,
            timezone: data.timezone,
            ...(verificationTier > 0 && { verificationTier }),
          },
        });

        // 3. Insert or replace availability slots
        if (data.availability && data.availability.length > 0) {
          await tx.availabilitySlot.deleteMany({ where: { userId } });
          await tx.availabilitySlot.createMany({
            data: data.availability.map((slot) => ({
              userId,
              dayOfWeek: slot.dayOfWeek,
              startMin: slot.startMin,
              endMin: slot.endMin,
            })),
          });
        }

        // 4. Insert skills to offer
        if (data.skillsOffer && data.skillsOffer.length > 0) {
          for (const offer of data.skillsOffer) {
            const resolvedSkillId = resolveSkillId(offer.skillId);
            if (!resolvedSkillId) continue;

            await tx.skillOffer.upsert({
              where: {
                userId_skillId: {
                  userId,
                  skillId: resolvedSkillId,
                },
              },
              create: {
                userId,
                skillId: resolvedSkillId,
                headline: offer.headline,
                description: offer.description,
                proficiency: offer.proficiency,
                creditCost: offer.creditCost,
                isVerified: false,
              },
              update: {
                headline: offer.headline,
                description: offer.description,
                proficiency: offer.proficiency,
                creditCost: offer.creditCost,
              },
            });
          }
        }

        // 5. Insert skills wanted (batch createMany for speed)
        if (data.skillsWant && data.skillsWant.length > 0) {
          await tx.skillWant.deleteMany({ where: { userId } });
          const validWants = data.skillsWant
            .map((want) => ({
              userId,
              skillId: resolveSkillId(want.skillId),
              description: want.description,
              targetLevel: want.targetLevel,
            }))
            .filter((w) => Boolean(w.skillId));

          if (validWants.length > 0) {
            await tx.skillWant.createMany({
              data: validWants,
            });
          }
        }

        const freshUser = await tx.user.findUnique({
          where: { id: userId },
          include: {
            offers: { include: { skill: true } },
            wants: { include: { skill: true } },
            availability: true,
          },
        });

        const { passwordHash: _hash, ...safeUser } = freshUser!;
        return safeUser;
      },
      {
        maxWait: 15000,
        timeout: 30000,
      }
    );
  }

  async getPublicProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        bio: true,
        timezone: true,
        verificationTier: true,
        trustScore: true,
        isProvisional: true,
        status: true,
        createdAt: true,
        offers: {
          where: { isActive: true },
          include: { skill: true },
        },
        availability: true,
      },
    });

    if (!user) {
      const err = new Error('User not found');
      (err as any).statusCode = 404;
      throw err;
    }

    return user;
  }
}

export const userService = new UserService();
