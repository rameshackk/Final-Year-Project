import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { SessionChat } from '../../components/chat/SessionChat.js';
import { useQuery } from '@tanstack/react-query';
import { sessionsApi } from '../../features/sessions/sessionsApi.js';
import { doubtsApi, PreSessionDigest } from '../../features/doubts/doubtsApi.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { SessionState } from '@skillswap/shared-types';
import { ReviewModal } from '../../components/reviews/ReviewModal.js';
import {
  Video,
  ExternalLink,
  Copy,
  Check,
  Clock,
  Coins,
  Lock,
  Sparkles,
  Square,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Bot,
  RefreshCw,
  Send,
} from 'lucide-react';

declare global {
  interface Window {
    JitsiMeetExternalAPI: any;
  }
}

export function LiveSessionRoom() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const jitsiContainerRef = useRef<HTMLDivElement>(null);
  const jitsiApiRef = useRef<any>(null);

  const [activeTab, setActiveTab] = useState<'digest' | 'ai-assistant' | 'chat' | 'details'>('digest');
  const [copiedLink, setCopiedLink] = useState(false);
  const [showExternalInput, setShowExternalInput] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Doubt Chat in live session
  const [doubtInput, setDoubtInput] = useState('');
  const [doubtHistory, setDoubtHistory] = useState<Array<{ role: 'user' | 'ai'; text: string; mode?: string }>>([]);
  const [doubtLoading, setDoubtLoading] = useState(false);

  // Fetch session details
  const { data: session, refetch: refetchSession, isLoading: isSessionLoading } = useQuery({
    queryKey: ['session', id],
    queryFn: () => (id ? sessionsApi.getSessionById(id) : Promise.reject('No ID')),
    enabled: !!id,
    refetchInterval: 10000,
  });

  // Fetch pre-session AI digest
  const { data: digest } = useQuery<PreSessionDigest>({
    queryKey: ['session-digest', id],
    queryFn: () => (id ? doubtsApi.getSessionDigest(id) : Promise.reject('No ID')),
    enabled: !!id,
  });

  const isTeacher = session?.teacherId === user?.id;
  const isLearner = session?.learnerId === user?.id;
  const otherParty = isTeacher ? session?.learner : session?.teacher;

  // Generate deterministic unique room name
  const roomName = `SkillSwap_${session?.id ? session.id.replace(/[^a-zA-Z0-9]/g, '') : 'LiveSession'}_${session?.skill?.name?.replace(/[^a-zA-Z0-9]/g, '') || 'Workspace'}`;

  // Initialize Jitsi Meet Embedded Conference
  useEffect(() => {
    if (!session || !jitsiContainerRef.current) return;

    let isMounted = true;

    const loadJitsiScript = () => {
      if (window.JitsiMeetExternalAPI) {
        initJitsi();
        return;
      }

      const existingScript = document.getElementById('jitsi-meet-script');
      if (!existingScript) {
        const script = document.createElement('script');
        script.id = 'jitsi-meet-script';
        script.src = 'https://meet.jit.si/external_api.js';
        script.async = true;
        script.onload = () => {
          if (isMounted) initJitsi();
        };
        document.body.appendChild(script);
      } else {
        existingScript.addEventListener('load', () => {
          if (isMounted) initJitsi();
        });
      }
    };

    const initJitsi = () => {
      if (jitsiApiRef.current) {
        jitsiApiRef.current.dispose();
      }

      try {
        const domain = 'meet.jit.si';
        const options = {
          roomName: roomName,
          parentNode: jitsiContainerRef.current,
          width: '100%',
          height: '100%',
          userInfo: {
            displayName: `${user?.name || 'Participant'} (${isTeacher ? 'Teacher' : 'Learner'})`,
            email: user?.email || '',
          },
          configOverwrite: {
            startWithAudioMuted: false,
            startWithVideoMuted: false,
            prejoinPageEnabled: false,
            disableDeepLinking: true,
            enableClosePage: false,
          },
          interfaceConfigOverwrite: {
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
            TOOLBAR_BUTTONS: [
              'microphone',
              'camera',
              'closedcaptions',
              'desktop',
              'fullscreen',
              'fodeviceselection',
              'hangup',
              'profile',
              'chat',
              'recording',
              'livestreaming',
              'etherpad',
              'sharedvideo',
              'settings',
              'raisehand',
              'videoquality',
              'filmstrip',
              'shortcuts',
              'tileview',
              'select-background',
              'mute-everyone',
            ],
          },
        };

        const api = new window.JitsiMeetExternalAPI(domain, options);
        jitsiApiRef.current = api;

        // Auto mark session IN_PROGRESS if SCHEDULED and teacher joins
        if (session.state === SessionState.SCHEDULED && isTeacher) {
          sessionsApi.startSession(session.id).catch(() => {});
        }
      } catch (err) {
        console.error('Failed to initialize Jitsi:', err);
      }
    };

    loadJitsiScript();

    return () => {
      isMounted = false;
      if (jitsiApiRef.current) {
        try {
          jitsiApiRef.current.dispose();
        } catch (e) {}
      }
    };
  }, [session?.id]);

  const handleCopyLink = () => {
    const meetUrl = `https://meet.jit.si/${roomName}`;
    navigator.clipboard.writeText(meetUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleEndSession = async () => {
    if (!session) return;
    setActionLoading(true);
    try {
      await sessionsApi.endSession(session.id);
      await refetchSession();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmSession = async () => {
    if (!session) return;
    setActionLoading(true);
    try {
      await sessionsApi.confirmSession(session.id);
      await refetchSession();
      setReviewModalOpen(true);
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAskDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doubtInput.trim() || !session) return;

    const question = doubtInput.trim();
    setDoubtInput('');
    setDoubtHistory((prev) => [...prev, { role: 'user', text: question }]);
    setDoubtLoading(true);

    try {
      const res = await doubtsApi.askDoubt({
        skillId: session.skillId,
        question: question,
        sessionId: session.id,
        mode: 'chat',
      });

      const aiText = res.doubt?.aiAnswer || 'I have recorded your doubt for the teacher!';
      setDoubtHistory((prev) => [...prev, { role: 'ai', text: aiText }]);
    } catch (err: any) {
      setDoubtHistory((prev) => [
        ...prev,
        { role: 'ai', text: 'Sorry, I could not process your query right now.' },
      ]);
    } finally {
      setDoubtLoading(false);
    }
  };

  if (isSessionLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white space-y-3">
        <RefreshCw className="w-8 h-8 text-teal-400 animate-spin" />
        <p className="text-sm font-medium text-slate-300">Setting up secure live video workspace...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white p-6 space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-400" />
        <h2 className="text-xl font-bold">Session Not Found</h2>
        <p className="text-sm text-slate-400">This session may have been removed or you do not have permission.</p>
        <button onClick={() => navigate('/sessions')} className="btn btn-primary text-xs px-4 py-2">
          Return to My Sessions
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="h-16 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between z-30 shrink-0">
        <div className="flex items-center space-x-3 sm:space-x-4">
          <button
            onClick={() => navigate('/sessions')}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors flex items-center space-x-1.5 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Exit Room</span>
          </button>

          <div className="h-5 w-px bg-slate-800 hidden sm:block" />

          <div>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <h1 className="font-display font-bold text-sm sm:text-base text-white tracking-tight flex items-center space-x-2">
                <span>{session.skill?.name || 'Live Knowledge Exchange'}</span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-400">
              {isTeacher ? 'Teaching' : 'Learning with'} <strong className="text-teal-300">{otherParty?.name}</strong> •{' '}
              <span className="font-mono text-slate-500">#{session.id.slice(-6)}</span>
            </p>
          </div>
        </div>

        {/* Meeting & Escrow Action Bar */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Smart Escrow Badge */}
          <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs">
            <div className="flex items-center space-x-1 text-amber-400 font-semibold">
              <Coins className="w-3.5 h-3.5" />
              <span>{session.creditAmount} Credits</span>
            </div>
            <span className="text-slate-600">•</span>
            <div className="flex items-center space-x-1 text-teal-400 font-medium">
              <Lock className="w-3 h-3" />
              <span>Smart Escrow Locked</span>
            </div>
          </div>

          {/* Quick Meet URL / Zoom Options */}
          <button
            onClick={() => setShowExternalInput(!showExternalInput)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden lg:inline">Google Meet / Zoom</span>
          </button>

          {/* Copy Meeting Link */}
          <button
            onClick={handleCopyLink}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copiedLink ? 'Copied!' : 'Share Call'}</span>
          </button>

          {/* Live Session State Controls */}
          {session.state === SessionState.IN_PROGRESS && (
            <button
              disabled={actionLoading}
              onClick={handleEndSession}
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>End Call</span>
            </button>
          )}

          {session.state === SessionState.AWAITING_CONFIRMATION && isLearner && (
            <button
              disabled={actionLoading}
              onClick={handleConfirmSession}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Release {session.creditAmount} Credits</span>
            </button>
          )}

          {session.state === SessionState.COMPLETED && (
            <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Settled</span>
            </div>
          )}
        </div>
      </header>

      {/* External Google Meet / Zoom Drawer dropdown */}
      {showExternalInput && (
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 text-slate-300">
            <Video className="w-4 h-4 text-teal-400" />
            <span>Prefer using Google Meet or Zoom? Open instantly or paste your link:</span>
          </div>
          <div className="flex items-center space-x-2">
            <a
              href="https://meet.google.com/new"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-md font-semibold flex items-center space-x-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Open Google Meet</span>
            </a>
            <a
              href="https://zoom.us/start/videomeeting"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-md font-semibold flex items-center space-x-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Open Zoom</span>
            </a>
          </div>
        </div>
      )}

      {/* Main Workspace: Video Frame (Left) + Collaborative Sidebar (Right) */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Video Conference Container */}
        <div className="flex-1 h-[60vh] lg:h-auto bg-slate-950 flex flex-col relative">
          <div ref={jitsiContainerRef} className="w-full h-full" />
        </div>

        {/* Right Collaborative Sidebar */}
        <aside className="w-full lg:w-96 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col shrink-0">
          {/* Sidebar Tabs */}
          <div className="flex items-center border-b border-slate-800 bg-slate-900/80 px-3 pt-2 shrink-0">
            <button
              onClick={() => setActiveTab('digest')}
              className={`flex-1 py-2.5 text-xs font-semibold border-b-2 flex items-center justify-center space-x-1.5 transition-colors ${
                activeTab === 'digest'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Agenda</span>
            </button>
            <button
              onClick={() => setActiveTab('ai-assistant')}
              className={`flex-1 py-2.5 text-xs font-semibold border-b-2 flex items-center justify-center space-x-1.5 transition-colors ${
                activeTab === 'ai-assistant'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Live AI Helper</span>
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-2.5 text-xs font-semibold border-b-2 flex items-center justify-center space-x-1.5 transition-colors ${
                activeTab === 'chat'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Peer Chat</span>
            </button>
            <button
              onClick={() => setActiveTab('details')}
              className={`flex-1 py-2.5 text-xs font-semibold border-b-2 flex items-center justify-center space-x-1.5 transition-colors ${
                activeTab === 'details'
                  ? 'border-teal-400 text-teal-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Session Info</span>
            </button>
          </div>

          {/* Sidebar Content Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* TAB 1: AI PRE-SESSION DIGEST & AGENDA */}
            {activeTab === 'digest' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-gradient-to-br from-teal-950/50 to-slate-900 border border-teal-800/40 space-y-2">
                  <div className="flex items-center space-x-1.5 text-teal-300 font-bold">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Structured Lesson Plan</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {digest?.agenda?.summary ||
                      `Master ${session.skill?.name || 'key concepts'} through structured hands-on live peer teaching.`}
                  </p>
                </div>

                {/* Focus Areas */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-slate-200 flex items-center space-x-1.5">
                    <span>🎯 Focus Areas</span>
                  </h4>
                  <div className="space-y-1.5">
                    {(digest?.agenda?.focusAreas?.length
                      ? digest.agenda.focusAreas
                      : ['Core fundamentals & syntax', 'State management & architecture', 'Live code troubleshooting']
                    ).map((area, i) => (
                      <div
                        key={i}
                        className="p-2 rounded-lg bg-slate-800/80 border border-slate-700/60 text-slate-300 flex items-start space-x-2"
                      >
                        <span className="text-teal-400 font-bold">•</span>
                        <span>{area}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Suggested Exercises */}
                <div className="space-y-2">
                  <h4 className="font-semibold text-slate-200">💡 Recommended Exercises</h4>
                  <div className="space-y-1.5">
                    {(digest?.agenda?.suggestedExercises?.length
                      ? digest.agenda.suggestedExercises
                      : ['Build an interactive component together', 'Review test cases & edge scenarios']
                    ).map((ex, i) => (
                      <div
                        key={i}
                        className="p-2 rounded-lg bg-slate-800/80 border border-slate-700/60 text-slate-300"
                      >
                        {ex}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: LIVE AI ASSISTANT & DOUBT SOLVER */}
            {activeTab === 'ai-assistant' && (
              <div className="h-full flex flex-col space-y-3">
                <div className="p-2.5 rounded-lg bg-teal-950/40 border border-teal-800/30 text-[11px] text-teal-200">
                  Ask syntax questions, code explanations, or get sample snippets live without leaving the video call!
                </div>

                {/* Chat Message Flow */}
                <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[360px] pr-1">
                  {doubtHistory.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 space-y-2">
                      <Bot className="w-8 h-8 mx-auto text-slate-600" />
                      <p>No questions asked yet.</p>
                      <p className="text-[11px]">Type a question below to consult the AI tutor.</p>
                    </div>
                  ) : (
                    doubtHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl ${
                          msg.role === 'user'
                            ? 'bg-teal-700 text-white ml-6'
                            : 'bg-slate-800 border border-slate-700 text-slate-200 mr-4'
                        }`}
                      >
                        <p className="text-[11px] font-semibold mb-0.5 opacity-75">
                          {msg.role === 'user' ? 'You' : 'SkillSwap AI'}
                        </p>
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                      </div>
                    ))
                  )}
                  {doubtLoading && (
                    <div className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center space-x-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-400" />
                      <span>Thinking...</span>
                    </div>
                  )}
                </div>

                {/* Question Input Form */}
                <form onSubmit={handleAskDoubt} className="flex items-center space-x-1.5 pt-2 border-t border-slate-800">
                  <input
                    type="text"
                    value={doubtInput}
                    onChange={(e) => setDoubtInput(e.target.value)}
                    placeholder="Ask AI anything..."
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-400"
                  />
                  <button
                    type="submit"
                    disabled={doubtLoading || !doubtInput.trim()}
                    className="p-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white rounded-lg transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: SESSION INFO & ESCROW STATUS */}
            {activeTab === 'chat' && (
              <SessionChat sessionId={session.id} peerName={otherParty?.name} className="min-h-[480px]" />
            )}

            {activeTab === 'details' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-semibold text-slate-200">Participant Details</h4>
                  <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Teacher:</span>
                      <span className="font-semibold text-white">{session.teacher?.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Learner:</span>
                      <span className="font-semibold text-white">{session.learner?.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Skill Topic:</span>
                      <span className="font-semibold text-teal-300">{session.skill?.name}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold text-slate-200">Escrow Security (§5.4)</h4>
                  <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Credit Stake:</span>
                      <span className="font-semibold text-amber-400">{session.creditAmount} Credits</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Status:</span>
                      <span className="font-semibold text-teal-400">Held in Trust Ledger</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Auto-Release Window:</span>
                      <span className="text-slate-300">48 Hours post-session</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Review Modal on Complete */}
      {reviewModalOpen && (
        <ReviewModal
          sessionId={session.id}
          skillName={session.skill?.name || 'Skill Swap Session'}
          recipientName={isTeacher ? session.learner?.name || 'Learner' : session.teacher?.name || 'Teacher'}
          isOpen={reviewModalOpen}
          onClose={() => {
            setReviewModalOpen(false);
            navigate('/sessions');
          }}
        />
      )}
    </div>
  );
}
