import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Shield,
} from 'lucide-react';
import {
  ChatMessage,
  FoundItem,
  HandoverPoint,
  HelpDesk,
  Language,
  LostReport,
  MatchRecord,
  Role,
} from '../types';
import { CATEGORY_LABELS, t } from '../i18n/translations';
import { runMatchingForLostReport } from '../agents/matchingAgent';
import { PrivacyImage } from '../components/PrivacyImage';
import { ScoreRing } from '../components/ScoreRing';
import { VerificationFlow } from '../components/VerificationFlow';
import { MatchChat } from '../components/MatchChat';
import { HandoverScheduler } from '../components/HandoverScheduler';
import { HelpDeskCard } from '../components/HelpDeskCard';

interface MatchDetailPageProps {
  match: MatchRecord;
  lost: LostReport;
  found: FoundItem;
  messages: ChatMessage[];
  handoverPoints: HandoverPoint[];
  helpDesks: HelpDesk[];
  role: Role;
  language: Language;
  activeOwnerAlias: string;
  activeFinderAlias: string;
  onBack: () => void;
}

export const MatchDetailPage: React.FC<MatchDetailPageProps> = ({
  match,
  lost,
  found,
  messages,
  handoverPoints,
  helpDesks,
  role,
  language,
  activeOwnerAlias,
  activeFinderAlias,
  onBack,
}) => {
  const [rerunning, setRerunning] = useState(false);
  const [rerunStatus, setRerunStatus] = useState<string | null>(null);

  const handleRerunMatching = async () => {
    setRerunning(true);
    setRerunStatus(null);
    try {
      const outcome = await runMatchingForLostReport(lost.id);
      if (outcome.usedFallback) {
        setRerunStatus(
          `AI unavailable (${outcome.errorMessage || 'network error'}) — fell back to text & proximity matching.`
        );
      } else {
        setRerunStatus('Re-evaluated match using Stage 1 + Stage 2 Gemini Vision.');
      }
    } catch (err) {
      setRerunStatus(err instanceof Error ? err.message : 'Matching re-run failed');
    } finally {
      setRerunning(false);
    }
  };

  const senderAlias =
    role === 'owner'
      ? lost.alias || activeOwnerAlias
      : role === 'finder'
      ? found.alias || activeFinderAlias
      : 'Help Desk Staff';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Reports</span>
        </button>

        <button
          type="button"
          onClick={handleRerunMatching}
          disabled={rerunning}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
        >
          {rerunning ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>{t(language, 'rerunMatchBtn')}</span>
        </button>
      </div>

      {rerunStatus && (
        <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 text-xs text-blue-900 dark:text-blue-200">
          {rerunStatus}
        </div>
      )}

      {/* Match Header + AI Explanation */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {CATEGORY_LABELS[lost.category]} · Status: {match.status} ·{' '}
              <span className="font-mono tabular-nums">{match.distanceMeters} m apart</span> ·{' '}
              <span className="font-mono tabular-nums">{match.timeDiffMinutes} min difference</span>
            </p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{lost.title}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-white">{t(language, 'whyMatchedTitle')}:</strong>{' '}
              {match.explanation}
            </p>
            {match.usedFallback && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Note: Score computed with text + geospatial fallback while Gemini was unreachable.
              </p>
            )}
          </div>

          <div className="flex items-center gap-6">
            <ScoreRing score={match.finalScore} size={88} strokeWidth={7} label="Blended score" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              <span>Vision AI:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{match.aiProbability}%</span>
              <span>Text Sim:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{match.textSimilarity}%</span>
              <span>Proximity:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{match.distanceScore}%</span>
              <span>Time:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{match.timeScore}%</span>
            </div>
          </div>
        </div>

        {/* Side-by-Side Item Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
          {/* Lost Item */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                LOST REPORT · {lost.alias}
              </span>
              <span className="text-slate-500">{lost.location.zoneName}</span>
            </div>
            <PrivacyImage
              src={lost.imageUrl}
              alt={lost.title}
              privacyShieldActive={lost.privacyShieldActive}
              redactedRegions={lost.redactedRegions}
              badgeText={t(language, 'privacyBadge')}
              className="w-full h-52"
            />
            <p className="text-sm text-slate-700 dark:text-slate-300">{lost.description}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Brand: {lost.brand || '—'} · Color: {lost.color || '—'} · Material: {lost.material || '—'}
            </p>
            {role === 'admin' && (
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300">
                <strong>Staff-Only Contact:</strong> {lost.contact.realName} · {lost.contact.phone} ·{' '}
                {lost.contact.email}
              </div>
            )}
          </div>

          {/* Found Item */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                FOUND SUBMISSION · {found.alias}
              </span>
              <span className="text-slate-500">{found.location.zoneName}</span>
            </div>
            <PrivacyImage
              src={found.imageUrl}
              alt={found.title}
              privacyShieldActive={found.privacyShieldActive}
              redactedRegions={found.redactedRegions}
              badgeText={t(language, 'privacyBadge')}
              className="w-full h-52"
            />
            <p className="text-sm text-slate-700 dark:text-slate-300">{found.description}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Brand: {found.brand || '—'} · Color: {found.color || '—'} · Material: {found.material || '—'}
            </p>
            {role === 'admin' && (
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300">
                <strong>Staff-Only Contact:</strong> {found.contact.realName} · {found.contact.phone} ·{' '}
                {found.contact.email}
              </div>
            )}
          </div>
        </div>

        {/* Matching vs Conflicting Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Matching Features</span>
            </h3>
            <ul className="space-y-1 text-slate-600 dark:text-slate-300">
              {match.matchingFeatures.map((f) => (
                <li key={f}>· {f}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>{t(language, 'conflictsTitle')}</span>
            </h3>
            {match.conflictingFeatures.length === 0 ? (
              <p className="text-slate-500 dark:text-slate-400">No material conflicts detected.</p>
            ) : (
              <ul className="space-y-1 text-amber-700 dark:text-amber-300">
                {match.conflictingFeatures.map((c) => (
                  <li key={c}>· {c}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Shield className="w-3.5 h-3.5 text-sky-500" />
          <span>
            Never auto-confirmed: this remains a Possible Match until two-way verification passes and physical handover occurs.
          </span>
        </div>
      </section>

      {/* Two-Way Verification */}
      <VerificationFlow match={match} lost={lost} found={found} role={role} />

      {/* Anonymous Safe Chat */}
      <MatchChat
        match={match}
        messages={messages}
        role={role}
        senderAlias={senderAlias}
        language={language}
      />

      {/* Safe Handover Scheduling & Return Confirmation */}
      <HandoverScheduler match={match} handoverPoints={handoverPoints} role={role} />

      {/* Help Desk Contact Block */}
      <HelpDeskCard desks={helpDesks} />
    </div>
  );
};
