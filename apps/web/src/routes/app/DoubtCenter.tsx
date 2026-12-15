import { useState, useRef, useEffect } from 'react';
import { AppShell } from '../../components/layout/AppShell.js';
import { useMyDoubts, useDoubtMutations } from '../../features/doubts/useDoubts.js';
import { useSkills } from '../../features/skills/useSkills.js';
import { useSessions } from '../../features/sessions/useSessions.js';
import { doubtsApi, PreSessionDigest, AskDoubtResponse } from '../../features/doubts/doubtsApi.js';
import { MarkdownRenderer } from '../../components/common/MarkdownRenderer.js';
import { DoubtStatus, SessionState } from '@skillswap/shared-types';
import {
  Sparkles,
  HelpCircle,
  MessageSquare,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Send,
  Calendar,
  FileText,
  User,
  ShieldCheck,
  ChevronRight,
  BookOpen,
  Bot,
  Copy,
  Check,
  RefreshCw,
  Zap,
  ArrowRight,
  Flame,
  Layers,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  confidence?: number;
  isEscalated?: boolean;
  status?: DoubtStatus;
  suggestedActions?: string[];
  followUpQuestion?: string;
  doubtId?: string;
}

export function DoubtCenter() {
  const [tab, setTab] = useState<'chat' | 'history' | 'received' | 'agendas'>('chat');
  const { data: doubtsData, isLoading } = useMyDoubts();
  const { skills = [] } = useSkills();
  const { sessions = [] } = useSessions({ state: SessionState.SCHEDULED });
  const { askDoubt, escalateDoubt, replyToDoubt, isAsking } = useDoubtMutations();

  const askedDoubts = doubtsData?.asked || [];
  const receivedDoubts = doubtsData?.received || [];

  // Selected Skill context
  const [selectedSkillId, setSelectedSkillId] = useState<string>('');
  const [promptMode, setPromptMode] = useState<'chat' | 'socratic' | 'practice' | 'analogy' | 'pitfalls'>('chat');
  const [inputQuestion, setInputQuestion] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Active Chat Stream state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Set default skill on initial load
  useEffect(() => {
    if (skills.length > 0 && !selectedSkillId) {
      setSelectedSkillId(skills[0].id);
    }
  }, [skills, selectedSkillId]);

  // Scroll to bottom when messages update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAsking]);

  // Teacher Reply Map
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  // Agenda Digest Viewer State
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [digest, setDigest] = useState<PreSessionDigest | null>(null);
  const [isDigestLoading, setIsDigestLoading] = useState(false);

  const currentSkill = skills.find((s) => s.id === selectedSkillId) || skills[0];

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputQuestion).trim();
    if (!query || isAsking || !selectedSkillId) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInputQuestion('');

    try {
      const rawRes = await askDoubt({
        skillId: selectedSkillId,
        question: query,
        mode: promptMode,
      });

      const response: AskDoubtResponse = (rawRes as any)?.data ?? rawRes;
      const doubt = response?.doubt ?? (response as any);

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        doubtId: doubt?.id,
        sender: 'assistant',
        content: doubt?.aiAnswer || (response as any)?.aiAnswer || 'I have analyzed your query.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidence: doubt?.aiConfidence || (response as any)?.aiConfidence || 0.94,
        isEscalated: response?.isEscalated || false,
        status: doubt?.status,
        suggestedActions: response?.suggestedActions || (response as any)?.suggested_actions || [
          '💡 Explain with an analogy',
          '🛠️ Show production code example',
          '⚠️ Reveal edge cases & pitfalls',
          '📝 Give me a practice challenge',
          '👨‍🏫 Ask my Human Teacher',
        ],
        followUpQuestion: response?.followUpQuestion || (response as any)?.follow_up_question,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error('AI Tutor Query Error:', err);
      const errorMessage: ChatMessage = {
        id: crypto.randomUUID(),
        sender: 'assistant',
        content: 'Apologies, I encountered a temporary connection glitch while processing your request. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidence: 0,
      };
      setMessages((prev) => [...prev, errorMessage]);
    }
  };

  const handleQuickChipClick = (suggestion: string) => {
    const cleanPrompt = suggestion.replace(/^[\p{Emoji}\s]+/u, '').trim();
    handleSendMessage(cleanPrompt);
  };

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleFetchDigest = async (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setIsDigestLoading(true);
    try {
      const res = await doubtsApi.getSessionDigest(sessionId);
      setDigest(res);
    } finally {
      setIsDigestLoading(false);
    }
  };

  const handleReplySubmit = async (doubtId: string) => {
    const text = replyMap[doubtId];
    if (!text || !text.trim()) return;

    await replyToDoubt({ id: doubtId, replyText: text.trim() });
    setReplyMap((prev) => ({ ...prev, [doubtId]: '' }));
  };

  const handleLoadPastDoubt = (doubt: any) => {
    setTab('chat');
    setSelectedSkillId(doubt.skillId);
    setMessages([
      {
        id: crypto.randomUUID(),
        sender: 'user',
        content: doubt.question,
        timestamp: new Date(doubt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      {
        id: crypto.randomUUID(),
        doubtId: doubt.id,
        sender: 'assistant',
        content: doubt.aiAnswer || 'No response recorded.',
        timestamp: new Date(doubt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidence: doubt.aiConfidence || 0.9,
        status: doubt.status,
        suggestedActions: [
          '💡 Explain with an analogy',
          '🛠️ Show production code example',
          '⚠️ Reveal edge cases & pitfalls',
          '📝 Give me a practice challenge',
          '👨‍🏫 Ask my Human Teacher',
        ],
      },
    ]);
  };

  return (
    <AppShell title="AI Doubt Center">
      <div className="space-y-6">
        {/* Hero Header Card */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-paper-pure to-teal-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/20 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm">
          <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-700 to-teal-500 text-white flex items-center justify-center shadow-md shadow-teal-700/20 shrink-0">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center space-x-2.5">
                  <h2 className="font-display font-bold text-xl text-ink tracking-tight">
                    AI Pedagogical Doubt Center
                  </h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 border border-teal-600/30">
                    <Zap className="w-3 h-3 mr-1 text-amber-500" />
                    Claude AI Tutor
                  </span>
                </div>
                <p className="text-xs text-slate max-w-2xl leading-relaxed">
                  Deep pedagogical breakdowns, production-grade code examples, intuitive real-world analogies, and seamless one-click escalation to your human session teacher.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3 self-start md:self-auto shrink-0">
              <div className="flex items-center space-x-2 text-xs font-semibold text-teal-800 dark:text-teal-300 bg-teal-500/10 px-3.5 py-2 rounded-xl border border-teal-500/20 shadow-xs">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Rate-Limited Guardrail Active</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation Controls */}
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
          <div className="inline-flex p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-xl space-x-1 text-xs">
            <button
              onClick={() => setTab('chat')}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                tab === 'chat'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 font-semibold shadow-sm'
                  : 'text-slate hover:text-ink'
              }`}
            >
              <Bot className="w-4 h-4 text-teal-600" />
              <span>Live AI Tutor Canvas</span>
            </button>
            <button
              onClick={() => setTab('history')}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                tab === 'history'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 font-semibold shadow-sm'
                  : 'text-slate hover:text-ink'
              }`}
            >
              <HelpCircle className="w-4 h-4 text-slate" />
              <span>My Inquiries ({askedDoubts.length})</span>
            </button>
            <button
              onClick={() => setTab('received')}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                tab === 'received'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 font-semibold shadow-sm'
                  : 'text-slate hover:text-ink'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-slate" />
              <span>Teacher Inbox ({receivedDoubts.length})</span>
            </button>
            <button
              onClick={() => setTab('agendas')}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                tab === 'agendas'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 font-semibold shadow-sm'
                  : 'text-slate hover:text-ink'
              }`}
            >
              <Calendar className="w-4 h-4 text-slate" />
              <span>Pre-Session Agendas</span>
            </button>
          </div>
        </div>

        {/* TAB 1: CHATGPT-STYLE AI TUTOR CANVAS */}
        {tab === 'chat' && (
          <div className="grid grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Controls, Modality & Presets (4 Columns) */}
            <div className="col-span-12 lg:col-span-4 space-y-4">
              {/* Skill Context Box */}
              <div className="card-surface p-5 space-y-4 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-ink flex items-center justify-between">
                    <span className="flex items-center space-x-1.5">
                      <BookOpen className="w-4 h-4 text-teal-600" />
                      <span>Skill Learning Domain</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      {skills.length} Available
                    </span>
                  </label>
                  <select
                    value={selectedSkillId}
                    onChange={(e) => setSelectedSkillId(e.target.value)}
                    className="input w-full text-xs font-semibold py-2 px-3 rounded-xl border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-teal-500/20"
                  >
                    {skills.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.category})
                      </option>
                    ))}
                  </select>
                  {currentSkill && (
                    <div className="p-2.5 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-600/10 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                      <strong>Focus:</strong> {currentSkill.description || `Specialized pedagogy in ${currentSkill.name}`}
                    </div>
                  )}
                </div>

                <hr className="border-slate-100 dark:border-slate-800" />

                {/* Response Modalities Radio Cards */}
                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-ink flex items-center space-x-1.5">
                    <Flame className="w-4 h-4 text-amber-500" />
                    <span>Tutor Response Style</span>
                  </label>
                  <div className="space-y-1.5 text-xs">
                    {[
                      { id: 'chat', label: '💡 Deep Pedagogical Breakdown', desc: 'Concept + Code + Analogy' },
                      { id: 'analogy', label: '🌟 Intuitive Metaphor & ELI5', desc: 'Simple real-world models' },
                      { id: 'practice', label: '📝 Practice Problem & Quiz', desc: 'Interactive skill check' },
                      { id: 'pitfalls', label: '⚠️ Edge Cases & Pitfalls', desc: 'Bug prevention' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setPromptMode(m.id as any)}
                        className={`w-full text-left p-3 rounded-xl border transition-all ${
                          promptMode === m.id
                            ? 'border-teal-600 bg-teal-50/50 dark:bg-teal-950/40 text-ink shadow-xs ring-1 ring-teal-500/30'
                            : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate'
                        }`}
                      >
                        <div className="text-xs font-semibold text-ink">{m.label}</div>
                        <div className="text-[11px] text-slate mt-0.5">{m.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-100 dark:border-slate-800" />

                {/* Quick Prompts Presets */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-ink flex items-center space-x-1.5">
                    <Layers className="w-4 h-4 text-teal-600" />
                    <span>Quick Prompts</span>
                  </div>
                  <div className="flex flex-col space-y-1.5">
                    {[
                      `Explain core architecture of ${currentSkill?.name || 'this skill'}`,
                      `What are common pitfalls in ${currentSkill?.name || 'this skill'}?`,
                      `Give me a production code snippet in ${currentSkill?.name || 'this skill'}`,
                      `Test my knowledge with an interview challenge`,
                    ].map((preset, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(preset)}
                        className="text-left text-[11px] p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:text-teal-700 dark:hover:text-teal-300 transition-all border border-slate-200/70 dark:border-slate-700/60 text-slate flex items-center justify-between group shadow-2xs"
                      >
                        <span className="line-clamp-1 pr-2">{preset}</span>
                        <ArrowRight className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all text-teal-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setMessages([])}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center justify-center space-x-1.5 text-slate hover:text-ink transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Clear Conversation Canvas</span>
                </button>
              </div>
            </div>

            {/* Main AI tutor conversational canvas (8 Columns) */}
            <div className="col-span-12 lg:col-span-8 card-surface flex flex-col h-[740px] overflow-hidden border border-slate-200/80 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 shadow-sm">
              {/* Chat Canvas Header */}
              <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-700 to-teal-500 flex items-center justify-center text-white shadow-sm shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-xs text-ink flex items-center space-x-2">
                      <span>AI Doubt Clearance Assistant</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    </h3>
                    <p className="text-[10px] text-slate">
                      Active Domain: <strong className="text-teal-700 dark:text-teal-300 font-semibold">{currentSkill?.name || 'General Engineering'}</strong>
                    </p>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate bg-white dark:bg-slate-900 px-3 py-1 rounded-full border border-slate-200/80 dark:border-slate-700 shadow-2xs">
                  Rate Limit: 20 Qs / Session
                </div>
              </div>

              {/* Chat Messages Stream */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#fbfaf8] dark:bg-slate-950/40">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-12 max-w-md mx-auto">
                    <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-teal-600/20 to-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-600 shadow-sm">
                      <Sparkles className="w-8 h-8 animate-bounce" />
                    </div>
                    <div className="space-y-1.5">
                      <h4 className="font-display font-bold text-base text-ink">
                        How can I assist your {currentSkill?.name || 'skill'} mastery?
                      </h4>
                      <p className="text-xs text-slate leading-relaxed">
                        Ask any conceptual doubt, request an architecture breakdown, explore edge cases, or ask for an interactive practice quiz.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 w-full">
                      {[
                        { title: '💡 Explain with an Analogy', text: `Explain how ${currentSkill?.name || 'this topic'} works in simple terms with an analogy.` },
                        { title: '🛠️ Production Code', text: `Show me an end-to-end production TypeScript/Python pattern in ${currentSkill?.name || 'this topic'}.` },
                        { title: '⚠️ Common Bugs & Pitfalls', text: `What are the top 3 mistakes engineers make when using ${currentSkill?.name || 'this topic'}?` },
                        { title: '🧠 Practice Knowledge Quiz', text: `Give me a conceptual practice challenge to test my understanding.` },
                      ].map((item, i) => (
                        <button
                          key={i}
                          onClick={() => handleSendMessage(item.text)}
                          className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500/50 hover:bg-teal-50/30 dark:hover:bg-teal-950/30 text-left transition-all text-xs space-y-1 shadow-xs group"
                        >
                          <div className="font-semibold text-ink group-hover:text-teal-700 dark:group-hover:text-teal-300 text-[11px] flex items-center justify-between">
                            <span>{item.title}</span>
                            <ArrowRight className="w-3 h-3 text-teal-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          <div className="text-[10px] text-slate line-clamp-2 leading-relaxed">
                            {item.text}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-1.5`}
                    >
                      {/* Sender Meta */}
                      <div className="flex items-center space-x-2 text-[10px] text-slate px-1">
                        {msg.sender === 'user' ? (
                          <>
                            <span className="font-semibold text-ink">You (Learner)</span>
                            <span>• {msg.timestamp}</span>
                            <User className="w-3.5 h-3.5 text-slate" />
                          </>
                        ) : (
                          <>
                            <Bot className="w-3.5 h-3.5 text-teal-600" />
                            <span className="font-semibold text-teal-700 dark:text-teal-400">
                              SkillSwap AI Tutor Engine
                            </span>
                            {msg.confidence !== undefined && (
                              <span className="px-2 py-0.5 rounded-full bg-teal-100/80 dark:bg-teal-950 text-teal-800 dark:text-teal-300 font-mono text-[9px] font-semibold">
                                {(msg.confidence * 100).toFixed(0)}% Conf
                              </span>
                            )}
                            <span>• {msg.timestamp}</span>
                          </>
                        )}
                      </div>

                      {/* Bubble Container */}
                      <div
                        className={`max-w-3xl rounded-2xl p-5 text-xs leading-relaxed ${
                          msg.sender === 'user'
                            ? 'bg-exchange text-white rounded-tr-xs shadow-sm font-medium'
                            : 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-ink rounded-tl-xs shadow-sm space-y-4'
                        }`}
                      >
                        {msg.sender === 'user' ? (
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        ) : (
                          <>
                            {/* Rich Markdown Output */}
                            <MarkdownRenderer content={msg.content} />

                            {/* Message Actions & Suggested Chips */}
                            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                              {/* Suggested Prompt Chips */}
                              {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                                <div className="space-y-2">
                                  <div className="text-[10px] font-bold text-slate uppercase tracking-wider flex items-center space-x-1">
                                    <Sparkles className="w-3 h-3 text-teal-600" />
                                    <span>Interactive Follow-Ups:</span>
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {msg.suggestedActions.map((sug, sIdx) => (
                                      <button
                                        key={sIdx}
                                        onClick={() => handleQuickChipClick(sug)}
                                        className="text-[11px] px-3 py-1.5 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-teal-500 hover:text-teal-700 hover:bg-teal-50/50 dark:hover:bg-teal-950/50 transition-all font-medium text-ink flex items-center space-x-1 shadow-2xs active:scale-98"
                                      >
                                        <span>{sug}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Action Buttons Bar */}
                              <div className="flex items-center justify-between pt-1 text-[11px]">
                                <button
                                  onClick={() => handleCopyText(msg.content, msg.id)}
                                  className="text-slate hover:text-ink flex items-center space-x-1.5 text-xs font-medium py-1 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                  {copiedId === msg.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                                      <span className="text-emerald-500 font-semibold">Copied!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy Answer</span>
                                    </>
                                  )}
                                </button>

                                {msg.doubtId && (
                                  <button
                                    onClick={() => escalateDoubt(msg.doubtId!)}
                                    className="text-teal-700 dark:text-teal-400 hover:underline font-semibold flex items-center space-x-1.5 text-xs py-1 px-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-600/20"
                                  >
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                    <span>Escalate to Human Teacher</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}

                {/* Thinking Indicator */}
                {isAsking && (
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm animate-pulse">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="p-4 rounded-2xl rounded-tl-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate flex items-center space-x-2.5 shadow-sm">
                      <Sparkles className="w-4 h-4 text-teal-600 animate-spin" />
                      <span className="font-medium text-ink">Analyzing requirement & generating pedagogical breakdown...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input Container */}
              <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="space-y-2"
                >
                  <div className="relative rounded-2xl border border-slate-300 dark:border-slate-700 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-500/20 bg-slate-50/50 dark:bg-slate-800/40 transition-all shadow-xs">
                    <textarea
                      rows={2}
                      value={inputQuestion}
                      onChange={(e) => setInputQuestion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder={`Ask a question about ${currentSkill?.name || 'this skill'} (e.g. "How does reconciliation work in React?")`}
                      disabled={isAsking}
                      className="w-full p-3.5 bg-transparent text-xs text-ink placeholder:text-slate focus:outline-none resize-none font-medium"
                    />
                    <div className="flex items-center justify-between px-3.5 py-2 border-t border-slate-200/60 dark:border-slate-700/60 text-[11px] text-slate">
                      <span className="text-[10px]">
                        Press <kbd className="font-mono px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 font-semibold text-slate-700 dark:text-slate-300">Enter ↵</kbd> to send, <kbd className="font-mono px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 font-semibold text-slate-700 dark:text-slate-300">Shift + Enter</kbd> for newline
                      </span>
                      <button
                        type="submit"
                        disabled={isAsking || !inputQuestion.trim()}
                        className="btn btn-primary text-xs px-4 py-1.5 flex items-center space-x-1.5 disabled:opacity-50 shadow-sm rounded-xl font-semibold"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Ask AI</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PAST INQUIRIES */}
        {tab === 'history' && (
          <div className="space-y-4">
            {isLoading ? (
              <div className="card-surface p-12 text-center text-slate text-xs">
                Loading pedagogical inquiry history...
              </div>
            ) : askedDoubts.length === 0 ? (
              <div className="card-surface p-12 text-center space-y-2 rounded-2xl">
                <HelpCircle className="w-10 h-10 text-slate/40 mx-auto" />
                <p className="font-bold text-ink text-sm">No past doubts recorded yet</p>
                <p className="text-xs text-slate max-w-sm mx-auto">
                  Ask your first question in the AI Tutor Chat tab to start your pedagogical learning history.
                </p>
              </div>
            ) : (
              askedDoubts.map((d) => (
                <div key={d.id} className="card-surface p-5 space-y-3.5 border border-slate-200/80 dark:border-slate-800 rounded-2xl hover:border-teal-500/40 transition-all bg-white dark:bg-slate-900 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center space-x-2">
                      <span className="font-display font-bold text-sm text-ink">
                        {d.question}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {d.status === DoubtStatus.RESOLVED ? (
                        <span className="badge bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-semibold">
                          Resolved by Teacher
                        </span>
                      ) : d.status === DoubtStatus.ESCALATED ? (
                        <span className="badge bg-amber-50 text-amber-900 border-amber-300 text-xs font-semibold">
                          Escalated to Teacher
                        </span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate text-xs font-medium">
                          AI Answered
                        </span>
                      )}
                      <button
                        onClick={() => handleLoadPastDoubt(d)}
                        className="py-1 px-3 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-semibold hover:bg-teal-100 transition-colors flex items-center space-x-1"
                      >
                        <span>Open in Canvas</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {d.aiAnswer && (
                    <div className="pl-4 border-l-3 border-teal-500 space-y-1">
                      <div className="flex items-center space-x-1 text-[11px] text-teal-600 font-semibold mb-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Tutor Breakdown:</span>
                      </div>
                      <MarkdownRenderer content={d.aiAnswer} />
                    </div>
                  )}

                  {d.teacherReply && (
                    <div className="p-3.5 bg-teal-50/50 dark:bg-teal-950/30 rounded-xl border border-teal-600/20 space-y-1">
                      <div className="flex items-center space-x-1.5 text-xs text-teal-700 dark:text-teal-300 font-bold">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Teacher Response:</span>
                      </div>
                      <p className="text-xs text-ink leading-relaxed">{d.teacherReply}</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: TEACHER INBOX */}
        {tab === 'received' && (
          <div className="space-y-4">
            {receivedDoubts.length === 0 ? (
              <div className="card-surface p-12 text-center space-y-2 rounded-2xl">
                <CheckCircle2 className="w-10 h-10 text-teal-600 mx-auto" />
                <p className="font-bold text-ink text-sm">All Clear!</p>
                <p className="text-xs text-slate max-w-sm mx-auto">
                  No pending student inquiries or escalated doubts at this time.
                </p>
              </div>
            ) : (
              receivedDoubts.map((d) => (
                <div key={d.id} className="card-surface p-5 space-y-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-slate" />
                      <span className="font-display font-bold text-sm text-ink">
                        Question: {d.question}
                      </span>
                    </div>
                    <span className="badge bg-amber-50 text-amber-900 border-amber-300 text-xs font-semibold">
                      Needs Teacher Clarification
                    </span>
                  </div>

                  {d.aiAnswer && (
                    <div className="pl-4 border-l-3 border-slate-300 space-y-1 text-xs text-slate">
                      <span className="font-bold text-[11px] text-slate-700 dark:text-slate-300">Initial AI Suggestion:</span>
                      <MarkdownRenderer content={d.aiAnswer} />
                    </div>
                  )}

                  {d.teacherReply ? (
                    <div className="p-3.5 bg-teal-50/50 dark:bg-teal-950/30 rounded-xl border border-teal-600/20 text-xs">
                      <span className="font-bold text-teal-700 dark:text-teal-300">Your Answer: </span>
                      <span>{d.teacherReply}</span>
                    </div>
                  ) : (
                    <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <label className="text-xs font-bold text-ink block">
                        Your Direct Answer as Teacher:
                      </label>
                      <textarea
                        rows={3}
                        value={replyMap[d.id] || ''}
                        onChange={(e) =>
                          setReplyMap((prev) => ({ ...prev, [d.id]: e.target.value }))
                        }
                        placeholder="Provide clear pedagogical guidance to your student..."
                        className="input w-full text-xs rounded-xl p-3"
                      />
                      <div className="flex justify-end">
                        <button
                          onClick={() => handleReplySubmit(d.id)}
                          disabled={!replyMap[d.id]?.trim()}
                          className="btn btn-primary text-xs px-4 py-2 flex items-center space-x-1.5 rounded-xl font-semibold"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit Clarification</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: PRE-SESSION AGENDAS */}
        {tab === 'agendas' && (
          <div className="grid grid-cols-12 gap-6">
            {/* Session Selector */}
            <div className="col-span-12 lg:col-span-4 card-surface p-5 space-y-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <h3 className="font-display font-bold text-sm text-ink flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-teal-600" />
                <span>Scheduled Sessions</span>
              </h3>
              <p className="text-xs text-slate">
                Select an upcoming scheduled session to synthesize an AI-generated teaching agenda.
              </p>

              {sessions.length === 0 ? (
                <p className="text-xs text-slate italic py-4">No scheduled sessions active.</p>
              ) : (
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleFetchDigest(s.id)}
                      className={`w-full p-3.5 rounded-xl text-left text-xs transition-all border ${
                        selectedSessionId === s.id
                          ? 'border-teal-600 bg-teal-50/50 dark:bg-teal-950/40 font-semibold text-ink ring-1 ring-teal-500/20'
                          : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-ink">{s.skill?.name}</span>
                        <ChevronRight className="w-4 h-4 text-teal-600" />
                      </div>
                      <p className="text-[10px] text-slate mt-1 font-mono">ID: #{s.id.slice(-6)}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Agenda View */}
            <div className="col-span-12 lg:col-span-8 space-y-4">
              {isDigestLoading ? (
                <div className="card-surface p-12 text-center text-slate text-xs rounded-2xl">
                  Generating pre-session agenda digest...
                </div>
              ) : digest ? (
                <div className="card-surface p-6 space-y-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5">
                    <div>
                      <h3 className="font-display font-bold text-base text-ink">
                        Pre-Session Teaching Agenda: {digest.skillName}
                      </h3>
                      <p className="text-xs text-slate mt-0.5">
                        Teacher: {digest.teacherName} • Learner: {digest.learnerName}
                      </p>
                    </div>
                    <span className="badge bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 border-teal-600/30 text-xs font-semibold px-3 py-1">
                      {digest.doubtCount} Student Inquiries Analyzed
                    </span>
                  </div>

                  {/* Summary */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs text-ink leading-relaxed">
                    <strong>Pedagogical Objective: </strong>
                    {digest.agenda.summary}
                  </div>

                  {/* Focus Areas */}
                  <div className="space-y-2.5">
                    <h4 className="font-display font-bold text-xs text-ink flex items-center space-x-2">
                      <BookOpen className="w-4 h-4 text-teal-600" />
                      <span>Key Inquiry & Focus Topics</span>
                    </h4>
                    <ul className="space-y-2 text-xs text-slate">
                      {digest.agenda.focusAreas.map((f, i) => (
                        <li key={i} className="flex items-center space-x-2.5">
                          <span className="w-2 h-2 rounded-full bg-teal-600 shrink-0" />
                          <span className="text-ink font-medium">{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 60-Minute Allocation Breakdown */}
                  <div className="space-y-2.5">
                    <h4 className="font-display font-bold text-xs text-ink flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-teal-600" />
                      <span>Recommended 60-Minute Session Allocation</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {digest.agenda.recommendedTimeAllocation.map((item, i) => (
                        <div
                          key={i}
                          className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between"
                        >
                          <span className="text-ink font-medium">{item.topic}</span>
                          <span className="font-bold text-teal-700 dark:text-teal-300 tabular-nums font-mono text-xs">
                            {item.minutes}m
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="card-surface p-12 text-center space-y-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <FileText className="w-10 h-10 text-slate/40 mx-auto" />
                  <p className="font-bold text-ink text-sm">Select a Session</p>
                  <p className="text-xs text-slate max-w-sm mx-auto">
                    Select any scheduled session on the left to synthesize a tailored pre-session teaching agenda from student doubts.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
