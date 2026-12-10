import { ItemCategory, Language, PrivacyRegion } from '../types';
import {
  analyzeItemImage,
  AutofillAnalysisResult,
  cleanVoiceTranscript,
  suggestSecretQuestions,
  translateText,
} from '../services/gemini';
import { compressImageFile, validateImageFile } from '../utils/image';
import { blurSensitiveRegionsOnCanvas } from '../utils/privacy';
import { logAgentActivity } from './agentLogger';

export interface IntakeProcessedPhoto {
  publicImageUrl: string;
  compressedBase64: string;
  mimeType: string;
  privacyShieldActive: boolean;
  redactedRegions: PrivacyRegion[];
  autofill?: AutofillAnalysisResult;
  aiError?: string;
}

export async function runIntakePhotoPipeline(
  file: File,
  reportType: 'lost' | 'found'
): Promise<IntakeProcessedPhoto> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const compressed = await compressImageFile(file, 1024, 0.82);

  try {
    const analysis = await analyzeItemImage(
      compressed.base64,
      compressed.mimeType,
      reportType
    );

    const regions = analysis.sensitiveRegions || [];
    const hasRegions = regions.length > 0;
    const isSensitiveCategory = analysis.category === 'id_card';

    const publicImageUrl = hasRegions
      ? await blurSensitiveRegionsOnCanvas(compressed.dataUrl, regions)
      : compressed.dataUrl;

    const privacyShieldActive = hasRegions || isSensitiveCategory;

    logAgentActivity(
      'Intake Agent',
      `Autofilled ${analysis.category} form from uploaded photo`,
      hasRegions
        ? `Detected and blurred ${regions.length} sensitive region(s): ${regions
            .map((r) => r.label)
            .join(', ')}.`
        : 'Scanned image for PII (no faces, IDs, or phone numbers visible).',
      'completed'
    );

    return {
      publicImageUrl,
      compressedBase64: compressed.base64,
      mimeType: compressed.mimeType,
      privacyShieldActive,
      redactedRegions: regions,
      autofill: analysis,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI analysis unavailable';
    logAgentActivity(
      'Intake Agent',
      'Saved photo locally; AI autofill fell back to manual entry',
      msg,
      'fallback'
    );

    return {
      publicImageUrl: compressed.dataUrl,
      compressedBase64: compressed.base64,
      mimeType: compressed.mimeType,
      privacyShieldActive: false,
      redactedRegions: [],
      aiError: msg,
    };
  }
}

export async function runIntakeVoiceCleanup(
  transcript: string,
  speechLang: string
): Promise<{
  title: string;
  description: string;
  category: ItemCategory;
  brand: string;
  color: string;
  zoneName: string;
}> {
  const structured = await cleanVoiceTranscript(transcript, speechLang);
  logAgentActivity(
    'Intake Agent',
    `Structured voice report (${speechLang})`,
    `Extracted title "${structured.title}" and category "${structured.category}" from speech transcript.`,
    'completed'
  );
  return structured;
}

export async function runIntakeTranslateDescription(
  description: string,
  targetLang: Language = 'en'
): Promise<string | undefined> {
  if (!description.trim()) return undefined;
  try {
    const res = await translateText(description, targetLang);
    if (res.detectedLanguage.toLowerCase() !== 'english' && res.translatedText) {
      logAgentActivity(
        'Intake Agent',
        `Translated ${res.detectedLanguage} report text for cross-language matching`,
        'Normalized non-English description into English index while preserving original text.',
        'completed'
      );
      return res.translatedText;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export async function runIntakeSuggestQuestions(params: {
  title: string;
  description: string;
  category: string;
  distinguishingMarks: string[];
}) {
  const questions = await suggestSecretQuestions(params);
  logAgentActivity(
    'Intake Agent',
    `Suggested ${questions.length} secret verification questions`,
    `Tailored questions from item description and distinguishing marks for "${params.title}".`,
    'completed'
  );
  return questions;
}
