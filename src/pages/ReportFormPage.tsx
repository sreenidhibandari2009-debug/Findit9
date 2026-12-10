import React, { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  FoundItem,
  ItemCategory,
  Language,
  LostReport,
  PrivacyRegion,
  SecretQA,
} from '../types';
import { CATEGORY_LABELS, LANGUAGES, t } from '../i18n/translations';
import { NAMED_ZONES } from '../utils/geo';
import { generateAlias } from '../utils/privacy';
import {
  runIntakePhotoPipeline,
  runIntakeSuggestQuestions,
  runIntakeTranslateDescription,
  runIntakeVoiceCleanup,
} from '../agents/intakeAgent';
import { runMatchingForFoundItem, runMatchingForLostReport } from '../agents/matchingAgent';
import { storageService } from '../services/storage';
import { CampusMap } from '../components/CampusMap';
import { VoiceInputButton } from '../components/VoiceInputButton';
import { PrivacyImage } from '../components/PrivacyImage';

interface ReportFormPageProps {
  initialType?: 'lost' | 'found';
  language: Language;
  activeOwnerAlias: string;
  activeFinderAlias: string;
  onSubmitted: (routeToMatchId?: string) => void;
}

export const ReportFormPage: React.FC<ReportFormPageProps> = ({
  initialType = 'lost',
  language,
  activeOwnerAlias,
  activeFinderAlias,
  onSubmitted,
}) => {
  const [reportType, setReportType] = useState<'lost' | 'found'>(initialType);
  const [category, setCategory] = useState<ItemCategory>('wallet');
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [material, setMaterial] = useState('');
  const [condition, setCondition] = useState('');
  const [marksText, setMarksText] = useState('');
  const [visibleText, setVisibleText] = useState('');
  const [description, setDescription] = useState('');
  const [hiddenDetails, setHiddenDetails] = useState('');

  const [location, setLocation] = useState({
    lat: NAMED_ZONES[1].lat,
    lng: NAMED_ZONES[1].lng,
    zoneName: NAMED_ZONES[1].zoneName,
  });
  const [whenTime, setWhenTime] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });

  // Contact (kept private; staff-only)
  const [realName, setRealName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Photo + Privacy Shield
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [privacyShieldActive, setPrivacyShieldActive] = useState(false);
  const [redactedRegions, setRedactedRegions] = useState<PrivacyRegion[]>([]);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [shimmerFields, setShimmerFields] = useState(false);

  // Voice
  const [cleaningVoice, setCleaningVoice] = useState(false);

  // Secret questions (Owner)
  const [secretQuestions, setSecretQuestions] = useState<SecretQA[]>([
    { id: 'sq-1', question: '', expectedAnswer: '' },
    { id: 'sq-2', question: '', expectedAnswer: '' },
  ]);
  const [suggestingQs, setSuggestingQs] = useState(false);

  // Submit & matching state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setAiNotice(null);
    setAnalyzingPhoto(true);
    setShimmerFields(true);

    try {
      const processed = await runIntakePhotoPipeline(file, reportType);
      setImageUrl(processed.publicImageUrl);
      setPrivacyShieldActive(processed.privacyShieldActive);
      setRedactedRegions(processed.redactedRegions);

      if (processed.autofill) {
        const a = processed.autofill;
        setCategory(a.category);
        setTitle(a.title);
        setBrand(a.brand);
        setColor(a.color);
        setMaterial(a.material);
        setCondition(a.condition);
        setMarksText(a.distinguishingMarks.join(', '));
        setVisibleText(a.visibleText);
        setDescription(a.description);
        setAiNotice(
          processed.redactedRegions.length > 0
            ? `Autofill complete. Privacy Shield blurred ${processed.redactedRegions.length} sensitive region(s) (${processed.redactedRegions.map((r) => r.label).join(', ')}). Review and edit any field below.`
            : 'Autofill complete. Review and edit any field before submitting.'
        );
      } else if (processed.aiError) {
        setAiNotice(`Photo saved locally. AI autofill unavailable (${processed.aiError}) — please fill fields manually.`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to process image');
    } finally {
      setAnalyzingPhoto(false);
      setTimeout(() => setShimmerFields(false), 600);
      e.target.value = '';
    }
  };

  const handleVoiceTranscript = async (transcript: string) => {
    setCleaningVoice(true);
    setAiNotice(null);
    const speechLang = LANGUAGES.find((l) => l.code === language)?.speechLang || 'en-IN';
    try {
      const structured = await runIntakeVoiceCleanup(transcript, speechLang);
      setShimmerFields(true);
      if (structured.title && !title) setTitle(structured.title);
      setDescription((prev) =>
        prev ? `${prev}\n${structured.description}` : structured.description
      );
      if (structured.category) setCategory(structured.category);
      if (structured.brand && !brand) setBrand(structured.brand);
      if (structured.color && !color) setColor(structured.color);
      if (structured.zoneName) {
        const z = NAMED_ZONES.find(
          (nz) => nz.zoneName.toLowerCase() === structured.zoneName.toLowerCase()
        );
        if (z) setLocation({ lat: z.lat, lng: z.lng, zoneName: z.zoneName });
      }
      setAiNotice('Voice note transcribed and structured by Intake Agent.');
      setTimeout(() => setShimmerFields(false), 500);
    } catch {
      setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setAiNotice('Voice transcript added directly (AI cleanup unavailable).');
    } finally {
      setCleaningVoice(false);
    }
  };

  const handleSuggestQuestions = async () => {
    setErrorMsg(null);
    setSuggestingQs(true);
    try {
      const qs = await runIntakeSuggestQuestions({
        title: title || CATEGORY_LABELS[category],
        description,
        category,
        distinguishingMarks: marksText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setSecretQuestions(
        qs.slice(0, 3).map((q, idx) => ({
          id: `sq-ai-${Date.now()}-${idx}`,
          question: q.question,
          expectedAnswer: secretQuestions[idx]?.expectedAnswer || '',
        }))
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not suggest questions; please type your own.'
      );
    } finally {
      setSuggestingQs(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim() || !description.trim()) {
      setErrorMsg('Title and description are required.');
      return;
    }
    if (!realName.trim() || !phone.trim() || !email.trim()) {
      setErrorMsg('Please enter your private contact info (visible only to Help Desk staff).');
      return;
    }

    if (reportType === 'lost') {
      const validQs = secretQuestions.filter(
        (q) => q.question.trim() && q.expectedAnswer.trim()
      );
      if (validQs.length < 2) {
        setErrorMsg('Please provide at least 2 secret questions and private answers.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const translatedDescription = await runIntakeTranslateDescription(description, 'en');
      const marks = marksText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const isoTime = new Date(whenTime).toISOString();

      if (reportType === 'lost') {
        const newLost: LostReport = {
          id: `lost-${Date.now()}`,
          alias: activeOwnerAlias || generateAlias('Owner'),
          contact: { realName: realName.trim(), phone: phone.trim(), email: email.trim() },
          title: title.trim(),
          description: description.trim(),
          translatedDescription,
          category,
          brand: brand.trim(),
          color: color.trim(),
          material: material.trim(),
          condition: condition.trim() || 'Good',
          distinguishingMarks: marks,
          visibleText: visibleText.trim(),
          imageUrl,
          privacyShieldActive,
          redactedRegions,
          location,
          lostAt: isoTime,
          createdAt: new Date().toISOString(),
          secretQuestions: secretQuestions.filter(
            (q) => q.question.trim() && q.expectedAnswer.trim()
          ),
          status: 'Lost',
        };
        storageService.update((draft) => {
          draft.lostReports.unshift(newLost);
        });
        const matchOutcome = await runMatchingForLostReport(newLost.id);
        onSubmitted(matchOutcome.matchesCreatedOrUpdated[0]?.id);
      } else {
        const newFound: FoundItem = {
          id: `found-${Date.now()}`,
          alias: activeFinderAlias || generateAlias('Finder'),
          contact: { realName: realName.trim(), phone: phone.trim(), email: email.trim() },
          title: title.trim(),
          description: description.trim(),
          translatedDescription,
          category,
          brand: brand.trim(),
          color: color.trim(),
          material: material.trim(),
          condition: condition.trim() || 'Good',
          distinguishingMarks: marks,
          visibleText: visibleText.trim(),
          hiddenDetails: hiddenDetails.trim(),
          imageUrl,
          privacyShieldActive,
          redactedRegions,
          location,
          foundAt: isoTime,
          createdAt: new Date().toISOString(),
          status: 'Lost',
        };
        storageService.update((draft) => {
          draft.foundItems.unshift(newFound);
        });
        const matchOutcome = await runMatchingForFoundItem(newFound.id);
        onSubmitted(matchOutcome.matchesCreatedOrUpdated[0]?.id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = `w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
    shimmerFields ? 'autofill-shimmer' : ''
  }`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {reportType === 'lost' ? t(language, 'reportLostTitle') : t(language, 'reportFoundTitle')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Upload a photo or speak naturally. Every field remains editable before submission.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Report type"
          className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={reportType === 'lost'}
            onClick={() => setReportType('lost')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              reportType === 'lost'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Lost Report
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reportType === 'found'}
            onClick={() => setReportType('found')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
              reportType === 'found'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Found Submission
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-sm text-rose-800 dark:text-rose-200 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {aiNotice && (
        <div
          role="status"
          aria-live="polite"
          className="p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 text-sm text-blue-900 dark:text-blue-200 flex items-center gap-2.5"
        >
          <Shield className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>{aiNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Photo Upload & Voice Row */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t(language, 'uploadPhotoLabel')}
            </h2>
            <VoiceInputButton
              language={language}
              processing={cleaningVoice}
              onTranscript={handleVoiceTranscript}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
            <label className="cursor-pointer flex flex-col items-center justify-center gap-2 h-48 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 bg-slate-50 dark:bg-slate-950/50 transition-colors p-4 text-center">
              {analyzingPhoto ? (
                <>
                  <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t(language, 'autofillRunning')}
                  </span>
                </>
              ) : (
                <>
                  <Upload className="w-7 h-7 text-slate-400" />
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Click to upload item photo (JPEG, PNG, WebP)
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Max 10 MB · Auto-compressed · PII regions blurred automatically
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
                disabled={analyzingPhoto}
              />
            </label>

            <PrivacyImage
              src={imageUrl}
              alt={title || 'Uploaded photo preview'}
              privacyShieldActive={privacyShieldActive}
              redactedRegions={redactedRegions}
              badgeText={t(language, 'privacyBadge')}
              className="w-full h-48"
            />
          </div>
        </div>

        {/* Item Attributes */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Item Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t(language, 'categoryLabel')} *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className={inputClass}
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t(language, 'titleLabel')} *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Black Leather Bifold Wallet"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t(language, 'brandLabel')}
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. Fossil, Sony, Apple"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t(language, 'colorLabel')}
              </label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g. Black, Silver, Navy"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t(language, 'materialLabel')}
              </label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g. Leather, Canvas, Aluminum"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t(language, 'conditionLabel')}
              </label>
              <input
                type="text"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                placeholder="e.g. Good, scuffed corner"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t(language, 'visibleTextLabel')}
              </label>
              <input
                type="text"
                value={visibleText}
                onChange={(e) => setVisibleText(e.target.value)}
                placeholder="Logos, labels, or printed title"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t(language, 'whenLabel')} *
              </label>
              <input
                type="datetime-local"
                required
                value={whenTime}
                onChange={(e) => setWhenTime(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t(language, 'marksLabel')}
            </label>
            <input
              type="text"
              value={marksText}
              onChange={(e) => setMarksText(e.target.value)}
              placeholder="e.g. blue sticker on left side, corner scuff, brass carabiner"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t(language, 'descriptionLabel')} * (English, Hindi, or Telugu supported)
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe where and how it was lost or found..."
              className={inputClass}
            />
          </div>
        </div>

        {/* Location Picker */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t(language, 'zoneLabel')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Selected: <span className="font-semibold">{location.zoneName}</span> (
                <span className="font-mono tabular-nums">
                  {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </span>
                )
              </p>
            </div>
            <select
              value={location.zoneName}
              onChange={(e) => {
                const z = NAMED_ZONES.find((nz) => nz.zoneName === e.target.value);
                if (z) setLocation({ lat: z.lat, lng: z.lng, zoneName: z.zoneName });
              }}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {NAMED_ZONES.map((z) => (
                <option key={z.id} value={z.zoneName}>
                  {z.zoneName}
                </option>
              ))}
            </select>
          </div>

          <CampusMap
            selectable
            selectedPin={location}
            onSelectLocation={setLocation}
            heightClass="h-[300px]"
          />
        </div>

        {/* Role-specific Trust / Verification Details */}
        {reportType === 'lost' ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {t(language, 'secretQuestionsTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Finders see ONLY the questions—never your answers. Used for Step A verification.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSuggestQuestions}
                disabled={suggestingQs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50"
              >
                {suggestingQs ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{t(language, 'suggestQuestionsBtn')}</span>
              </button>
            </div>

            <div className="space-y-3">
              {secretQuestions.map((sq, idx) => (
                <div
                  key={sq.id}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40"
                >
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Question {idx + 1} (shown to Finder)
                    </label>
                    <input
                      type="text"
                      value={sq.question}
                      onChange={(e) => {
                        const next = [...secretQuestions];
                        next[idx] = { ...sq, question: e.target.value };
                        setSecretQuestions(next);
                      }}
                      placeholder="e.g. What sticker or card is inside?"
                      className={inputClass}
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Your Private Expected Answer
                      </label>
                      <input
                        type="text"
                        value={sq.expectedAnswer}
                        onChange={(e) => {
                          const next = [...secretQuestions];
                          next[idx] = { ...sq, expectedAnswer: e.target.value };
                          setSecretQuestions(next);
                        }}
                        placeholder="e.g. Green metro card"
                        className={inputClass}
                      />
                    </div>
                    {secretQuestions.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSecretQuestions(secretQuestions.filter((x) => x.id !== sq.id))
                        }
                        aria-label="Remove question"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {secretQuestions.length < 3 && (
              <button
                type="button"
                onClick={() =>
                  setSecretQuestions([
                    ...secretQuestions,
                    { id: `sq-${Date.now()}`, question: '', expectedAnswer: '' },
                  ])
                }
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add 3rd question</span>
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-2">
            <label className="block text-base font-semibold text-slate-900 dark:text-white">
              {t(language, 'hiddenDetailsLabel')}
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Only the Verification Agent sees this to generate ownership quiz questions for the claimant.
            </p>
            <textarea
              rows={2}
              value={hiddenDetails}
              onChange={(e) => setHiddenDetails(e.target.value)}
              placeholder="e.g. Lock screen wallpaper shows a golden retriever; front pocket contains 2 silver coins."
              className={inputClass}
            />
          </div>
        )}

        {/* Private Contact Info (Help Desk Only) */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Private Contact Information (Help Desk Staff Only)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Never shown to other users. You appear publicly as{' '}
              <span className="font-mono font-semibold">
                {reportType === 'lost' ? activeOwnerAlias : activeFinderAlias}
              </span>
              .
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={realName}
                onChange={(e) => setRealName(e.target.value)}
                placeholder="Your full name"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98490 00000"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {submitting ? 'Submitting & Running Matching Agent...' : t(language, 'submitReportBtn')}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
