import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { FoundItem, LostReport, MatchRecord, Role } from '../types';
import { runVerificationStep } from '../agents/verificationAgent';

interface VerificationFlowProps {
  match: MatchRecord;
  lost: LostReport;
  found: FoundItem;
  role: Role;
}

export const VerificationFlow: React.FC<VerificationFlowProps> = ({
  match,
  lost,
  found,
  role,
}) => {
  const [finderAnswers, setFinderAnswers] = useState<string[]>(
    () => lost.secretQuestions.map(() => '')
  );
  const [ownerAnswers, setOwnerAnswers] = useState<string[]>(
    () => match.ownerVerification.generatedQuestions.map(() => '')
  );
  const [submittingSide, setSubmittingSide] = useState<'finder' | 'owner' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastOutcomeMsg, setLastOutcomeMsg] = useState<string | null>(null);

  const stages = [
    { label: 'Matched', done: true },
    { label: 'Finder verified', done: match.finderVerification.passed },
    { label: 'Owner verified', done: match.ownerVerification.passed },
    {
      label: 'Chat unlocked',
      done: match.finderVerification.passed && match.ownerVerification.passed,
    },
    {
      label: 'Handover',
      done: match.status === 'Handover Scheduled' || match.status === 'Returned',
    },
    { label: 'Returned', done: match.status === 'Returned' },
  ];

  const handleSubmit = async (side: 'finder' | 'owner') => {
    setErrorMsg(null);
    setLastOutcomeMsg(null);
    const answers = side === 'finder' ? finderAnswers : ownerAnswers;
    if (answers.some((a) => !a.trim())) {
      setErrorMsg('Please answer every verification question before submitting.');
      return;
    }

    setSubmittingSide(side);
    try {
      const res = await runVerificationStep({
        matchId: match.id,
        side,
        answers,
      });
      setLastOutcomeMsg(
        `${side === 'finder' ? 'Step A (Finder)' : 'Step B (Owner)'} scored ${res.score}% — ${
          res.passed ? 'Passed!' : 'Below 70% threshold.'
        } ${res.summary}`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification error');
    } finally {
      setSubmittingSide(null);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Two-Way Ownership Verification</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Both sides must pass semantic AI verification (70% threshold, max 3 attempts) before chat unlocks.
          </p>
        </div>
        <span className="font-mono tabular-nums text-xs font-medium text-slate-600 dark:text-slate-300">
          Status: {match.status}
        </span>
      </div>

      {/* Clear 6-step Progress Tracker */}
      <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {stages.map((st, idx) => (
          <li
            key={st.label}
            className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
              st.done
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="font-mono tabular-nums text-[11px]">{idx + 1}.</span>
            <span className="truncate">{st.label}</span>
          </li>
        ))}
      </ol>

      {match.status === 'Escalated' && (
        <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-900 dark:text-rose-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Case Locked & Escalated to Help Desk</p>
            <p className="text-xs mt-1">
              Maximum verification attempts (3/3) were reached. Please visit or contact the Help Desk staff with valid ID for manual review.
            </p>
            {match.suspiciousFlags.length > 0 && (
              <p className="text-xs font-mono mt-1.5 text-rose-700 dark:text-rose-300">
                Flags: {match.suspiciousFlags.join(' · ')}
              </p>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {lastOutcomeMsg && (
        <div className="p-3 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 text-xs text-blue-900 dark:text-blue-200">
          {lastOutcomeMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Step A: Finder answers Owner's secret questions */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Step A · Finder Answers Owner Questions
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Target: {found.alias} · Answers hidden from finder
              </p>
            </div>
            <div className="text-right font-mono tabular-nums text-xs">
              {match.finderVerification.passed ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  {match.finderVerification.lastScore ?? 100}%
                </span>
              ) : match.finderVerification.locked ? (
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                  <Lock className="w-4 h-4" />
                  Locked
                </span>
              ) : (
                <span className="text-slate-600 dark:text-slate-400">
                  {match.finderVerification.attempts}/{match.finderVerification.maxAttempts} attempts
                </span>
              )}
            </div>
          </div>

          {lost.secretQuestions.map((sq, idx) => (
            <div key={sq.id} className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-800 dark:text-slate-200">
                Q{idx + 1}: {sq.question}
              </label>
              {role === 'admin' && (
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  Staff ground truth: {sq.expectedAnswer}
                </p>
              )}
              {!match.finderVerification.passed && !match.finderVerification.locked && (
                <input
                  type="text"
                  value={finderAnswers[idx] || ''}
                  disabled={role === 'owner'}
                  onChange={(e) => {
                    const next = [...finderAnswers];
                    next[idx] = e.target.value;
                    setFinderAnswers(next);
                  }}
                  placeholder={
                    role === 'owner'
                      ? 'Switch role to Finder to demo answering'
                      : 'Enter what you observe on the found item...'
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 disabled:opacity-60"
                />
              )}
            </div>
          ))}

          {match.finderVerification.feedback && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Result: {match.finderVerification.feedback}
            </p>
          )}

          {!match.finderVerification.passed && !match.finderVerification.locked && (
            <button
              type="button"
              disabled={submittingSide !== null || role === 'owner'}
              onClick={() => handleSubmit('finder')}
              className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {submittingSide === 'finder'
                ? 'Evaluating with Gemini...'
                : role === 'owner'
                ? 'Switch to Finder role to submit Step A'
                : 'Verify Finder Answers'}
            </button>
          )}
        </div>

        {/* Step B: Owner answers AI-generated challenge questions from Finder's hidden details */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Step B · Owner Answers AI Challenge
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Target: {lost.alias} · Generated from finder's private notes
              </p>
            </div>
            <div className="text-right font-mono tabular-nums text-xs">
              {match.ownerVerification.passed ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  {match.ownerVerification.lastScore ?? 100}%
                </span>
              ) : match.ownerVerification.locked ? (
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                  <Lock className="w-4 h-4" />
                  Locked
                </span>
              ) : (
                <span className="text-slate-600 dark:text-slate-400">
                  {match.ownerVerification.attempts}/{match.ownerVerification.maxAttempts} attempts
                </span>
              )}
            </div>
          </div>

          {match.ownerVerification.generatedQuestions.map((oq, idx) => (
            <div key={oq.id} className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-800 dark:text-slate-200">
                Q{idx + 1}: {oq.question}
              </label>
              {role === 'admin' && (
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  Staff expected concept: {oq.expectedConcept}
                </p>
              )}
              {!match.ownerVerification.passed && !match.ownerVerification.locked && (
                <input
                  type="text"
                  value={ownerAnswers[idx] || ''}
                  disabled={role === 'finder'}
                  onChange={(e) => {
                    const next = [...ownerAnswers];
                    next[idx] = e.target.value;
                    setOwnerAnswers(next);
                  }}
                  placeholder={
                    role === 'finder'
                      ? 'Switch role to Owner to demo answering'
                      : 'Answer from your memory of the lost item...'
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 disabled:opacity-60"
                />
              )}
            </div>
          ))}

          {match.ownerVerification.feedback && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Result: {match.ownerVerification.feedback}
            </p>
          )}

          {!match.ownerVerification.passed && !match.ownerVerification.locked && (
            <button
              type="button"
              disabled={submittingSide !== null || role === 'finder'}
              onClick={() => handleSubmit('owner')}
              className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {submittingSide === 'owner'
                ? 'Evaluating with Gemini...'
                : role === 'finder'
                ? 'Switch to Owner role to submit Step B'
                : 'Verify Owner Answers'}
            </button>
          )}
        </div>
      </div>

      {match.suspiciousFlags.length > 0 && match.status !== 'Escalated' && (
        <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Logged monitoring note: {match.suspiciousFlags[match.suspiciousFlags.length - 1]}</span>
        </div>
      )}
    </section>
  );
};
