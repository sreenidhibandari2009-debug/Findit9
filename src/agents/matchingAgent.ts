import { FoundItem, LostReport, MatchRecord } from '../types';
import { compareItemsWithVision, generateOwnerChallengeQuestions } from '../services/gemini';
import { blendFinalScore, runStage1Filter, Stage1Candidate } from '../services/matching';
import { storageService } from '../services/storage';
import { imageUrlToBase64 } from '../utils/image';
import { logAgentActivity } from './agentLogger';
import { dispatchAgentNotification } from './notificationAgent';

function formatTimeDiff(minutes: number): string {
  if (minutes < 60) return `${minutes} min later`;
  const hrs = Math.round((minutes / 60) * 10) / 10;
  return `${hrs} hr${hrs === 1 ? '' : 's'} later`;
}

export interface RunMatchingOutcome {
  matchesCreatedOrUpdated: MatchRecord[];
  usedFallback: boolean;
  errorMessage?: string;
}

/**
 * Two-stage matching orchestrator for a LostReport against all active FoundItems.
 */
export async function runMatchingForLostReport(lostReportId: string): Promise<RunMatchingOutcome> {
  const state = storageService.getState();
  const lost = state.lostReports.find((r) => r.id === lostReportId);
  if (!lost) {
    return { matchesCreatedOrUpdated: [], usedFallback: false, errorMessage: 'Lost report not found.' };
  }

  const stage1 = runStage1Filter(lost, state.foundItems);
  if (stage1.length === 0) {
    logAgentActivity(
      'Matching Agent',
      `Stage 1 found 0 eligible candidates for "${lost.title}"`,
      'No unarchived found items matched category, 72h window, and 3 km radius.',
      'completed'
    );
    return { matchesCreatedOrUpdated: [], usedFallback: false };
  }

  logAgentActivity(
    'Matching Agent',
    `Stage 1 shortlisted ${stage1.length} candidate(s) for "${lost.title}"`,
    `Filtered by category (${lost.category}), 72h window, and campus distance.`,
    'completed'
  );

  return executeStage2AndPersist(lost, stage1);
}

/**
 * Runs matching when a new FoundItem is submitted against active LostReports.
 */
export async function runMatchingForFoundItem(foundItemId: string): Promise<RunMatchingOutcome> {
  const state = storageService.getState();
  const found = state.foundItems.find((f) => f.id === foundItemId);
  if (!found) {
    return { matchesCreatedOrUpdated: [], usedFallback: false, errorMessage: 'Found item not found.' };
  }

  const matchingLostReports = state.lostReports.filter(
    (l) => l.status !== 'Returned' && l.category === found.category
  );

  const created: MatchRecord[] = [];
  let anyFallback = false;
  let lastErr: string | undefined;

  for (const lost of matchingLostReports) {
    const candidates = runStage1Filter(lost, [found]);
    if (candidates.length === 0) continue;
    const outcome = await executeStage2AndPersist(lost, candidates);
    created.push(...outcome.matchesCreatedOrUpdated);
    if (outcome.usedFallback) anyFallback = true;
    if (outcome.errorMessage) lastErr = outcome.errorMessage;
  }

  return { matchesCreatedOrUpdated: created, usedFallback: anyFallback, errorMessage: lastErr };
}

