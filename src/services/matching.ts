import { FoundItem, LostReport } from '../types';
import { haversineMeters } from '../utils/geo';

export interface Stage1Candidate {
  found: FoundItem;
  stage1Score: number;
  textSimilarity: number;
  timeScore: number;
  distanceScore: number;
  distanceMeters: number;
  timeDiffMinutes: number;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2)
  );
}

export function computeTextSimilarity(lost: LostReport, found: FoundItem): number {
  const lostText = [
    lost.title,
    lost.description,
    lost.translatedDescription || '',
    lost.brand,
    lost.color,
    lost.material,
    lost.visibleText,
    ...lost.distinguishingMarks,
  ].join(' ');

  const foundText = [
    found.title,
    found.description,
    found.translatedDescription || '',
    found.brand,
    found.color,
    found.material,
    found.visibleText,
    ...found.distinguishingMarks,
  ].join(' ');

  const a = tokenize(lostText);
  const b = tokenize(foundText);
  if (a.size === 0 || b.size === 0) return 30;

  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = new Set([...a, ...b]).size;
  const jaccard = union > 0 ? intersection / union : 0;

  // Brand & color bonus
  let bonus = 0;
  if (lost.brand && found.brand && lost.brand.toLowerCase() === found.brand.toLowerCase()) bonus += 20;
  if (lost.color && found.color && lost.color.toLowerCase().includes(found.color.toLowerCase())) bonus += 12;

  return Math.min(100, Math.round(jaccard * 140 + bonus));
}

/**
 * Stage 1 cheap filter: category, 72h time window (found after lost), distance, keyword overlap.
 */
export function runStage1Filter(lost: LostReport, foundItems: FoundItem[]): Stage1Candidate[] {
  const lostMs = new Date(lost.lostAt).getTime();
  const results: Stage1Candidate[] = [];

  for (const found of foundItems) {
    if (found.archived || found.status === 'Returned') continue;

    // Category filter (exact match, or accessories/other soft fallback)
    if (found.category !== lost.category) continue;

    // Time window: found >= lost - 120 mins (clock tolerance) and <= +72 hours
    const foundMs = new Date(found.foundAt).getTime();
    const diffMinutes = Math.round((foundMs - lostMs) / 60_000);
    if (diffMinutes < -120 || diffMinutes > 72 * 60) continue;

    const absHours = Math.abs(diffMinutes) / 60;
    const timeScore = Math.max(20, Math.round(100 - absHours * 1.1));

    const distanceMeters = haversineMeters(lost.location, found.location);
    if (distanceMeters > 3000) continue;
    const distanceScore = Math.max(15, Math.round(100 - distanceMeters / 8));

    const textSimilarity = computeTextSimilarity(lost, found);

    const stage1Score = Math.round(
      0.45 * textSimilarity + 0.30 * distanceScore + 0.25 * timeScore
    );

    results.push({
      found,
      stage1Score,
      textSimilarity,
      timeScore,
      distanceScore,
      distanceMeters,
      timeDiffMinutes: Math.max(0, diffMinutes),
    });
  }

  return results.sort((a, b) => b.stage1Score - a.stage1Score).slice(0, 5);
}

export function blendFinalScore(params: {
  aiProbability: number;
  textSimilarity: number;
  timeScore: number;
  distanceScore: number;
}): number {
  return Math.min(
    99,
    Math.max(
      5,
      Math.round(
        0.5 * params.aiProbability +
          0.22 * params.textSimilarity +
          0.14 * params.timeScore +
          0.14 * params.distanceScore
      )
    )
  );
}
