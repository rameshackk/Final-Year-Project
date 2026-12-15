import OpenAI from 'openai';
import { ENV } from '../config/env.js';
import { MODE_GUIDE, systemPrompt, type TutorAnswer, type TutorMode, type TutorRequest } from './claudeTutor.js';

/**
 * AI doubt tutor backed by ChatGPT (OpenAI API).
 * Same prompt, modes and output shape as the Claude tutor, so the rest of the
 * app does not care which provider answered. Model is set by OPENAI_MODEL.
 */

const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['answer', 'confidence', 'escalate', 'escalation_reason', 'follow_up_question', 'suggested_actions'],
  properties: {
    answer: { type: 'string' },
    confidence: { type: 'number' },
    escalate: { type: 'boolean' },
    escalation_reason: { type: 'string' },
    follow_up_question: { type: 'string' },
    suggested_actions: { type: 'array', items: { type: 'string' } },
  },
} as const;

let client: OpenAI | null = null;

export function openaiTutorAvailable() {
  return Boolean(ENV.OPENAI_API_KEY);
}

function getClient() {
  if (!client) client = new OpenAI({ apiKey: ENV.OPENAI_API_KEY, timeout: 45_000, maxRetries: 1 });
  return client;
}

export async function askOpenAITutor(req: TutorRequest): Promise<TutorAnswer> {
  const mode: TutorMode = (Object.keys(MODE_GUIDE) as TutorMode[]).includes(req.mode as TutorMode)
    ? (req.mode as TutorMode)
    : 'chat';

  const history = (req.history ?? [])
    .filter((t) => (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string' && t.content.trim())
    .slice(-8)
    .map((t) => ({ role: t.role, content: t.content.slice(0, 6000) }));

  const completion = await getClient().chat.completions.create({
    model: ENV.OPENAI_MODEL,
    max_completion_tokens: 4000,
    messages: [
      { role: 'system', content: systemPrompt(req.skillName, req.teacherName, req.proficiencyLevel) },
      ...history,
      { role: 'user', content: `${req.question}\n\n(Answer style for this message: ${MODE_GUIDE[mode]})` },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'tutor_answer', strict: true, schema: OUTPUT_SCHEMA as unknown as Record<string, unknown> },
    },
  });

  const choice = completion.choices[0];
  if (choice?.message?.refusal) {
    return {
      answer: 'I can’t help with that one. If it’s a genuine study question, try rephrasing it, or ask your teacher directly.',
      confidence: 0,
      isEscalated: true,
      escalationReason: 'The tutor declined this request.',
    };
  }

  const raw = choice?.message?.content;
  if (!raw) throw new Error(`ChatGPT returned no content (finish_reason: ${choice?.finish_reason})`);
  const out = JSON.parse(raw);

  return {
    answer: String(out.answer ?? ''),
    confidence: Math.max(0, Math.min(1, Number(out.confidence) || 0)),
    isEscalated: Boolean(out.escalate),
    escalationReason: out.escalation_reason || undefined,
    followUpQuestion: out.follow_up_question || undefined,
    suggestedActions: Array.isArray(out.suggested_actions) ? out.suggested_actions.slice(0, 4).map(String) : undefined,
  };
}
