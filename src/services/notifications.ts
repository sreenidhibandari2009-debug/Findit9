import { AppNotification, Role } from '../types';
import { storageService } from './storage';

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.requestPermission();
}

export function createNotification(input: {
  title: string;
  body: string;
  category: AppNotification['category'];
  targetRole: Role | 'all';
  matchId?: string;
  emailSubject: string;
  emailBody: string;
}): AppNotification {
  const notif: AppNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...input,
    read: false,
    createdAt: new Date().toISOString(),
  };

  storageService.update((draft) => {
    draft.notifications = [notif, ...draft.notifications].slice(0, 60);
  });

  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(notif.title, { body: notif.body });
    } catch {
      // Ignore browser notification errors inside restricted iframes
    }
  }

  return notif;
}

export function markNotificationRead(id: string) {
  storageService.update((draft) => {
    const target = draft.notifications.find((n) => n.id === id);
    if (target) target.read = true;
  });
}

export function markAllNotificationsRead() {
  storageService.update((draft) => {
    for (const n of draft.notifications) {
      n.read = true;
    }
  });
}
