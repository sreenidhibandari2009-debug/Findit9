import { MatchRecord } from '../types';
import { storageService } from './storage';

const lastAttemptTimestamps = new Map<string, number>();

export function checkVerificationCooldown(matchId: string, side: 'finder' | 'owner'): string | null {
  const key = `${matchId}:${side}`;
  const last = lastAttemptTimestamps.get(key) || 0;
  const elapsed = Date.now() - last;
  if (elapsed < 2500) {
    return `Please wait ${Math.ceil((2500 - elapsed) / 1000)}s before submitting another attempt.`;
  }
  lastAttemptTimestamps.set(key, Date.now());
  return null;
}

export function recordVerificationOutcome(params: {
  matchId: string;
  side: 'finder' | 'owner';
  score: number;
  passed: boolean;
  summary: string;
  answers: string[];
}): MatchRecord | null {
  let updatedMatch: MatchRecord | null = null;

  storageService.update((draft) => {
    const match = draft.matches.find((m) => m.id === params.matchId);
    if (!match) return;

    const target = params.side === 'finder' ? match.finderVerification : match.ownerVerification;
    if (target.locked || target.passed) {
      updatedMatch = match;
      return;
    }

    target.attempts += 1;
    target.lastScore = Math.round(params.score);
    target.feedback = params.summary;
    target.history.push({
      timestamp: new Date().toISOString(),
      score: Math.round(params.score),
      passed: params.passed,
      summary: params.summary,
      answers: params.answers,
    });

    if (params.passed) {
      target.passed = true;
    } else if (target.attempts >= target.maxAttempts) {
      target.locked = true;
      match.status = 'Escalated';
      match.suspiciousFlags.push(
        `${params.side === 'finder' ? 'Finder' : 'Owner'} reached 3/3 failed attempts — locked & escalated to Help Desk`
      );
    } else if (params.score < 25) {
      match.suspiciousFlags.push(
        `Low semantic match (${Math.round(params.score)}%) on ${params.side} attempt #${target.attempts}`
      );
    }

    if (match.finderVerification.passed && match.ownerVerification.passed && match.status !== 'Escalated') {
      match.status = 'Verified';
      const lost = draft.lostReports.find((l) => l.id === match.lostId);
      const found = draft.foundItems.find((f) => f.id === match.foundId);
      if (lost && lost.status !== 'Returned') lost.status = 'Verified';
      if (found && found.status !== 'Returned') found.status = 'Verified';

      // Unlock anonymous chat with a system message
      const alreadyHasUnlockMsg = draft.chatMessages.some(
        (m) => m.matchId === match.id && m.isSystem && m.text.includes('unlocked')
      );
      if (!alreadyHasUnlockMsg) {
        draft.chatMessages.push({
          id: `msg-${Date.now()}`,
          matchId: match.id,
          senderAlias: 'System',
          senderRole: 'admin',
          text: 'Two-way verification passed! Anonymous chat is now unlocked. Phone numbers and emails are automatically masked.',
          timestamp: new Date().toISOString(),
          isSystem: true,
        });
      }
    }

    match.updatedAt = new Date().toISOString();
    updatedMatch = match;
  });

  return updatedMatch;
}
