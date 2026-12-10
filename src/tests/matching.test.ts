import { describe, expect, it } from 'vitest';
import { blendFinalScore, computeTextSimilarity, runStage1Filter } from '../services/matching';
import { FoundItem, LostReport } from '../types';

const now = Date.now();
const iso = (offsetHours: number) => new Date(now + offsetHours * 3600_000).toISOString();

const lostWallet: LostReport = {
  id: 'lost-1',
  alias: 'Owner #A1B2',
  contact: { realName: 'Test', phone: '123', email: 'a@b.com' },
  title: 'Black Smooth Leather Bifold Wallet',
  description: 'Smooth black leather wallet with top-right tan scuff mark left in Library.',
  category: 'wallet',
  brand: 'Fossil',
  color: 'Black',
  material: 'Smooth Leather',
  condition: 'Scuffed',
  distinguishingMarks: ['Top-right tan scuff'],
  visibleText: '',
  privacyShieldActive: false,
  redactedRegions: [],
  location: { lat: 17.4458, lng: 78.3495, zoneName: 'Library' },
  lostAt: iso(-5),
  createdAt: iso(-5),
  secretQuestions: [{ id: 'q1', question: 'Card inside?', expectedAnswer: 'Metro card' }],
  status: 'Lost',
};

const matchingFound: FoundItem = {
  id: 'found-match',
  alias: 'Finder #C3D4',
  contact: { realName: 'Finder', phone: '456', email: 'c@d.com' },
  title: 'Black Smooth Leather Bifold Wallet',
  description: 'Smooth leather black wallet with tan scuff on top-right corner found in Library.',
  category: 'wallet',
  brand: 'Fossil',
  color: 'Black',
  material: 'Smooth Leather',
  condition: 'Scuffed',
  distinguishingMarks: ['Top-right tan scuff'],
  visibleText: '',
  hiddenDetails: 'Metro card',
  privacyShieldActive: false,
  redactedRegions: [],
  location: { lat: 17.4459, lng: 78.3496, zoneName: 'Library' },
  foundAt: iso(-3),
  createdAt: iso(-3),
  status: 'Lost',
};

const differentFound: FoundItem = {
  ...matchingFound,
  id: 'found-pebbled',
  title: 'Black Pebbled Cardholder with White Stitching',
  description: 'Pebbled cardholder with brass snap clasp at Canteen.',
  brand: 'Bellroy',
  material: 'Pebbled Leather',
  distinguishingMarks: ['White stitching', 'Brass snap'],
  location: { lat: 17.4446, lng: 78.3509, zoneName: 'Canteen' },
};

const tooLateFound: FoundItem = {
  ...matchingFound,
  id: 'found-late',
  foundAt: iso(80), // >72 hours after lostAt
};

describe('Stage 1 Matching & Scoring', () => {
  it('ranks the smooth scuffed wallet higher than the pebbled near-duplicate and excludes >72h items', () => {
    const candidates = runStage1Filter(lostWallet, [differentFound, tooLateFound, matchingFound]);
    expect(candidates.map((c) => c.found.id)).toEqual(['found-match', 'found-pebbled']);
    expect(candidates[0].stage1Score).toBeGreaterThan(candidates[1].stage1Score);
  });

  it('computes bounded text similarity and blended score', () => {
    const sim = computeTextSimilarity(lostWallet, matchingFound);
    expect(sim).toBeGreaterThan(60);
    expect(sim).toBeLessThanOrEqual(100);

    const blended = blendFinalScore({
      aiProbability: 95,
      textSimilarity: sim,
      timeScore: 95,
      distanceScore: 98,
    });
    expect(blended).toBeGreaterThanOrEqual(85);
    expect(blended).toBeLessThanOrEqual(99);
  });
});
