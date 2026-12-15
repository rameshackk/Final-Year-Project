import { z } from 'zod';

export const createSkillOfferSchema = z.object({
  skillId: z.string().min(1, 'Skill ID is required'),
  headline: z.string().min(5, 'Headline must be at least 5 characters').max(120),
  description: z.string().min(15, 'Description must be at least 15 characters').max(1000),
  proficiency: z.number().int().min(1).max(5),
  creditCost: z.number().int().min(1).max(20),
  isActive: z.boolean().default(true),
});

export const updateSkillOfferSchema = createSkillOfferSchema.partial();

export const createSkillWantSchema = z.object({
  skillId: z.string().min(1, 'Skill ID is required'),
  description: z.string().min(15, 'Description must be at least 15 characters').max(1000),
  targetLevel: z.number().int().min(1).max(5),
});

export const updateAvailabilitySchema = z.object({
  slots: z.array(
    z.object({
      dayOfWeek: z.number().int().min(0).max(6),
      startMin: z.number().int().min(0).max(1439),
      endMin: z.number().int().min(0).max(1439),
    })
  ),
});

export type CreateSkillOfferInput = z.infer<typeof createSkillOfferSchema>;
export type UpdateSkillOfferInput = z.infer<typeof updateSkillOfferSchema>;
export type CreateSkillWantInput = z.infer<typeof createSkillWantSchema>;
export type UpdateAvailabilityInput = z.infer<typeof updateAvailabilitySchema>;
