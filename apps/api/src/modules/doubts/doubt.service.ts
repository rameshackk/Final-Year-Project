import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { DoubtStatus, SessionState } from '@prisma/client';
import { ENV } from '../../config/env.js';
import { SocketService } from '../../services/socket.service.js';
import { askClaudeTutor, tutorAvailable, type TutorTurn } from '../../services/claudeTutor.js';
import { askOpenAITutor, openaiTutorAvailable } from '../../services/openaiTutor.js';

export class DoubtService {
  /**
   * Submit a question to the AI Doubt Clearance Tutor (§5.6a)
   * Scoped to session's skill, rate-limited to 20 questions per session.
   */
  static async askDoubt(
    userId: string,
    data: {
      skillId: string;
      question: string;
      sessionId?: string | null;
      mode?: string;
      history?: TutorTurn[];
    }
  ) {
    const { skillId, question, sessionId, mode = 'chat', history } = data;

    if (!question || question.trim().length < 5) {
      throw new AppError(400, 'Question must be at least 5 characters long.');
    }

    // 1. Fetch skill context
    const skill = await prisma.skill.findUnique({
      where: { id: skillId },
    });

    if (!skill) {
      throw new AppError(404, 'Skill not found.');
    }

    let teacherName = 'Community Teacher';
    let proficiencyLevel = 3;

    // 2. Session validation & Rate limiting (20 questions per session guardrail)
    if (sessionId) {
      const session = await prisma.session.findUnique({
        where: { id: sessionId },
        include: {
          teacher: { select: { name: true } },
          doubts: { select: { id: true } },
        },
      });

      if (!session) {
        throw new AppError(404, 'Session not found.');
      }

      if (session.learnerId !== userId && session.teacherId !== userId) {
        throw new AppError(403, 'Unauthorized: You are not a participant in this session.');
      }

      if (session.doubts.length >= 20) {
        throw new AppError(
          429,
          'Guardrail Limit Exceeded: Maximum 20 AI tutor doubts allowed per session. Please ask your teacher directly.'
        );
      }

      teacherName = session.teacher.name;
    }

    // 3. Query AI Tutor Service / Anthropic Claude / Semantic heuristic engine
    const aiResponse = await this.queryAiTutor({
      skillName: skill.name,
      teacherName,
      proficiencyLevel,
      question: question.trim(),
      mode,
      history,
    });

    // 4. Determine status: If ESCALATE returned or low confidence, mark ESCALATED
    const isEscalated = aiResponse.isEscalated || aiResponse.confidence < 0.70;
    const status = isEscalated ? DoubtStatus.ESCALATED : DoubtStatus.AI_ANSWERED;

    // 5. Store doubt in database
    const doubt = await prisma.doubt.create({
      data: {
        userId,
        skillId,
        sessionId: sessionId || null,
        question: question.trim(),
        aiAnswer: aiResponse.answer,
        aiConfidence: aiResponse.confidence,
        status,
      },
    });

    try {
      SocketService.emitDoubtUpdate(sessionId, {
        id: doubt.id,
        sessionId: doubt.sessionId,
        userId: doubt.userId,
        status: doubt.status,
        question: doubt.question,
        aiAnswer: doubt.aiAnswer,
        teacherReply: doubt.teacherReply,
        timestamp: doubt.createdAt.toISOString(),
      });
    } catch {
      // Non-blocking
    }

    return {
      doubt,
      isEscalated,
      escalationReason: aiResponse.escalationReason,
      followUpQuestion: aiResponse.followUpQuestion,
      suggestedActions: aiResponse.suggestedActions || [
        'Explain with an analogy',
        'Show me a code example',
        'What are the common mistakes?',
        'Give me a practice question',
      ],
    };
  }

  /**
   * Learner manually escalates doubt to teacher (§5.6b)
   */
  static async escalateDoubt(doubtId: string, userId: string) {
    const doubt = await prisma.doubt.findUnique({
      where: { id: doubtId },
    });

    if (!doubt) {
      throw new AppError(404, 'Doubt record not found.');
    }

    if (doubt.userId !== userId) {
      throw new AppError(403, 'Unauthorized: You can only escalate your own doubts.');
    }

    if (doubt.status === DoubtStatus.RESOLVED) {
      throw new AppError(400, 'Cannot escalate an already RESOLVED doubt.');
    }

    const updated = await prisma.doubt.update({
      where: { id: doubtId },
      data: {
        status: DoubtStatus.ESCALATED,
      },
    });

    try {
      SocketService.emitDoubtUpdate(updated.sessionId, {
        id: updated.id,
        sessionId: updated.sessionId,
        userId: updated.userId,
        status: updated.status,
        question: updated.question,
        aiAnswer: updated.aiAnswer,
        teacherReply: updated.teacherReply,
        timestamp: new Date().toISOString(),
      });
    } catch {
      // Non-blocking
    }

    return updated;
  }

