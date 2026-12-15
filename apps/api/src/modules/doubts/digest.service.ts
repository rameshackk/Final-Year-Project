import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { DoubtStatus } from '@prisma/client';

export interface PreSessionDigest {
  sessionId: string;
  skillName: string;
  learnerName: string;
  teacherName: string;
  generatedAt: string;
  doubtCount: number;
  unresolvedDoubts: Array<{
    id: string;
    question: string;
    aiAnswer?: string | null;
    status: DoubtStatus;
    createdAt: Date;
  }>;
  agenda: {
    summary: string;
    focusAreas: string[];
    suggestedExercises: string[];
    recommendedTimeAllocation: Array<{ topic: string; minutes: number }>;
  };
}

export class DigestService {
  /**
   * Generate a Pre-Session Doubt Digest for an upcoming session (§5.6c)
   * Shapes what the teacher covers during the session.
   */
  static async generateSessionDigest(sessionId: string, userId: string): Promise<PreSessionDigest> {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        skill: true,
        teacher: { select: { id: true, name: true } },
        learner: { select: { id: true, name: true } },
        doubts: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!session) {
      throw new AppError(404, 'Session not found.');
    }

    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new AppError(403, 'Unauthorized access to session agenda digest.');
    }

    // Also collect any general doubts asked by this learner on this skill
    const learnerSkillDoubts = await prisma.doubt.findMany({
      where: {
        userId: session.learnerId,
        skillId: session.skillId,
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Combine distinct doubts
    const allDoubtsMap = new Map<string, typeof learnerSkillDoubts[0]>();
    for (const d of [...session.doubts, ...learnerSkillDoubts]) {
      allDoubtsMap.set(d.id, d);
    }
    const combinedDoubts = Array.from(allDoubtsMap.values());

    // Generate agenda recommendations based on doubts
    const focusAreas: string[] = [];
    const suggestedExercises: string[] = [];

    if (combinedDoubts.length > 0) {
      for (const d of combinedDoubts) {
        if (d.question.length > 10) {
          focusAreas.push(`Deep dive: "${d.question.slice(0, 60)}${d.question.length > 60 ? '...' : ''}"`);
        }
      }
      suggestedExercises.push(`Interactive walk-through addressing ${combinedDoubts.length} student inquiry areas.`);
      suggestedExercises.push(`Live code/concept demonstration in ${session.skill.name}.`);
    } else {
      focusAreas.push(`Core foundations and key principles of ${session.skill.name}`);
      focusAreas.push(`Hands-on practical walkthrough & best practices`);
      suggestedExercises.push(`Standard diagnostic exercise for ${session.skill.name}.`);
    }

    const agenda = {
      summary: `Pre-session agenda for ${session.learner.name} covering ${session.skill.name}. Formulated based on ${combinedDoubts.length} recorded doubt entries.`,
      focusAreas: focusAreas.slice(0, 4),
      suggestedExercises,
      recommendedTimeAllocation: [
        { topic: 'Review of Pre-Session Doubts & Questions', minutes: 15 },
        { topic: 'Core Concept Demonstration & Teaching', minutes: 25 },
        { topic: 'Guided Practice & Live Q&A', minutes: 15 },
        { topic: 'Wrap-up, Feedback & Next Steps', minutes: 5 },
      ],
    };

    return {
      sessionId: session.id,
      skillName: session.skill.name,
      learnerName: session.learner.name,
      teacherName: session.teacher.name,
      generatedAt: new Date().toISOString(),
      doubtCount: combinedDoubts.length,
      unresolvedDoubts: combinedDoubts.map((d) => ({
        id: d.id,
        question: d.question,
        aiAnswer: d.aiAnswer,
        status: d.status,
        createdAt: d.createdAt,
      })),
      agenda,
    };
  }
}
