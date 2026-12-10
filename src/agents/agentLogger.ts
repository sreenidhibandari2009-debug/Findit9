import { AgentLogEntry, AgentName } from '../types';
import { storageService } from '../services/storage';

export function logAgentActivity(
  agent: AgentName,
  action: string,
  reason: string,
  status: AgentLogEntry['status'] = 'completed',
  details?: string
): AgentLogEntry {
  const entry: AgentLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    agent,
    action,
    reason,
    status,
    details,
    timestamp: new Date().toISOString(),
  };

  storageService.update((draft) => {
    draft.agentLogs = [entry, ...draft.agentLogs].slice(0, 80);
  });

  return entry;
}
