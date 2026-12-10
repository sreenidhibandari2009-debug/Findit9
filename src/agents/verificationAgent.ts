import { MatchRecord } from '../types';
import { evaluateVerificationAnswers } from '../services/gemini';
import { storageService } from '../services/storage';
import { checkVerificationCooldown, recordVerificationOutcome } from '../services/verification';
import { logAgentActivity } from './agentLogger';
import { dispatchAgentNotification } from './notificationAgent';

export interface VerificationRunResult {
  match: MatchRecord;
  score: number;
  passed: boolean;
  summary: string;
  usedFallback?: boolean;
  error?: string;
}

export async function runVerificationStep(params: {
  matchId: string;
  side: 'finder' | 'owner';
  answers: string[];
}): Promise<VerificationRunResult> {
  const cooldownErr = checkVerificationCooldown(params.matchId, params.side);
  if (cooldownErr) {
    throw new Error(cooldownErr);
  }

  const state = storageService.getState();
  const match = state.matches.find((m) => m.id === params.matchId);
  const lost = state.lostReports.find((l) => l.id === match?.lostId);
  const found = state.foundItems.find((f) => f.id === match?.foundId);

  if (!match || !lost || !found) {
    throw new Error('Match record could not be loaded.');
  }

  const sideState = params.side === 'finder' ? match.finderVerification : match.ownerVerification;
  if (sideState.locked) {
    throw new Error('Verification attempts exhausted (3/3). Case has been escalated to Help Desk.');
  }

  const pairs =
    params.side === 'finder'
      ? lost.secretQuestions.map((sq, idx) => ({
          question: sq.question,
          expectedAnswer: sq.expectedAnswer,
          submittedAnswer: params.answers[idx] || '',
        }))
      : match.ownerVerification.generatedQuestions.map((oq, idx) => ({
          question: oq.question,
          expectedAnswer: `${oq.expectedConcept} (${found.hiddenDetails || ''})`,
          submittedAnswer: params.answers[idx] || '',
        }));

  let overallScore = 0;
  let passed = false;
  let summary = '';
  let usedFallback = false;

  try {
    const evalRes = await evaluateVerificationAnswers(pairs);
    overallScore = Math.round(evalRes.overallScore);
    passed = evalRes.passed && overallScore >= 70;
    summary = evalRes.summary;
  } catch (err) {
    // Graceful token-overlap fallback if API is offline, while notifying user
    usedFallback = true;
    const scores = pairs.map((p) => simpleTokenMatchScore(p.expectedAnswer, p.submittedAnswer));
    overallScore = Math.round(scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length));
    passed = overallScore >= 70;
    summary = `Fallback keyword check (${err instanceof Error ? err.message : 'AI offline'}): scored ${overallScore}%.`;
  }

  const updated = recordVerificationOutcome({
    matchId: params.matchId,
    side: params.side,
    score: overallScore,
    passed,
    summary,
    answers: params.answers,
  });

  const finalMatch = updated || match;

  if (finalMatch.status === 'Escalated') {
    logAgentActivity(
      'Verification Agent',
      `Locked & escalated match ${finalMatch.id} after 3 failed ${params.side} attempts`,
      `Suspicious pattern or 3 failed answers; Help Desk notified for manual review.`,
      'warning'
    );
    dispatchAgentNotification({
      title: `Verification Escalated: ${lost.title}`,
      body: `3 failed attempts by ${params.side}. Match locked and routed to Help Desk staff.`,
      category: 'verification',
      targetRole: 'admin',
      matchId: finalMatch.id,
      emailSubject: `[FindIt Escalation] Manual Review Required — ${lost.title}`,
      emailBody: `Help Desk Staff,\n\nMatch ${finalMatch.id} (${lost.title}) was locked after 3 failed verification attempts by the ${params.side}.\nFlags: ${finalMatch.suspiciousFlags.join('; ')}`,
      reason: 'Escalated locked match to Help Desk queue.',
    });
  } else if (finalMatch.status === 'Verified') {
    logAgentActivity(
      'Verification Agent',
      `Two-way verification PASSED for "${lost.title}"`,
      `Both Owner and Finder cleared >=70% threshold. Anonymous chat is now unlocked.`,
      'completed'
    );
    dispatchAgentNotification({
      title: `Verified & Chat Unlocked: ${lost.title}`,
      body: `Both sides passed verification! Coordinate anonymously in Chat and select a safe Handover Point.`,
      category: 'verification',
      targetRole: 'all',
      matchId: finalMatch.id,
      emailSubject: `[FindIt] Ownership Verified — Chat Unlocked for ${lost.title}`,
      emailBody: `Good news! Both sides passed verification for "${lost.title}".\nOpen FindIt to chat anonymously and pick a Help Desk handover slot.`,
      reason: 'Both verification gates passed; notified owner and finder.',
    });
  } else {
    logAgentActivity(
      'Verification Agent',
      `${params.side === 'finder' ? 'Step A (Finder)' : 'Step B (Owner)'} ${passed ? 'passed' : 'did not pass'} (${overallScore}%)`,
      summary,
      passed ? 'completed' : 'warning'
    );
    dispatchAgentNotification({
      title: passed
        ? `Verification Step Passed (${overallScore}%)`
        : `Verification Attempt Failed (${overallScore}%)`,
      body: passed
        ? `${params.side === 'finder' ? 'Finder' : 'Owner'} cleared their challenge for ${lost.title}.`
        : `${params.side === 'finder' ? 'Finder' : 'Owner'} scored ${overallScore}% (needs 70%).`,
      category: 'verification',
      targetRole: 'all',
      matchId: finalMatch.id,
      emailSubject: `[FindIt] Verification Update — ${lost.title}`,
      emailBody: `Verification status update: ${summary}`,
      reason: `Logged ${params.side} verification attempt.`,
    });
  }

  return {
    match: finalMatch,
    score: overallScore,
    passed,
    summary,
    usedFallback,
  };
}

function simpleTokenMatchScore(expected: string, submitted: string): number {
  const clean = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 2)
    );
  const a = clean(expected);
  const b = clean(submitted);
  if (a.size === 0 || b.size === 0) return 0;
  let hits = 0;
  for (const w of b) {
    if (a.has(w)) hits++;
  }
  return Math.min(100, Math.round((hits / Math.min(a.size, Math.max(2, b.size))) * 100));
}
