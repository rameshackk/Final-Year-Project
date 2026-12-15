import { useState } from 'react';
import { useSessionDoubts, useDoubtMutations } from '../../features/doubts/useDoubts.js';
import { DoubtStatus } from '@skillswap/shared-types';
import { MarkdownRenderer } from '../common/MarkdownRenderer.js';
import {
  Sparkles,
  Send,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  MessageSquare,
  Bot,
  User,
} from 'lucide-react';

interface DoubtPanelProps {
  sessionId: string;
  skillId: string;
  skillName: string;
  isTeacher: boolean;
}

export function DoubtPanel({ sessionId, skillId, skillName, isTeacher }: DoubtPanelProps) {
  const { data: doubts = [], isLoading } = useSessionDoubts(sessionId);
  const { askDoubt, escalateDoubt, replyToDoubt, isAsking } = useDoubtMutations();

  const [question, setQuestion] = useState('');
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isAsking) return;

    try {
      await askDoubt({
        skillId,
        question: question.trim(),
        sessionId,
      });
      setQuestion('');
    } catch {
      // Error handled by query/mutation
    }
  };

  const handleReply = async (doubtId: string) => {
    const text = replyTextMap[doubtId];
    if (!text || !text.trim()) return;

    try {
      await replyToDoubt({ id: doubtId, replyText: text.trim() });
      setReplyTextMap((prev) => ({ ...prev, [doubtId]: '' }));
    } catch {
      // Handled
    }
  };

  return (
    <div className="flex flex-col h-full bg-paper border-l border-slate-border w-80 sm:w-96 text-xs">
      {/* Header */}
      <div className="p-3 border-b border-slate-border bg-paper-subtle flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Bot className="w-4 h-4 text-exchange" />
          <h3 className="font-display font-semibold text-ink">
            AI Tutor Doubt Panel
          </h3>
        </div>
        <div className="flex items-center space-x-1 font-mono text-[10px] text-slate bg-paper px-2 py-0.5 rounded border border-slate-border">
          <span>{doubts.length}/20 Qs</span>
        </div>
      </div>

      {/* Doubts Thread Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {isLoading ? (
          <div className="text-center py-8 text-slate">Loading doubts...</div>
        ) : doubts.length === 0 ? (
          <div className="text-center py-8 space-y-2 text-slate">
            <HelpCircle className="w-8 h-8 text-slate/40 mx-auto" />
            <p className="font-medium text-ink">No in-session doubts yet</p>
            <p className="text-[11px] max-w-xs mx-auto">
              Learners can ask real-time questions here. The AI tutor answers within scope, or escalates directly to the teacher.
            </p>
          </div>
        ) : (
          doubts.map((doubt) => {
            const isEscalated = doubt.status === DoubtStatus.ESCALATED;
            const isResolved = doubt.status === DoubtStatus.RESOLVED;

            return (
              <div
                key={doubt.id}
                className="p-3 rounded-card bg-paper-subtle border border-slate-border space-y-2"
              >
                {/* Question */}
                <div className="flex items-start space-x-2">
                  <User className="w-3.5 h-3.5 text-slate mt-0.5 shrink-0" />
                  <p className="font-semibold text-ink leading-tight">{doubt.question}</p>
                </div>

                {/* AI Answer Card */}
                {doubt.aiAnswer && (
                  <div className="pl-4 border-l-2 border-exchange/40 space-y-1.5 py-0.5">
                    <div className="flex items-center justify-between text-[10px] text-slate">
                      <span className="flex items-center space-x-1 font-medium text-exchange">
                        <Sparkles className="w-3 h-3" />
                        <span>Claude AI Tutor</span>
                      </span>
                      {doubt.aiConfidence && (
                        <span className="font-mono tabular-nums">
                          {(doubt.aiConfidence * 100).toFixed(0)}% Confidence
                        </span>
                      )}
                    </div>
                    <MarkdownRenderer content={doubt.aiAnswer} className="text-[11px]" />
                  </div>
                )}

                {/* Escalation or Resolved Status */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-border text-[11px]">
                  {isResolved ? (
                    <span className="badge bg-emerald-50 text-exchange border-emerald-200 flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Resolved by Teacher</span>
                    </span>
                  ) : isEscalated ? (
                    <span className="badge bg-amber-50 text-amber-900 border-amber-300 flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>Escalated to Teacher</span>
                    </span>
                  ) : (
                    !isTeacher && (
                      <button
                        onClick={() => escalateDoubt(doubt.id)}
                        className="text-exchange font-semibold hover:underline flex items-center space-x-1 text-[11px]"
                      >
                        <ArrowUpRight className="w-3 h-3" />
                        <span>Ask My Teacher</span>
                      </button>
                    )
                  )}
                </div>

                {/* Teacher Reply Section */}
                {doubt.teacherReply && (
                  <div className="p-2 bg-exchange/5 rounded border border-exchange/20 space-y-1 mt-2">
                    <div className="flex items-center space-x-1.5 font-semibold text-exchange text-[11px]">
                      <MessageSquare className="w-3 h-3" />
                      <span>Teacher Response:</span>
                    </div>
                    <p className="text-[11px] text-ink">{doubt.teacherReply}</p>
                  </div>
                )}

                {/* Teacher In-line Reply Input (for escalated doubts) */}
                {isTeacher && isEscalated && !doubt.teacherReply && (
                  <div className="pt-2 space-y-1.5">
                    <textarea
                      rows={2}
                      placeholder="Write response to your learner..."
                      value={replyTextMap[doubt.id] || ''}
                      onChange={(e) =>
                        setReplyTextMap((prev) => ({ ...prev, [doubt.id]: e.target.value }))
                      }
                      className="input w-full text-xs"
                    />
                    <button
                      onClick={() => handleReply(doubt.id)}
                      className="btn btn-primary text-xs px-3 py-1 w-full flex items-center justify-center space-x-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send Teacher Clarification</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Question Submission Input (Learner view) */}
      {!isTeacher && (
        <form onSubmit={handleAsk} className="p-3 border-t border-slate-border bg-paper space-y-2">
          <div className="relative">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask a question about ${skillName}...`}
              disabled={isAsking || doubts.length >= 20}
              className="input w-full pr-8 text-xs"
            />
            <button
              type="submit"
              disabled={isAsking || !question.trim() || doubts.length >= 20}
              className="absolute right-2 top-2 text-exchange disabled:text-slate-border"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate">
            <span>Scoped to {skillName}</span>
            <span>Guardrail rate limit: 20 Qs</span>
          </div>
        </form>
      )}
    </div>
  );
}
