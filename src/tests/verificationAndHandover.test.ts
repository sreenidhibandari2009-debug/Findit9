import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = vi.hoisted(() => {
  const map = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
    clear: () => map.clear(),
  });
  return map;
});

import { storageService } from '../services/storage';
import { recordVerificationOutcome } from '../services/verification';
import { completeHandoverReturn, saveHandoverSchedule } from '../services/handover';

describe('Two-Way Verification & Handover Lifecycle', () => {
  beforeEach(() => {
    store.clear();
    storageService.resetDemoData();
  });

  it('locks and escalates a match after 3 failed verification attempts', () => {
    const matchId = 'match-wallet-smooth';
    recordVerificationOutcome({
      matchId,
      side: 'finder',
      score: 20,
      passed: false,
      summary: 'Mismatch 1',
      answers: ['wrong 1'],
    });
    recordVerificationOutcome({
      matchId,
      side: 'finder',
      score: 30,
      passed: false,
      summary: 'Mismatch 2',
      answers: ['wrong 2'],
    });
    const final = recordVerificationOutcome({
      matchId,
      side: 'finder',
      score: 15,
      passed: false,
      summary: 'Mismatch 3',
      answers: ['wrong 3'],
    });

    expect(final?.finderVerification.locked).toBe(true);
    expect(final?.status).toBe('Escalated');
    expect(final?.suspiciousFlags.length).toBeGreaterThan(0);
  });

  it('only marks an item Returned after physical OTP/QR confirmation', () => {
    const matchId = 'match-wallet-smooth';

    // Pass both sides
    recordVerificationOutcome({
      matchId,
      side: 'finder',
      score: 92,
      passed: true,
      summary: 'Verified metro card & note',
      answers: ['Green metro card', 'Guitar chord sheet'],
    });
    const verified = recordVerificationOutcome({
      matchId,
      side: 'owner',
      score: 95,
      passed: true,
      summary: 'Verified inner pocket details',
      answers: ['Hyderabad Metro card', 'October receipt'],
    });
    expect(verified?.status).toBe('Verified');

    // Schedule handover
    const scheduled = saveHandoverSchedule({
      matchId,
      pointId: 'hp-1',
      pointName: 'Student Union Help Desk',
      timeSlot: 'Today, 16:30 – 17:00',
    });
    expect(scheduled).not.toBeNull();
    const otp = scheduled!.booking.otpCode;

    // Reject wrong OTP
    const badAttempt = completeHandoverReturn({
      matchId,
      otpOrQr: '000000',
      verifiedBy: 'owner_otp',
    });
    expect(badAttempt.ok).toBe(false);

    // Confirm with valid OTP
    const goodAttempt = completeHandoverReturn({
      matchId,
      otpOrQr: otp,
      verifiedBy: 'admin_scanner',
    });
    expect(goodAttempt.ok).toBe(true);

    const state = storageService.getState();
    const match = state.matches.find((m) => m.id === matchId);
    const lost = state.lostReports.find((l) => l.id === match?.lostId);
    const found = state.foundItems.find((f) => f.id === match?.foundId);

    expect(match?.status).toBe('Returned');
    expect(lost?.status).toBe('Returned');
    expect(found?.archived).toBe(true);
    expect(state.finderProfiles[found!.alias].points).toBeGreaterThan(150);
  });
});
