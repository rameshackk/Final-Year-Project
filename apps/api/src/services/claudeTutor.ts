import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import * as z from 'zod/v4';
import { ENV } from '../config/env.js';

/**
 * AI doubt tutor backed by Claude.
 *
 * The tutor answers one learner question about one skill, keeps the last few
 * turns of the conversation for context, and says when a question should go
 * to the human teacher instead. Output is schema-checked JSON so the API can
 * store the answer, a confidence score and the escalation flag separately.
 */

export const TUTOR_MODEL = 'claude-opus-5-5';

export type TutorMode = 'chat' | 'socratic' | 'practice' | 'analogy' | 'pitfalls';

export interface TutorTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface TutorRequest {
  skillName: string;
  teacherName: string;
  proficiencyLevel: number;
  question: string;
  mode?: string;
  history?: TutorTurn[];
}

export interface TutorAnswer {
  answer: string;
  confidence: number;
  isEscalated: boolean;
  escalationReason?: string;
  followUpQuestion?: string;
  suggestedActions?: string[];
}

const TutorOutput = z.object({
  answer: z.string(),
  confidence: z.number(),
  escalate: z.boolean(),
  escalation_reason: z.string(),
  follow_up_question: z.string(),
  suggested_actions: z.array(z.string()),
});

export const MODE_GUIDE: Record<TutorMode, string> = {
  chat: 'Answer the question directly and clearly, then show a short worked example if it helps.',
  socratic:
    'Do not give the full answer straight away. Ask one or two guiding questions and give a hint, so the learner reasons their way there.',
  practice: 'Give one practice exercise at the right level, with a hidden-style "Solution" section at the end.',
  analogy: 'Explain using an everyday analogy first, then map the analogy back to the real concept.',
  pitfalls: 'Focus on the common mistakes and edge cases around this topic, and how to avoid each one.',
};

let client: Anthropic | null = null;

export function tutorAvailable() {
  return Boolean(ENV.ANTHROPIC_API_KEY);
}

function getClient() {
  if (!client) {
    client = new Anthropic({ apiKey: ENV.ANTHROPIC_API_KEY, timeout: 45_000, maxRetries: 1 });
  }
  return client;
}

export function systemPrompt(skillName: string, teacherName: string, level: number) {
  return `You are the SkillSwap doubt tutor, helping a college student who is learning "${skillName}" from a peer teacher named ${teacherName}. SkillSwap is a campus platform where students teach each other skills and pay with time credits.

Your job is to clear the student's doubt about ${skillName} so they can keep going between sessions with their teacher.

How to answer:
- Write for a student at roughly level ${level} of 5. Use plain language, define jargon the first time you use it, and keep it focused on what they asked.
- Use Markdown: short paragraphs, bullet lists where they help, and fenced code blocks with a language tag for any code.
- Prefer one clear, correct example over several shallow ones. Keep most answers under about 350 words unless the question needs more.
- If the question is ambiguous, answer the most likely reading and say which reading you took.
- If the question is outside ${skillName} but still a reasonable study question, answer briefly and note that it is outside this skill.

When to hand over to the human teacher (set escalate to true and explain why in escalation_reason):
- The question needs something only the teacher knows: their session plan, their materials, feedback on the student's own work you cannot see, or scheduling.
- You are not confident your answer is correct.
- The student asks for help cheating on graded work, or for anything harmful. In that case, decline briefly in the answer and do not provide it.
Otherwise set escalate to false and escalation_reason to an empty string.

Fill the other fields like this:
- confidence: a number from 0 to 1 for how sure you are that the answer is correct and complete.
- follow_up_question: one short question that checks understanding or suggests the natural next step.
- suggested_actions: two to four short follow-up requests the student could tap next, written in the student's voice, for example "Show me a code example" or "Give me a practice question". No emoji.`;
}

export async function askClaudeTutor(req: TutorRequest): Promise<TutorAnswer> {
  const mode: TutorMode = (Object.keys(MODE_GUIDE) as TutorMode[]).includes(req.mode as TutorMode)
    ? (req.mode as TutorMode)
    : 'chat';

  // Keep only recent, well-formed turns; the conversation must start with the user.
  const history = (req.history ?? [])
    .filter((t) => (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string' && t.content.trim())
    .slice(-8)
    .map((t) => ({ role: t.role, content: t.content.slice(0, 6000) }));
  while (history.length && history[0].role !== 'user') history.shift();

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...history,
    { role: 'user', content: `${req.question}\n\n(Answer style for this message: ${MODE_GUIDE[mode]})` },
  ];

  const response = await getClient().beta.messages.parse({
    model: TUTOR_MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: systemPrompt(req.skillName, req.teacherName, req.proficiencyLevel),
    output_config: { effort: 'low', format: betaZodOutputFormat(TutorOutput) },
    messages,
  });

  if (response.stop_reason === 'refusal') {
    return {
      answer: 'I can’t help with that one. If it’s a genuine study question, try rephrasing it, or ask your teacher directly.',
      confidence: 0,
      isEscalated: true,
      escalationReason: 'The tutor declined this request.',
    };
  }

  const out = response.parsed_output;
  if (!out) throw new Error(`Tutor returned no parsable output (stop_reason: ${response.stop_reason})`);

  return {
    answer: out.answer,
    confidence: Math.max(0, Math.min(1, out.confidence)),
    isEscalated: out.escalate,
    escalationReason: out.escalation_reason || undefined,
    followUpQuestion: out.follow_up_question || undefined,
    suggestedActions: out.suggested_actions.slice(0, 4),
  };
}
