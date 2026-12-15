import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket } from './socket.js';
import { useAuthStore } from '../stores/authStore.js';
import { useNotificationStore, AppNotification } from '../stores/notificationStore.js';
import { ServerNotification } from '../features/notifications/notificationsApi.js';

export function fromServer(n: ServerNotification): AppNotification {
  const known = ['CREDIT', 'SESSION', 'DOUBT', 'ADMIN', 'REVIEW', 'CHAT'];
  return {
    id: n.id,
    type: (known.includes(n.type) ? n.type : 'SESSION') as AppNotification['type'],
    title: n.title,
    message: n.body,
    timestamp: n.createdAt,
    read: !!n.readAt,
    link: n.link,
    server: true,
  };
}

export function useSocket() {
  const { accessToken, user, updateUser } = useAuthStore();
  const { addNotification, upsertServerNotifications } = useNotificationStore();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!accessToken) return;

    const socket = getSocket(accessToken);

    const onConnect = () => {
      setIsConnected(true);
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    // 1. Credit Balance Updated
    const onCreditUpdated = (data: {
      creditBalance: number;
      delta: number;
      type: string;
      memo: string;
    }) => {
      updateUser({ creditBalance: data.creditBalance });
      queryClient.invalidateQueries({ queryKey: ['credits'] });

      const sign = data.delta > 0 ? '+' : '';
      addNotification({
        type: 'CREDIT',
        title: `${sign}${data.delta} ₡ Balance Update`,
        message: data.memo || `Your credit balance is now ${data.creditBalance} ₡.`,
        meta: data,
      });
    };

    // 2. Session State Changed
    const onSessionStateChanged = (_data: {
      sessionId: string;
      state: string;
      meta?: Record<string, any>;
    }) => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['credits'] });

      // The server persists and pushes a richer 'notification:new' for session changes.
    };

    // 3. Doubt Updated
    const onDoubtUpdated = (data: {
      id: string;
      question: string;
      status: string;
      aiAnswer?: string;
      teacherReply?: string;
    }) => {
      queryClient.invalidateQueries({ queryKey: ['doubts'] });

      const title =
        data.status === 'RESOLVED'
          ? 'Teacher Clarification Received'
          : data.status === 'ESCALATED'
          ? 'Doubt Escalated to Teacher'
          : 'AI Tutor Answer Ready';

      const message =
        data.teacherReply || data.aiAnswer || `Your question "${data.question.slice(0, 40)}..." was updated.`;

      addNotification({
        type: 'DOUBT',
        title,
        message,
        meta: data,
      });
    };

    // 4. Admin Fraud Alert
    const onFraudAlert = (data: { id: string; kind: string; severity: number }) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });

      addNotification({
        type: 'ADMIN',
        title: `[Collusion Alert] ${data.kind} (Severity ${data.severity})`,
        message: `A new anomalous trading pattern was flagged for supervisor review.`,
        meta: data,
      });
    };

    // Persisted server notifications (session, chat, review events)
    const onServerNotification = (n: ServerNotification) => {
      upsertServerNotifications([fromServer(n)], true);
      if (n.type === 'CHAT') queryClient.invalidateQueries({ queryKey: ['chat'] });
    };

    socket.on('connect', onConnect);
    socket.on('notification:new', onServerNotification);
    socket.on('disconnect', onDisconnect);
    socket.on('ledger:credit_updated', onCreditUpdated);
    socket.on('session:state_changed', onSessionStateChanged);
    socket.on('doubt:updated', onDoubtUpdated);
    socket.on('admin:fraud_flag_created', onFraudAlert);

    if (socket.connected) {
      setIsConnected(true);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('notification:new', onServerNotification);
      socket.off('disconnect', onDisconnect);
      socket.off('ledger:credit_updated', onCreditUpdated);
      socket.off('session:state_changed', onSessionStateChanged);
      socket.off('doubt:updated', onDoubtUpdated);
      socket.off('admin:fraud_flag_created', onFraudAlert);
    };
  }, [accessToken, user?.id, updateUser, queryClient, addNotification, upsertServerNotifications]);

  return { isConnected };
}
