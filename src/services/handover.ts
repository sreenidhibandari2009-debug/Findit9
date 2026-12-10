import { HandoverBooking, MatchRecord } from '../types';
import { storageService } from './storage';

export function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function saveHandoverSchedule(params: {
  matchId: string;
  pointId: string;
  pointName: string;
  timeSlot: string;
}): { match: MatchRecord; booking: HandoverBooking } | null {
  const otpCode = generateOtpCode();
  const qrPayload = `FINDIT:HANDOVER:${params.matchId}:${otpCode}`;
  const booking: HandoverBooking = {
    pointId: params.pointId,
    pointName: params.pointName,
    timeSlot: params.timeSlot,
    otpCode,
    qrPayload,
    scheduledAt: new Date().toISOString(),
  };

  let resultMatch: MatchRecord | null = null;
  storageService.update((draft) => {
    const match = draft.matches.find((m) => m.id === params.matchId);
    if (!match || match.status !== 'Verified') return;

    match.handover = booking;
    match.status = 'Handover Scheduled';
    match.updatedAt = new Date().toISOString();

    const lost = draft.lostReports.find((l) => l.id === match.lostId);
    const found = draft.foundItems.find((f) => f.id === match.foundId);
    if (lost) lost.status = 'Handover Scheduled';
    if (found) found.status = 'Handover Scheduled';

    draft.chatMessages.push({
      id: `msg-${Date.now()}`,
      matchId: match.id,
      senderAlias: 'System',
      senderRole: 'admin',
      text: `Handover scheduled at ${params.pointName} (${params.timeSlot}). Present the QR code or one-time code at pickup to mark the item Returned.`,
      timestamp: new Date().toISOString(),
      isSystem: true,
    });

    resultMatch = match;
  });

  return resultMatch ? { match: resultMatch, booking } : null;
}

export function completeHandoverReturn(params: {
  matchId: string;
  otpOrQr: string;
  verifiedBy: 'admin_scanner' | 'owner_otp';
}): { ok: boolean; error?: string; finderAlias?: string; itemTitle?: string } {
  const trimmed = params.otpOrQr.trim();
  const state = storageService.getState();
  const existing = state.matches.find((m) => m.id === params.matchId);

  if (!existing || !existing.handover) {
    return { ok: false, error: 'No scheduled handover exists for this match.' };
  }
  if (existing.status === 'Returned') {
    return { ok: false, error: 'This item has already been marked Returned.' };
  }

  const expectedOtp = existing.handover.otpCode;
  const expectedQr = existing.handover.qrPayload;
  if (trimmed !== expectedOtp && trimmed !== expectedQr) {
    return { ok: false, error: 'Invalid OTP or QR code. Physical collection cannot be confirmed.' };
  }

  let finderAlias = '';
  let itemTitle = '';

  storageService.update((draft) => {
    const match = draft.matches.find((m) => m.id === params.matchId);
    if (!match || !match.handover) return;

    match.status = 'Returned';
    match.handover.collectedAt = new Date().toISOString();
    match.handover.verifiedBy = params.verifiedBy;
    match.updatedAt = new Date().toISOString();

    const lost = draft.lostReports.find((l) => l.id === match.lostId);
    const found = draft.foundItems.find((f) => f.id === match.foundId);
    if (lost) {
      lost.status = 'Returned';
      itemTitle = lost.title;
    }
    if (found) {
      found.status = 'Returned';
      found.archived = true;
      finderAlias = found.alias;
    }

    if (finderAlias) {
      const profile = draft.finderProfiles[finderAlias] || {
        alias: finderAlias,
        points: 0,
        badges: [],
        returnsCompleted: 0,
      };
      profile.points += 100;
      profile.returnsCompleted += 1;
      if (!profile.badges.includes('Trusted Returner')) {
        profile.badges.push('Trusted Returner');
      }
      if (profile.returnsCompleted >= 2 && !profile.badges.includes('Campus Hero')) {
        profile.badges.push('Campus Hero');
      }
      draft.finderProfiles[finderAlias] = profile;
    }

    draft.chatMessages.push({
      id: `msg-${Date.now()}`,
      matchId: match.id,
      senderAlias: 'System',
      senderRole: 'admin',
      text: `Handover confirmed via ${params.verifiedBy === 'admin_scanner' ? 'Help Desk QR Scanner' : 'Owner Collection OTP'}. Item marked Returned and archived!`,
      timestamp: new Date().toISOString(),
      isSystem: true,
    });
  });

  return { ok: true, finderAlias, itemTitle };
}
