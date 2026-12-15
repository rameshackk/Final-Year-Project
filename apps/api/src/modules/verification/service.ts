import { prisma } from '../../prisma.js';
import { cloudinaryClient } from '../../clients/cloudinary.client.js';
import { quizService } from './quiz.service.js';
import { VerifyMethod, ReviewStatus } from '@prisma/client';

export class VerificationService {
  async submitCertificate(userId: string, skillId: string, fileData: string, reviewNote?: string) {
    const fileUrl = await cloudinaryClient.uploadFile(fileData);

    const credential = await prisma.credential.create({
      data: {
        userId,
        skillId,
        method: VerifyMethod.CERTIFICATE,
        fileUrl,
        status: ReviewStatus.PENDING,
        reviewNote,
      },
    });

    return credential;
  }

  async getQuiz(skillId: string) {
    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) {
      const err = new Error('Skill not found');
      (err as any).statusCode = 404;
      throw err;
    }

    const quiz = quizService.getQuizForSkill(skill.name, 3);
    return {
      skillId: skill.id,
      skillName: skill.name,
      ...quiz,
    };
  }

  async submitQuiz(userId: string, skillId: string, answers: Record<number, string>) {
    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) {
      const err = new Error('Skill not found');
      (err as any).statusCode = 404;
      throw err;
    }

    const evaluation = quizService.evaluateAnswers(skill.name, answers);

    if (evaluation.passed) {
      // 1. Create or update approved Credential
      await prisma.credential.create({
        data: {
          userId,
          skillId,
          method: VerifyMethod.QUIZ,
          quizScore: evaluation.scorePct,
          status: ReviewStatus.APPROVED,
          reviewedBy: 'SYSTEM_AI_EVALUATOR',
          reviewNote: `Passed automated assessment with score ${evaluation.scorePct}%`,
        },
      });

      // 2. Upgrade user tier to Tier 3 if currently lower
      await prisma.user.update({
        where: { id: userId },
        data: {
          verificationTier: 3,
        },
      });

      // 3. Mark any existing offer for this skill as verified
      await prisma.skillOffer.updateMany({
        where: { userId, skillId },
        data: {
          isVerified: true,
          verifiedVia: VerifyMethod.QUIZ,
          verifiedAt: new Date(),
          isActive: true,
        },
      });
    }

    return evaluation;
  }

  async getMyCredentials(userId: string) {
    return prisma.credential.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}

export const verificationService = new VerificationService();