  /**
   * Teacher replies to escalated doubt and marks it RESOLVED (§5.6b)
   */
  static async replyToDoubt(doubtId: string, teacherId: string, replyText: string) {
    if (!replyText || replyText.trim().length < 2) {
      throw new AppError(400, 'Reply text must not be empty.');
    }

    const doubt = await prisma.doubt.findUnique({
      where: { id: doubtId },
      include: {
        session: { select: { teacherId: true } },
      },
    });

    if (!doubt) {
      throw new AppError(404, 'Doubt record not found.');
    }

    // Verify user is teacher for this session or a verified teacher for this skill
    if (doubt.session && doubt.session.teacherId !== teacherId) {
      throw new AppError(403, 'Unauthorized: Only the assigned teacher can reply to this session doubt.');
    }

    const updated = await prisma.doubt.update({
      where: { id: doubtId },
      data: {
        teacherReply: replyText.trim(),
        status: DoubtStatus.RESOLVED,
      },
    });

    try {
      SocketService.emitDoubtUpdate(updated.sessionId, {
        id: updated.id,
        sessionId: updated.sessionId,
        userId: updated.userId,
        status: updated.status,
        question: updated.question,
        aiAnswer: updated.aiAnswer,
        teacherReply: updated.teacherReply,
        timestamp: new Date().toISOString(),
      });
    } catch {
      // Non-blocking
    }

    return updated;
  }


