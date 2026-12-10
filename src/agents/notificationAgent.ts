import { AppNotification, Role } from '../types';
import { createNotification } from '../services/notifications';
import { logAgentActivity } from './agentLogger';

export function dispatchAgentNotification(params: {
  title: string;
  body: string;
  category: AppNotification['category'];
  targetRole: Role | 'all';
  matchId?: string;
  emailSubject: string;
  emailBody: string;
  reason: string;
}): AppNotification {
  const notif = createNotification({
    title: params.title,
    body: params.body,
    category: params.category,
    targetRole: params.targetRole,
    matchId: params.matchId,
    emailSubject: params.emailSubject,
    emailBody: params.emailBody,
  });

  logAgentActivity(
    'Notification Agent',
    `Dispatched ${params.category} alert (${params.targetRole})`,
    params.reason,
    'completed',
    params.title
  );

  return notif;
}
