import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Cpu, RefreshCw, X } from 'lucide-react';
import { AgentLogEntry, AgentName } from '../types';

interface AgentActivityPanelProps {
  logs: AgentLogEntry[];
  onClose?: () => void;
  title?: string;
}

const AGENTS: ('All' | AgentName)[] = [
  'All',
  'Intake Agent',
  'Matching Agent',
  'Verification Agent',
  'Notification Agent',
  'Handover Agent',
];

export const AgentActivityPanel: React.FC<AgentActivityPanelProps> = ({
  logs,
  onClose,
  title = 'Live Agent Activity',
}) => {
  const [filter, setFilter] = useState<'All' | AgentName>('All');

  const filtered = filter === 'All' ? logs : logs.filter((l) => l.agent === filter);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
          <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
            · {filtered.length} events
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close agent activity"
            className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center gap-1 overflow-x-auto">
        {AGENTS.map((agent) => (
          <button
            key={agent}
            type="button"
            onClick={() => setFilter(agent)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === agent
                ? 'bg-slate-900 text-white dark:bg-blue-600'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            {agent}
          </button>
        ))}
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No agent actions logged for this filter yet.
          </div>
        ) : (
          filtered.map((entry, idx) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.2) }}
              className="px-4 py-3 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  {entry.status === 'completed' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : entry.status === 'fallback' ? (
                    <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {entry.agent}
                  </span>
                  <span className="text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                    {entry.action}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                  {new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="mt-1 pl-5 text-slate-600 dark:text-slate-400 leading-relaxed">
                {entry.reason}
              </p>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};
