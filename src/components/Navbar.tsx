import React from 'react';
import { Bell, Cpu, Globe, Moon, ShieldCheck, Sun, UserCheck } from 'lucide-react';
import { Language, Role } from '../types';
import { LANGUAGES, t } from '../i18n/translations';

export type AppRoute =
  | 'landing'
  | 'report'
  | 'my-reports'
  | 'match'
  | 'map'
  | 'help-desk'
  | 'admin'
  | 'notifications';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  role: Role;
  onRoleChange: (role: Role) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  unreadCount: number;
  onOpenDemo: () => void;
  showAgentDrawer: boolean;
  onToggleAgentDrawer: () => void;
  activeAlias: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  route,
  onNavigate,
  role,
  onRoleChange,
  language,
  onLanguageChange,
  darkMode,
  onToggleDark,
  unreadCount,
  onOpenDemo,
  showAgentDrawer,
  onToggleAgentDrawer,
  activeAlias,
}) => {
  const navItems: { id: AppRoute; label: string }[] = [
    { id: 'landing', label: t(language, 'navOverview') },
    { id: 'report', label: t(language, 'navReport') },
    { id: 'my-reports', label: t(language, 'navMyReports') },
    { id: 'map', label: t(language, 'navMap') },
    { id: 'help-desk', label: t(language, 'navHelpDesk') },
  ];

  return (
    <>
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-display whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
          >
            {t(language, 'brand')}
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNavigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-blue-600 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenDemo}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {t(language, 'demoMode')}
            </button>
          </div>
        </div>

        {/* Mobile navigation row inside single compact bar */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden flex items-center gap-4 overflow-x-auto px-4 pb-2.5 text-xs font-medium border-t border-slate-100 dark:border-slate-900 pt-2"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 ${
                route === item.id
                  ? 'text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Workspace Control Bar (below header, non-sticky) */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Role Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mr-1">
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Demo Role:</span>
            </span>
            <div
              role="group"
              aria-label="Switch demo user role"
              className="inline-flex items-center p-0.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              {(
                [
                  { id: 'owner', label: t(language, 'roleOwner') },
                  { id: 'finder', label: t(language, 'roleFinder') },
                  { id: 'admin', label: t(language, 'roleAdmin') },
                ] as { id: Role; label: string }[]
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onRoleChange(r.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    role === r.id
                      ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 pl-1">
              {role === 'admin' ? 'Staff Session · Full PII Access' : activeAlias}
            </span>
          </div>

          {/* Right Workspace Utilities */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                route === 'admin'
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t(language, 'navAdmin')}</span>
            </button>

            <button
              type="button"
              aria-expanded={showAgentDrawer}
              onClick={onToggleAgentDrawer}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                showAgentDrawer
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Agents</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              aria-label="Open notifications"
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                route === 'notifications'
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Alerts</span>
              {unreadCount > 0 && (
                <span className="ml-0.5 font-mono tabular-nums text-[11px] font-bold text-blue-600 dark:text-blue-400">
                  ({unreadCount})
                </span>
              )}
            </button>

            {/* Language Switcher */}
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <label htmlFor="lang-select" className="sr-only">
                Language
              </label>
              <select
                id="lang-select"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as Language)}
                className="bg-transparent text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-white dark:bg-slate-900">
                    {l.native}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