async function executeStage2AndPersist(
  lost: LostReport,
  candidates: Stage1Candidate[]
): Promise<RunMatchingOutcome> {
  let usedFallback = false;
  let errorMessage: string | undefined;
  const savedMatches: MatchRecord[] = [];

  // Prepare multimodal payloads if photos exist
  const lostImg = lost.imageUrl ? await imageUrlToBase64(lost.imageUrl, 640) : null;
  const candidatePayloads = await Promise.all(
    candidates.map(async (c) => {
      const fImg = c.found.imageUrl ? await imageUrlToBase64(c.found.imageUrl, 640) : null;
      return {
        id: c.found.id,
        title: c.found.title,
        description: c.found.translatedDescription || c.found.description,
        category: c.found.category,
        brand: c.found.brand,
        color: c.found.color,
        material: c.found.material,
        distinguishingMarks: c.found.distinguishingMarks,
        zoneName: c.found.location.zoneName,
        timestamp: c.found.foundAt,
        imageBase64: fImg?.base64,
        mimeType: fImg?.mimeType,
      };
    })
  );

  let aiMap = new Map<
    string,
    {
      same_item_probability: number;
      matching_features: string[];
      conflicting_features: string[];
      distinguishing_marks: string[];
      reasoning: string;
    }
  >();

  try {
    const evaluations = await compareItemsWithVision(
      {
        id: lost.id,
        title: lost.title,
        description: lost.translatedDescription || lost.description,
        category: lost.category,
        brand: lost.brand,
        color: lost.color,
        material: lost.material,
        distinguishingMarks: lost.distinguishingMarks,
        zoneName: lost.location.zoneName,
        timestamp: lost.lostAt,
        imageBase64: lostImg?.base64,
        mimeType: lostImg?.mimeType,
      },
      candidatePayloads
    );

    for (const ev of evaluations) {
      aiMap.set(ev.candidateId, ev);
    }

    logAgentActivity(
      'Matching Agent',
      `Stage 2 multimodal evaluation finished for "${lost.title}"`,
      `Compared ${candidates.length} candidate(s) using Gemini vision + attribute analysis.`,
      'completed'
    );
  } catch (err) {
    usedFallback = true;
    errorMessage = err instanceof Error ? err.message : 'Gemini Stage 2 matching failed';
    logAgentActivity(
      'Matching Agent',
      `Fell back to text-only matching for "${lost.title}"`,
      `AI error: ${errorMessage}. Used Stage 1 text, time, and location similarity.`,
      'fallback'
    );
  }

  for (const cand of candidates) {
    const aiEval = aiMap.get(cand.found.id);
    const aiProbability = aiEval
      ? Math.max(0, Math.min(100, Math.round(aiEval.same_item_probability)))
      : cand.stage1Score;

    const finalScore = blendFinalScore({
      aiProbability,
      textSimilarity: cand.textSimilarity,
      timeScore: cand.timeScore,
      distanceScore: cand.distanceScore,
    });

    // Threshold: surface matches >= 45% (or update existing match records)
    const state = storageService.getState();
    const existingMatch = state.matches.find(
      (m) => m.lostId === lost.id && m.foundId === cand.found.id
    );
    if (finalScore < 45 && !existingMatch) {
      continue;
    }

    const matchingFeatures = aiEval?.matching_features?.length
      ? aiEval.matching_features
      : buildFallbackMatchingFeatures(lost, cand.found);
    const conflictingFeatures = aiEval?.conflicting_features || [];
    const distinguishingMarks = aiEval?.distinguishing_marks?.length
      ? aiEval.distinguishing_marks
      : cand.found.distinguishingMarks;

    const contextSummary = `${cand.distanceMeters} m apart, found ${formatTimeDiff(cand.timeDiffMinutes)}`;
    const explanation = aiEval?.reasoning
      ? `${aiEval.reasoning} (${contextSummary}).`
      : `Text, category, and proximity fallback match (${contextSummary}).`;

    // Generate Step B owner questions if new match
    let generatedQuestions = existingMatch?.ownerVerification.generatedQuestions || [];
    if (generatedQuestions.length === 0) {
      generatedQuestions = await buildOwnerQuestionsSafe(cand.found);
    }

    let persistedMatch: MatchRecord | null = null;
    let isBrandNew = false;

    storageService.update((draft) => {
      const idx = draft.matches.findIndex(
        (m) => m.lostId === lost.id && m.foundId === cand.found.id
      );
      if (idx >= 0) {
        const cur = draft.matches[idx];
        cur.stage1Score = cand.stage1Score;
        cur.aiProbability = aiProbability;
        cur.textSimilarity = cand.textSimilarity;
        cur.timeScore = cand.timeScore;
        cur.distanceScore = cand.distanceScore;
        cur.distanceMeters = cand.distanceMeters;
        cur.timeDiffMinutes = cand.timeDiffMinutes;
        cur.finalScore = finalScore;
        cur.matchingFeatures = matchingFeatures;
        cur.conflictingFeatures = conflictingFeatures;
        cur.distinguishingMarks = distinguishingMarks;
        cur.explanation = explanation;
        cur.usedFallback = usedFallback;
        cur.updatedAt = new Date().toISOString();
        persistedMatch = cur;
      } else {
        isBrandNew = true;
        const newMatch: MatchRecord = {
          id: `match-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          lostId: lost.id,
          foundId: cand.found.id,
          stage1Score: cand.stage1Score,
          aiProbability,
          textSimilarity: cand.textSimilarity,
          timeScore: cand.timeScore,
          distanceScore: cand.distanceScore,
          distanceMeters: cand.distanceMeters,
          timeDiffMinutes: cand.timeDiffMinutes,
          finalScore,
          matchingFeatures,
          conflictingFeatures,
          distinguishingMarks,
          explanation,
          usedFallback,
          status: 'Possible Match',
          finderVerification: {
            attempts: 0,
            maxAttempts: 3,
            passed: false,
            locked: false,
            history: [],
          },
          ownerVerification: {
            generatedQuestions,
            attempts: 0,
            maxAttempts: 3,
            passed: false,
            locked: false,
            history: [],
          },
          suspiciousFlags: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        draft.matches.unshift(newMatch);
        persistedMatch = newMatch;

        const lostRef = draft.lostReports.find((l) => l.id === lost.id);
        const foundRef = draft.foundItems.find((f) => f.id === cand.found.id);
        if (lostRef && lostRef.status === 'Lost') lostRef.status = 'Possible Match';
        if (foundRef && foundRef.status === 'Lost') foundRef.status = 'Possible Match';
      }
    });

    if (persistedMatch) {
      savedMatches.push(persistedMatch);
      if (isBrandNew && finalScore >= 55) {
        dispatchAgentNotification({
          title: `Possible Match (${finalScore}%): ${lost.title}`,
          body: `Matched with ${cand.found.alias}'s submission (${cand.distanceMeters} m apart). Complete verification to unlock chat.`,
          category: 'match',
          targetRole: 'all',
          matchId: (persistedMatch as MatchRecord).id,
          emailSubject: `[FindIt] Possible Match (${finalScore}%) for ${lost.title}`,
          emailBody: `Hi ${lost.alias},\n\nWe found a ${finalScore}% possible match for "${lost.title}".\nWhy it matched: ${explanation}\n\nOpen FindIt to start two-way verification.`,
          reason: `Notified ${lost.alias} and ${cand.found.alias} of new ${finalScore}% match.`,
        });
      }
    }
  }

  return { matchesCreatedOrUpdated: savedMatches, usedFallback, errorMessage };
}

