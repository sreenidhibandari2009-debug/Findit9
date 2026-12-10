import React, { useState } from 'react';
import { Bell, BellRing, CheckCheck, Mail } from 'lucide-react';
import { AppNotification } from '../types';
import {
  markAllNotificationsRead,
  markNotificationRead,
  requestBrowserNotificationPermission,
} from '../services/notifications';

interface NotificationsPageProps {
  notifications: AppNotification[];
  onOpenMatch: (matchId: string) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  notifications,
  onOpenMatch,
}) => {
  const [selectedId, setSelectedId] = useState<string>(notifications[0]?.id || '');
  const [browserPerm, setBrowserPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const selected =
    notifications.find((n) => n.id === selectedId) || notifications[0] || null;

  const handleEnableBrowser = async () => {
    const res = await requestBrowserNotificationPermission();
    setBrowserPerm(res);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Alerts &amp; Email Previews
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Real-time match, verification, chat, and handover notifications plus simulated outbound email previews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleEnableBrowser}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <BellRing className="w-3.5 h-3.5 text-blue-600" />
            <span>
              {browserPerm === 'granted'
                ? 'Browser Alerts Enabled'
                : browserPerm === 'denied'
                ? 'Browser Alerts Blocked'
                : 'Enable Browser Alerts'}
            </span>
          </button>

          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark all read</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Alert Feed */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No notifications yet.</div>
          ) : (
            notifications.map((n) => {
              const active = selected?.id === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(n.id);
                    if (!n.read) markNotificationRead(n.id);
                  }}
                  className={`w-full text-left p-4 transition-colors ${
                    active
                      ? 'bg-blue-50/70 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Bell className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="capitalize font-medium">{n.category}</span>
                      <span>·</span>
                      <span>Audience: {n.targetRole}</span>
                      {!n.read && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-blue-600 dark:text-blue-400">Unread</span>
                        </>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400">
                      {new Date(n.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {n.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {n.body}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Simulated Email Preview Panel */}
        <div className="lg:col-span-6">
          {selected ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Email Preview (Simulated Outbound)
                  </span>
                </div>
                {selected.matchId && (
                  <button
                    type="button"
                    onClick={() => onOpenMatch(selected.matchId!)}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Open Match Case
                  </button>
                )}
              </div>
              <div className="p-5 space-y-4 text-sm">
                <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <p>
                    <strong>From:</strong> FindIt Campus Lost &amp; Found &lt;alerts@findit-campus.org&gt;
                  </p>
                  <p>
                    <strong>To:</strong> {selected.targetRole === 'admin' ? 'Help Desk Staff' : 'Verified Alias User (Masked Relay)'}
                  </p>
                  <p className="text-slate-900 dark:text-slate-100 text-sm font-semibold pt-1">
                    {selected.emailSubject}
                  </p>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selected.emailBody}
                </pre>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
              Select a notification to inspect its outbound email preview.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
