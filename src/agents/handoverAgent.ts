import { completeHandoverReturn, saveHandoverSchedule } from '../services/handover';
import { storageService } from '../services/storage';
import { logAgentActivity } from './agentLogger';
import { dispatchAgentNotification } from './notificationAgent';

export function scheduleHandoverWithAgent(params: {
  matchId: string;
  pointId: string;
  pointName: string;
  timeSlot: string;
}) {
  const result = saveHandoverSchedule(params);
  if (!result) {
    throw new Error('Cannot schedule handover until both sides pass two-way verification.');
  }

  const lost = storageService.getState().lostReports.find((l) => l.id === result.match.lostId);
  logAgentActivity(
    'Handover Agent',
    `Scheduled handover at ${params.pointName} (${params.timeSlot})`,
    `Generated one-time code ${result.booking.otpCode} and QR payload; item remains locked until physical collection.`,
    'completed'
  );

  dispatchAgentNotification({
    title: `Handover Scheduled: ${lost?.title || 'Item'}`,
    body: `Meet at ${params.pointName} (${params.timeSlot}). One-time verification code: ${result.booking.otpCode}.`,
    category: 'handover',
    targetRole: 'all',
    matchId: params.matchId,
    emailSubject: `[FindIt] Handover Scheduled — Code ${result.booking.otpCode}`,
    emailBody: `Your handover is scheduled at ${params.pointName} during ${params.timeSlot}.\nOne-time confirmation code: ${result.booking.otpCode}\n\nNote: The item will only be marked Returned after Help Desk scans this QR or the owner confirms physical collection with this code.`,
    reason: 'Generated handover OTP/QR and notified both parties.',
  });

  return result;
}

export function confirmCollectionWithAgent(params: {
  matchId: string;
  otpOrQr: string;
  verifiedBy: 'admin_scanner' | 'owner_otp';
}) {
  const res = completeHandoverReturn(params);
  if (!res.ok) {
    logAgentActivity(
      'Handover Agent',
      'Rejected handover completion attempt',
      res.error || 'OTP/QR mismatch',
      'warning'
    );
    return res;
  }

  logAgentActivity(
    'Handover Agent',
    `Confirmed physical return of "${res.itemTitle || 'item'}"`,
    `Verified via ${params.verifiedBy === 'admin_scanner' ? 'Help Desk QR scanner' : 'Owner collection OTP'}. Closed lost report, archived found item, and awarded +100 pts to ${res.finderAlias || 'Finder'}.`,
    'completed'
  );

  dispatchAgentNotification({
    title: `Item Returned! ${res.itemTitle || ''}`,
    body: `Collection confirmed! ${res.finderAlias || 'Finder'} earned +100 points and the Trusted Returner badge.`,
    category: 'return',
    targetRole: 'all',
    matchId: params.matchId,
    emailSubject: `[FindIt] Return Complete — Thank You!`,
    emailBody: `"${res.itemTitle}" has been physically collected and marked Returned.\nThe lost report is closed, the found listing is archived, and ${res.finderAlias} received +100 Good Samaritan points.`,
    reason: 'Completed handover lifecycle and awarded finder reputation points.',
  });

  return res;
}
