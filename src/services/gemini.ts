import { ItemCategory, Language, PrivacyRegion } from '../types';

export interface AutofillAnalysisResult {
  category: ItemCategory;
  brand: string;
  color: string;
  material: string;
  condition: string;
  distinguishingMarks: string[];
  visibleText: string;
  title: string;
  description: string;
  sensitiveRegions: PrivacyRegion[];
}

export interface Stage2Evaluation {
  candidateId: string;
  same_item_probability: number;
  matching_features: string[];
  conflicting_features: string[];
  distinguishing_marks: string[];
  reasoning: string;
}

export interface VerificationEvaluationResult {
  results: { question: string; score: number; matchReason: string }[];
  overallScore: number;
  passed: boolean;
  summary: string;
}

const VALID_CATEGORIES = new Set<ItemCategory>([
  'id_card',
  'phone',
  'wallet',
  'book',
  'bag',
  'keys',
  'accessories',
  'other',
]);

async function postJson<T>(url: string, body: unknown, timeoutMs = 24_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
    }
    return data as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('AI request timed out. Please try again or fill in the fields manually.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function analyzeItemImage(
  imageBase64: string,
  mimeType: string,
  reportType: 'lost' | 'found'
): Promise<AutofillAnalysisResult> {
  const raw = await postJson<AutofillAnalysisResult>('/api/gemini/analyze-image', {
    imageBase64,
    mimeType,
    reportType,
  });

  const normalizedCategory = VALID_CATEGORIES.has(raw.category) ? raw.category : 'other';
  const regions = Array.isArray(raw.sensitiveRegions)
    ? raw.sensitiveRegions.filter(
        (r) =>
          typeof r.ymin === 'number' &&
          typeof r.xmin === 'number' &&
          typeof r.ymax === 'number' &&
          typeof r.xmax === 'number' &&
          r.ymax > r.ymin &&
          r.xmax > r.xmin
      )
    : [];

  return {
    category: normalizedCategory,
    brand: String(raw.brand || ''),
    color: String(raw.color || ''),
    material: String(raw.material || ''),
    condition: String(raw.condition || ''),
    distinguishingMarks: Array.isArray(raw.distinguishingMarks)
      ? raw.distinguishingMarks.map(String).filter(Boolean)
      : [],
    visibleText: String(raw.visibleText || ''),
    title: String(raw.title || ''),
    description: String(raw.description || ''),
    sensitiveRegions: regions,
  };
}

export async function suggestSecretQuestions(params: {
  title: string;
  description: string;
  category: string;
  distinguishingMarks: string[];
}): Promise<{ question: string; hint: string }[]> {
  const res = await postJson<{ questions: { question: string; hint: string }[] }>(
    '/api/gemini/suggest-questions',
    params
  );
  if (!Array.isArray(res.questions)) {
    throw new Error('Invalid question suggestion format');
  }
  return res.questions;
}

export async function cleanVoiceTranscript(
  transcript: string,
  language: string
): Promise<{
  title: string;
  description: string;
  category: ItemCategory;
  brand: string;
  color: string;
  zoneName: string;
}> {
  const raw = await postJson<{
    title: string;
    description: string;
    category: ItemCategory;
    brand: string;
    color: string;
    zoneName: string;
  }>('/api/gemini/clean-transcript', { transcript, language });

  return {
    title: String(raw.title || ''),
    description: String(raw.description || transcript),
    category: VALID_CATEGORIES.has(raw.category) ? raw.category : 'other',
    brand: String(raw.brand || ''),
    color: String(raw.color || ''),
    zoneName: String(raw.zoneName || ''),
  };
}

export async function translateText(
  text: string,
  targetLanguage: Language
): Promise<{ translatedText: string; detectedLanguage: string }> {
  return postJson('/api/gemini/translate', { text, targetLanguage });
}

export async function compareItemsWithVision(
  lostItem: Record<string, unknown>,
  candidates: Record<string, unknown>[]
): Promise<Stage2Evaluation[]> {
  const res = await postJson<{ evaluations: Stage2Evaluation[] }>(
    '/api/gemini/match-items',
    { lostItem, candidates },
    32_000
  );
  if (!Array.isArray(res.evaluations)) {
    throw new Error('Invalid matching evaluations received');
  }
  return res.evaluations;
}

export async function generateOwnerChallengeQuestions(foundItem: {
  title: string;
  description: string;
  hiddenDetails: string;
  distinguishingMarks: string[];
  imageBase64?: string;
  mimeType?: string;
}): Promise<{ question: string; expectedConcept: string }[]> {
  const res = await postJson<{ questions: { question: string; expectedConcept: string }[] }>(
    '/api/gemini/verify-questions',
    { mode: 'generate_owner_questions', foundItem }
  );
  if (!Array.isArray(res.questions)) {
    throw new Error('Invalid challenge questions response');
  }
  return res.questions;
}

export async function evaluateVerificationAnswers(
  pairs: { question: string; expectedAnswer: string; submittedAnswer: string }[]
): Promise<VerificationEvaluationResult> {
  const res = await postJson<VerificationEvaluationResult>('/api/gemini/verify-questions', {
    mode: 'evaluate_answers',
    pairs,
  });
  if (typeof res.overallScore !== 'number' || typeof res.passed !== 'boolean') {
    throw new Error('Invalid evaluation response');
  }
  return res;
}