async function buildOwnerQuestionsSafe(found: FoundItem) {
  try {
    const fImg = found.imageUrl ? await imageUrlToBase64(found.imageUrl, 512) : null;
    const qs = await generateOwnerChallengeQuestions({
      title: found.title,
      description: found.description,
      hiddenDetails: found.hiddenDetails,
      distinguishingMarks: found.distinguishingMarks,
      imageBase64: fImg?.base64,
      mimeType: fImg?.mimeType,
    });
    return qs.map((q, i) => ({
      id: `oq-${Date.now()}-${i}`,
      question: q.question,
      expectedConcept: q.expectedConcept,
    }));
  } catch {
    // Honest deterministic fallback question using finder's private notes
    return [
      {
        id: `oq-fb-${Date.now()}`,
        question: 'Describe one specific private detail, inside item, or hidden mark only the true owner would know.',
        expectedConcept: found.hiddenDetails || found.distinguishingMarks.join(', ') || found.description,
      },
    ];
  }
}

function buildFallbackMatchingFeatures(lost: LostReport, found: FoundItem): string[] {
  const feats: string[] = [`Same category (${lost.category})`];
  if (lost.brand && found.brand && lost.brand.toLowerCase() === found.brand.toLowerCase()) {
    feats.push(`Matching brand (${lost.brand})`);
  }
  if (lost.color && found.color && lost.color.toLowerCase() === found.color.toLowerCase()) {
    feats.push(`Matching color (${lost.color})`);
  }
  if (lost.location.zoneName === found.location.zoneName) {
    feats.push(`Same campus zone (${lost.location.zoneName})`);
  }
  return feats;
}
