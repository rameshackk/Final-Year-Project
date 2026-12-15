import { FormEvent, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Send, Wifi, WifiOff } from 'lucide-react';
import { chatApi, ChatMessage } from '../../features/chat/chatApi.js';
import { getSocket } from '../../lib/socket.js';
import { useAuthStore } from '../../stores/authStore.js';
import { cn } from '../../lib/cn.js';

interface SessionChatProps {
  sessionId: string;
  peerName?: string;
  className?: string;
}

/**
 * Real-time peer chat for a session (paper §5.7, Socket.IO).
 * History comes from REST, live messages from the `session:<id>` room; when the
 * socket is down, sending falls back to the REST endpoint.
 */
export function SessionChat({ sessionId, peerName, className }: SessionChatProps) {
  const { user, accessToken } = useAuthStore();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [peerTyping, setPeerTyping] = useState(false);
  const [online, setOnline] = useState<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout>>();

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['chat', sessionId],
    queryFn: () => chatApi.list(sessionId),
    // Without a live socket (e.g. serverless hosting) poll for new messages
    refetchInterval: connected ? false : 4000,
  });

  useEffect(() => {
    if (!accessToken) return;
    const socket = getSocket(accessToken);
    const join = () => {
      setConnected(true);
      socket.emit('session:join', sessionId);
    };
    const onMessage = (m: ChatMessage) => {
      if (m.sessionId !== sessionId) return;
      queryClient.setQueryData<ChatMessage[]>(['chat', sessionId], (prev = []) =>
        prev.some((x) => x.id === m.id) ? prev : [...prev, m]
      );
      setPeerTyping(false);
    };
    const onTyping = (p: { userId: string }) => {
      if (p.userId === user?.id) return;
      setPeerTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setPeerTyping(false), 2500);
    };
    const onPresence = (p: { sessionId: string; userIds: string[] }) => {
      if (p.sessionId === sessionId) setOnline(p.userIds);
    };
    const onDisconnect = () => setConnected(false);

    if (socket.connected) join();
    socket.on('connect', join);
    socket.on('disconnect', onDisconnect);
    socket.on('chat:message', onMessage);
    socket.on('chat:typing', onTyping);
    socket.on('session:presence', onPresence);
    return () => {
      socket.emit('session:leave', sessionId);
      socket.off('connect', join);
      socket.off('disconnect', onDisconnect);
      socket.off('chat:message', onMessage);
      socket.off('chat:typing', onTyping);
      socket.off('session:presence', onPresence);
    };
  }, [sessionId, accessToken, queryClient, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, peerTyping]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setDraft('');
    setError(null);
    const socket = getSocket(accessToken);
    if (socket.connected) {
      socket.emit('chat:send', { sessionId, body }, (res: { ok: boolean; error?: string }) => {
        if (!res?.ok) setError(res?.error ?? 'Message failed to send');
      });
    } else {
      try {
        const m = await chatApi.send(sessionId, body);
        queryClient.setQueryData<ChatMessage[]>(['chat', sessionId], (prev = []) =>
          prev.some((x) => x.id === m.id) ? prev : [...prev, m]
        );
      } catch (err: any) {
        setError(err?.response?.data?.error ?? 'Message failed to send');
      }
    }
  };

  const onDraftChange = (v: string) => {
    setDraft(v);
    if (accessToken) {
      const socket = getSocket(accessToken);
      if (socket.connected) socket.emit('chat:typing', { sessionId });
    }
  };

  const peerOnline = online.some((id) => id !== user?.id);

  return (
    <div className={cn('card-surface p-0 flex flex-col min-h-[360px] overflow-hidden', className)}>
      <div className="px-4 py-3 border-b border-slate-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-teal-700" />
          <span className="text-sm font-bold text-ink">Chat{peerName ? ` with ${peerName}` : ''}</span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className={cn('flex items-center gap-1', peerOnline ? 'text-emerald-600' : 'text-slate')}>
            <span className={cn('w-2 h-2 rounded-full', peerOnline ? 'bg-emerald-500' : 'bg-slate-300')} />
            {peerOnline ? 'Peer online' : 'Peer offline'}
          </span>
          {!connected && <span className="text-slate">auto-refresh</span>}
          {connected ? <Wifi className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5 text-amber-500" />}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-paper-subtle/40 max-h-[420px]">
        {isLoading ? (
          <p className="text-xs text-slate text-center py-8">Loading conversation...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-slate text-center py-8">
            No messages yet. Agree on a time, share links or set an agenda for the session.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === user?.id;
            return (
              <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-2xs',
                    mine ? 'bg-teal-700 text-white rounded-br-md' : 'bg-white border border-slate-border text-ink rounded-bl-md'
                  )}
                >
                  {!mine && <div className="text-[10px] font-bold text-teal-700 mb-0.5">{m.sender.name}</div>}
                  <div className="whitespace-pre-wrap break-words">{m.body}</div>
                  <div className={cn('text-[9px] mt-1 text-right', mine ? 'text-teal-100' : 'text-slate')}>
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        {peerTyping && <p className="text-[11px] text-slate italic">{peerName ?? 'Peer'} is typing...</p>}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="p-3 border-t border-slate-border flex items-center gap-2 bg-white">
        <input
          className="input flex-1 text-xs"
          placeholder="Type a message"
          value={draft}
          maxLength={2000}
          onChange={(e) => onDraftChange(e.target.value)}
          aria-label="Chat message"
        />
        <button type="submit" className="btn-primary text-xs flex items-center gap-1.5 py-2" disabled={!draft.trim()}>
          <Send className="w-3.5 h-3.5" />
          Send
        </button>
      </form>
      {error && <p className="px-4 pb-3 text-[11px] text-rose-600">{error}</p>}
    </div>
  );
}