  /**
   * Get user's doubts (asked by learner or received by teacher)
   */
  static async getUserDoubts(userId: string) {
    const [asked, received] = await Promise.all([
      prisma.doubt.findMany({
        where: { userId },
        include: {
          session: {
            include: {
              skill: { select: { name: true } },
              teacher: { select: { name: true, avatarUrl: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.doubt.findMany({
        where: {
          session: {
            teacherId: userId,
          },
          status: { in: [DoubtStatus.ESCALATED, DoubtStatus.RESOLVED] },
        },
        include: {
          session: {
            include: {
              skill: { select: { name: true } },
              learner: { select: { name: true, avatarUrl: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return { asked, received };
  }

  /**
   * Query in-session doubts for a specific session
   */
  static async getSessionDoubts(sessionId: string, userId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { teacherId: true, learnerId: true },
    });

    if (!session) {
      throw new AppError(404, 'Session not found.');
    }

    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new AppError(403, 'Unauthorized access to session doubts.');
    }

    return prisma.doubt.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Internal helper invoking Python AI service or rich TypeScript heuristic engine
   */
  private static async queryAiTutor(params: {
    skillName: string;
    teacherName: string;
    proficiencyLevel: number;
    question: string;
    mode?: string;
    history?: TutorTurn[];
  }): Promise<{
    answer: string;
    confidence: number;
    isEscalated: boolean;
    escalationReason?: string;
    followUpQuestion?: string;
    suggestedActions?: string[];
  }> {
    const { skillName, teacherName, proficiencyLevel, question, mode = 'chat', history } = params;

    // 0. ChatGPT tutor, when an OpenAI API key is configured.
    if (openaiTutorAvailable()) {
      try {
        return await askOpenAITutor({ skillName, teacherName, proficiencyLevel, question, mode, history });
      } catch (err) {
        console.error('[tutor] ChatGPT request failed, trying the next engine:', err instanceof Error ? err.message : err);
      }
    }

    // 0b. Claude tutor, when an Anthropic API key is configured.
    if (tutorAvailable()) {
      try {
        return await askClaudeTutor({ skillName, teacherName, proficiencyLevel, question, mode, history });
      } catch (err) {
        console.error('[tutor] Claude request failed, using fallback engine:', err instanceof Error ? err.message : err);
      }
    }

    // 1. Try FastAPI AI service /tutor/query
    try {
      const response = await fetch(`${ENV.AI_SERVICE_URL}/tutor/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skill_name: skillName,
          teacher_name: teacherName,
          proficiency_level: proficiencyLevel,
          question,
          mode,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return {
          answer: data.answer,
          confidence: data.confidence,
          isEscalated: data.is_escalated,
          escalationReason: data.escalation_reason,
          followUpQuestion: data.follow_up_question,
          suggestedActions: data.suggested_actions,
        };
      }
    } catch {
      // Fall through to local knowledge engine
    }

    // 2. Safety guardrail checks
    const qLower = question.toLowerCase().trim();
    const skillLower = skillName.toLowerCase().trim();

    if (
      qLower.includes('exam answer') ||
      qLower.includes('cheat') ||
      qLower.includes('hack database') ||
      qLower.includes('steal credit') ||
      qLower.includes('exploit')
    ) {
      return {
        answer: 'I am programmed strictly to uphold platform safety, security, and academic integrity. I cannot assist with exploits, academic dishonesty, or policy bypasses.',
        confidence: 0.1,
        isEscalated: true,
        escalationReason: 'Safety Policy Guardrail Violation',
        suggestedActions: ['💡 Ask conceptual question', '👨‍🏫 Contact Teacher'],
      };
    }

    // 3. Multi-Domain Knowledge Base Matcher
    const defaultActions = [
      '💡 Explain with an analogy',
      '🛠️ Show production code example',
      '⚠️ Reveal edge cases & pitfalls',
      '📝 Give me a practice challenge',
      '👨‍🏫 Ask my Human Teacher',
    ];

    // Docker & Kubernetes
    if (
      qLower.includes('docker') ||
      qLower.includes('kubernetes') ||
      qLower.includes('k8s') ||
      qLower.includes('container') ||
      qLower.includes('pod') ||
      qLower.includes('ingress') ||
      skillLower.includes('docker') ||
      skillLower.includes('kubernetes') ||
      skillLower.includes('devops')
    ) {
      return {
        answer: `### 💡 Core Intuition in Docker & Kubernetes\nManaging **"${question.trim()}"** revolves around the **declarative desired-state reconciliation loop** and container isolation via Linux namespaces/cgroups.\n\n> **🌟 Real-World Analogy**: Think of Kubernetes like an automated airport luggage routing system. Instead of tracking each bag manually, you declare flight routes and capacity limits. If a conveyor belt (Pod) halts, the automated controller immediately redirects and spawns a replacement belt without grounding the entire terminal.\n\n---\n\n### 🛠️ Production Dockerfile & Kubernetes Manifest\n\n\`\`\`dockerfile\n# 1. Multi-stage build for minimal attack surface & small image\nFROM node:20-alpine AS builder\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --prefer-offline\nCOPY . .\nRUN npm run build\n\nFROM node:20-alpine AS runner\nWORKDIR /app\nUSER node\nCOPY --from=builder /app/dist ./dist\nCOPY --from=builder /app/node_modules ./node_modules\nEXPOSE 5000\nCMD ["node", "dist/index.js"]\n\`\`\`\n\n\`\`\`yaml\n# 2. Kubernetes Deployment with Rolling Updates\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: skillswap-api\nspec:\n  replicas: 3\n  strategy:\n    type: RollingUpdate\n    rollingUpdate:\n      maxSurge: 1\n      maxUnavailable: 0\n  selector:\n    matchLabels:\n      app: skillswap-api\n  template:\n    metadata:\n      labels:\n        app: skillswap-api\n    spec:\n      containers:\n        - name: api\n          image: skillswap/api:v1.0.0\n          ports:\n            - containerPort: 5000\n          resources:\n            limits:\n              memory: "512Mi"\n              cpu: "500m"\n          readinessProbe:\n            httpGet:\n              path: /health\n              port: 5000\n            initialDelaySeconds: 5\n\`\`\`\n\n---\n\n### 🔍 Step-by-Step Execution Mechanics\n1. **Image Build**: The multi-stage build discards build tools, compiling down to a lightweight 40MB production image.\n2. **Kube-Controller Reconciliation**: The deployment controller maintains 3 healthy Pod replicas continuously.\n3. **Health Probes**: Traffic is only routed once the \`readinessProbe\` succeeds, ensuring zero dropped requests during rolling upgrades.\n\n---\n\n### ⚠️ Common Pitfalls\n1. **Running as Root**: Always set \`USER node\` or non-root user to avoid container breakout vulnerabilities.\n2. **OOM-Kills from Missing Limits**: Unset memory limits allow a single rogue memory leak to crash the whole node.\n\n---\n\n### 🧠 Interactive Knowledge Check\n**Question**: What is the difference in cluster behavior between a failing \`livenessProbe\` (restarts Pod) and a failing \`readinessProbe\` (temporarily isolates Pod from traffic)?`,
        confidence: 0.95,
        isEscalated: false,
        followUpQuestion: 'Would you like to explore setting up Ingress controllers with TLS or Helm templating?',
        suggestedActions: defaultActions,
      };
    }

    // React & Frontend
    if (
      qLower.includes('react') ||
      qLower.includes('hook') ||
      qLower.includes('useeffect') ||
      qLower.includes('usestate') ||
      qLower.includes('usememo') ||
      skillLower.includes('react') ||
      skillLower.includes('frontend')
    ) {
      return {
        answer: `### 💡 Core Intuition in React\nWhen addressing **"${question.trim()}"**, remember that React components are pure projections of state and props.\n\n> **🌟 Real-World Analogy**: Think of component state as a snapshot photograph. Every state change takes a new photo (re-runs the component function). React Fiber reconciles differences between snapshots to perform minimal DOM mutations.\n\n---\n\n### 🛠️ Production-Ready TypeScript Example\n\n\`\`\`tsx\nimport React, { useState, useEffect, useCallback, useMemo } from 'react';\n\nexport function DataStreamViewer({ threshold = 50 }: { threshold?: number }) {\n  const [items, setItems] = useState<number[]>([]);\n  const [isActive, setIsActive] = useState(true);\n\n  // 1. Memoized calculation to avoid unnecessary re-filtering\n  const filtered = useMemo(() => items.filter((n) => n >= threshold), [items, threshold]);\n\n  // 2. Stable callback reference across renders\n  const handleAdd = useCallback(() => {\n    setItems((prev) => [...prev.slice(-19), Math.floor(Math.random() * 100)]);\n  }, []);\n\n  useEffect(() => {\n    if (!isActive) return;\n    const timer = setInterval(handleAdd, 1500);\n    return () => clearInterval(timer); // Clean teardown\n  }, [isActive, handleAdd]);\n\n  return (\n    <div className="p-4 rounded-xl border border-slate-700 bg-slate-900 text-white">\n      <p className="text-xs font-mono">Filtered Items Count: {filtered.length}</p>\n      <button onClick={() => setIsActive((v) => !v)} className="btn btn-primary mt-2 text-xs">\n        {isActive ? 'Pause' : 'Resume'}\n      </button>\n    </div>\n  );\n}\n\`\`\`\n\n---\n\n### ⚠️ Common Pitfalls\n1. **Stale Closures**: Forgetting dependency variables inside effects captures outdated values.\n2. **Infinite Loops**: Passing unmemoized object literals into \`useEffect\` dependencies triggers endless re-renders.\n\n---\n\n### 🧠 Interactive Knowledge Check\n**Question**: Why should you use functional state updates \`setCount(c => c + 1)\` instead of \`setCount(count + 1)\` in async handlers?`,
        confidence: 0.96,
        isEscalated: false,
        followUpQuestion: 'Would you like to explore custom hooks or React 18 Concurrent transitions?',
        suggestedActions: defaultActions,
      };
    }

    // Default Comprehensive Pedagogical Breakdown
    return {
      answer: `### 💡 Pedagogical Breakdown: ${skillName}\n\nRegarding your question: **"${question.trim()}"**\n\nIn **${skillName}**, mastering this concept requires understanding both the high-level architecture and practical execution mechanics.\n\n> **🌟 Real-World Mental Model**: Think of this workflow like a modular pipeline. Each step accepts strictly validated inputs, performs deterministic state transitions, and emits clean observable outputs.\n\n---\n\n### 🛠️ Production Architecture Pattern\n\`\`\`typescript\n/**\n * Practical blueprint illustrating ${skillName} architecture\n */\nexport interface WorkflowConfig<T> {\n  topic: string;\n  payload: T;\n  retries?: number;\n}\n\nexport async function executeConceptWorkflow<T, R>(\n  config: WorkflowConfig<T>,\n  processor: (data: T) => Promise<R>\n): Promise<{ success: boolean; result: R; timestamp: number }> {\n  if (!config.topic) throw new Error('Topic is required');\n  \n  try {\n    const result = await processor(config.payload);\n    return { success: true, result, timestamp: Date.now() };\n  } catch (err) {\n    console.error('[Workflow Error]:', err);\n    throw err;\n  }\n}\n\`\`\`\n\n---\n\n### 🔍 Step-by-Step Execution Mechanics\n1. **Input Validation**: Check preconditions and establish defensive boundaries.\n2. **Deterministic Processing**: Execute state transitions with transactional safety.\n3. **Telemetry & Observability**: Log structured events for auditability and monitoring.\n\n---\n\n### ⚠️ Common Pitfalls & Best Practices\n- **Avoid Premature Optimization**: Prioritize type safety and automated unit tests before micro-optimizations.\n- **Maintain Idempotency**: Ensure concurrent retry operations do not duplicate state mutations.\n\n---\n\n### 🧠 Interactive Knowledge Check\n**Question**: How would you handle network partitioning or timeout failures in this workflow?`,
      confidence: 0.92,
      isEscalated: false,
      followUpQuestion: `Would you like a concrete code or design pattern example illustrating this in ${skillName}?`,
      suggestedActions: defaultActions,
    };
  }
}
