import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, CheckCircle2, Lock, MapPin, Shield, Sparkles } from 'lucide-react';
import { FoundItem, LostReport, MatchRecord, Language } from '../types';
import { t } from '../i18n/translations';
import { PrivacyImage } from '../components/PrivacyImage';
import { ScoreRing } from '../components/ScoreRing';

interface LandingPageProps {
  language: Language;
  lostReports: LostReport[];
  foundItems: FoundItem[];
  matches: MatchRecord[];
  handoverCount: number;
  onReportLost: () => void;
  onReportFound: () => void;
  onOpenMatch: (matchId: string) => void;
  onOpenMap: () => void;
  onOpenDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  lostReports,
  foundItems,
  matches,
  handoverCount,
  onReportLost,
  onReportFound,
  onOpenMatch,
  onOpenMap,
  onOpenDemo,
}) => {
  const activeLostCount = lostReports.filter((r) => r.status !== 'Returned').length;
  const verifiedOrLaterCount = matches.filter(
    (m) => m.status === 'Verified' || m.status === 'Handover Scheduled' || m.status === 'Returned'
  ).length;
  const returnedCount = matches.filter((m) => m.status === 'Returned').length;

  const walletMatchSmooth = matches.find((m) => m.id === 'match-wallet-smooth');
  const walletMatchPebbled = matches.find((m) => m.id === 'match-wallet-pebbled');

  const steps = [
    { title: t(language, 'step1Title'), desc: t(language, 'step1Desc') },
    { title: t(language, 'step2Title'), desc: t(language, 'step2Desc') },
    { title: t(language, 'step3Title'), desc: t(language, 'step3Desc') },
    { title: t(language, 'step4Title'), desc: t(language, 'step4Desc') },
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6 py-2">
            <p className="text-xs font-medium tracking-wide text-blue-600 dark:text-blue-400">
              Campus, Public Spaces &amp; Large Events
            </p>
            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              {t(language, 'heroTitle')}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {t(language, 'heroSubtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onReportLost}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
              >
                <span>{t(language, 'heroPrimaryCta')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onReportFound}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <span>{t(language, 'heroSecondaryCta')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenDemo}
                className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                <span>Run 3-min Demo</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-88 lg:h-full min-h-[320px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-900">
              <img
                src="/src/assets/images/hero_campus_hub_1796896958730.jpg"
                alt="Modern campus courtyard and central student union handover hub"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-white">
                <div>
                  <p className="text-xs font-medium text-sky-300">Central Help Desk · Student Union</p>
                  <p className="text-sm font-semibold">
                    AI Intake + Privacy Shield + QR Handover
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenMap}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md text-xs font-medium border border-white/20 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Explore Campus Map</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t(language, 'statsActiveLost'), value: activeLostCount, sub: 'Open reports' },
            { label: t(language, 'statsMatched'), value: verifiedOrLaterCount, sub: 'Two-way verified' },
            { label: t(language, 'statsReturned'), value: returnedCount, sub: 'QR/OTP confirmed' },
            { label: t(language, 'statsPoints'), value: handoverCount, sub: 'Staffed desks' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
              <p className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {t(language, 'howItWorksTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Five specialized agents keep privacy intact and block false claims until physical pickup.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step, idx) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Live Near-Duplicate Disambiguation Proof */}
      {(walletMatchSmooth || walletMatchPebbled) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Precision Matching on Near-Duplicates
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Two black leather wallets were submitted today. Stage 2 vision analysis separates smooth scuffed leather from pebbled contrast stitching.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[walletMatchSmooth, walletMatchPebbled]
              .filter((m): m is MatchRecord => Boolean(m))
              .map((match) => {
                const found = foundItems.find((f) => f.id === match.foundId);
                const lost = lostReports.find((l) => l.id === match.lostId);
                if (!found || !lost) return null;
                return (
                  <div
                    key={match.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row gap-5 items-start"
                  >
                    <PrivacyImage
                      src={found.imageUrl}
                      alt={found.title}
                      privacyShieldActive={found.privacyShieldActive}
                      redactedRegions={found.redactedRegions}
                      className="w-full sm:w-44 h-40 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {lost.alias} ↔ {found.alias} · {match.status}
                          </p>
                          <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                            {lost.title}
                          </h3>
                        </div>
                        <ScoreRing score={match.finalScore} size={64} strokeWidth={6} />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {match.explanation}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenMatch(match.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <span>Inspect Match &amp; Verification</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Architecture, AI Prompts, Privacy & Known Limitations (In-App README) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Architecture, AI Prompts, Privacy &amp; Limitations
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="space-y-2">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>5-Agent Modular Pipeline</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <strong>Intake Agent</strong> compresses photos and calls Gemini Vision (structured JSON schema) for trait autofill + PII bounding boxes. <strong>Matching Agent</strong> runs Stage 1 deterministic filters (category, 72h window, Haversine distance, tokens) before sending top 3–5 candidates to Stage 2 multimodal Gemini comparison. <strong>Verification</strong>, <strong>Notification</strong>, and <strong>Handover Agents</strong> manage Q&amp;A checks, email/browser alerts, and OTP/QR pickup.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-sky-600" />
                <span>Privacy &amp; Security Guarantees</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Gemini returns normalized [0–1000] bounding boxes for names, IDs, faces, phone numbers, card digits, and barcodes. An HTML5 canvas irreversibly blurs those regions before saving to public views. Users interact strictly via aliases; chat auto-masks phone numbers/emails; Help Desk staff alone see contact info.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>AI Prompts &amp; Known Limitations</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                All Gemini endpoints run server-side (<code className="font-mono">/api/gemini/*</code>) with strict <code className="font-mono">responseSchema</code> JSON contracts and honest error fallback to text-only matching if offline. Current prototype persists state in <code className="font-mono">localStorage</code> + <code className="font-mono">BroadcastChannel</code>; swapping <code className="font-mono">storageService</code> connects directly to a central database.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Structured JSON output on every Gemini call
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              3-attempt verification lock &amp; Help Desk escalation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              OpenStreetMap + Leaflet (no map key needed)
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
