import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  bio: z.string().max(500).optional(),
  timezone: z.string().optional(),
  avatarUrl: z.string().url().optional().nullable(),
});

export const onboardingWizardSchema = z.object({
  bio: z.string().max(500).optional(),
  timezone: z.string().default('Asia/Kolkata'),
  skillsOffer: z
    .array(
      z.object({
        skillId: z.string(),
        headline: z.string().min(3),
        description: z.string().min(10),
        proficiency: z.number().int().min(1).max(5),
        creditCost: z.number().int().min(1).max(20),
      })
    )
    .optional(),
  skillsWant: z
    .array(
      z.object({
        skillId: z.string(),
        description: z.string().min(10),
        targetLevel: z.number().int().min(1).max(5),
      })
    )
    .optional(),
  availability: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        startMin: z.number().int().min(0).max(1439),
        endMin: z.number().int().min(0).max(1439),
      })
    )
    .optional(),
  phone: z.string().optional(),
  otp: z.string().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type OnboardingWizardInput = z.infer<typeof onboardingWizardSchema>;
