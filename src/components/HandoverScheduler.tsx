import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import confetti from 'canvas-confetti';
import { Award, CalendarClock, CheckCircle2, ExternalLink, MapPin, QrCode } from 'lucide-react';
import { HandoverPoint, MatchRecord, Role } from '../types';
import { confirmCollectionWithAgent, scheduleHandoverWithAgent } from '../agents/handoverAgent';
import { googleMapsDirectionsUrl } from '../utils/geo';

interface HandoverSchedulerProps {
  match: MatchRecord;
  handoverPoints: HandoverPoint[];
  role: Role;
}

const TIME_SLOTS = [
  'Today, 14:00 – 14:30',
  'Today, 16:30 – 17:00',
  'Tomorrow, 10:30 – 11:00',
  'Tomorrow, 15:00 – 15:30',
];

export const HandoverScheduler: React.FC<HandoverSchedulerProps> = ({
  match,
  handoverPoints,
  role,
}) => {
  const [selectedPointId, setSelectedPointId] = useState(handoverPoints[0]?.id || 'hp-1');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [returnedBanner, setReturnedBanner] = useState<string | null>(null);

  const isVerifiedOrLater =
    match.status === 'Verified' ||
    match.status === 'Handover Scheduled' ||
    match.status === 'Returned';

  useEffect(() => {
    if (!match.handover?.qrPayload) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(match.handover.qrPayload, { width: 180, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [match.handover?.qrPayload]);

  const handleSchedule = () => {
    setErrorMsg(null);
    const point = handoverPoints.find((p) => p.id === selectedPointId);
    if (!point) return;
    try {
      scheduleHandoverWithAgent({
        matchId: match.id,
        pointId: point.id,
        pointName: point.name,
        timeSlot,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to schedule handover');
    }
  };

  const handleConfirmCollection = (verifier: 'owner_otp' | 'admin_scanner') => {
    setErrorMsg(null);
    const res = confirmCollectionWithAgent({
      matchId: match.id,
      otpOrQr: otpInput,
      verifiedBy: verifier,
    });
    if (!res.ok) {
      setErrorMsg(res.error || 'Verification failed');
      return;
    }
    setReturnedBanner(
      `Collection confirmed! Item marked Returned and ${res.finderAlias || 'Finder'} earned +100 points.`
    );
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
  };

  if (!isVerifiedOrLater) {
    return (
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-sm text-slate-600 dark:text-slate-400">
        Handover scheduling unlocks once two-way verification passes. Items are never marked Returned until physical collection is confirmed via QR/OTP.
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>Safe Handover & Physical Return</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Items stay open until the one-time handover code or QR is scanned at physical pickup.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {returnedBanner && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-3">
          <Award className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{returnedBanner}</span>
        </div>
      )}

      {match.status === 'Verified' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {handoverPoints.map((hp) => {
              const selected = hp.id === selectedPointId;
              return (
                <button
                  key={hp.id}
                  type="button"
                  onClick={() => setSelectedPointId(hp.id)}
                  className={`text-left p-3.5 rounded-xl border transition-colors ${
                    selected
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {hp.name}
                    </span>
                    <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      {hp.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {hp.location.zoneName} · {hp.hours}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {hp.description}
                  </p>
                  <a
                    href={googleMapsDirectionsUrl(hp.location.lat, hp.location.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label
                htmlFor="handover-slot"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Preferred Time Slot
              </label>
              <select
                id="handover-slot"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleSchedule}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
            >
              Choose This Point + Generate QR/OTP
            </button>
          </div>
        </div>
      )}

      {match.handover && match.status === 'Handover Scheduled' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-4">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Handover QR code"
                className="w-32 h-32 rounded-lg border border-slate-200 bg-white p-1.5 shrink-0"
              />
            ) : (
              <div className="w-32 h-32 rounded-lg border border-slate-200 bg-white flex items-center justify-center">
                <QrCode className="w-10 h-10 text-slate-400" />
              </div>
            )}
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                One-Time Handover Code
              </p>
              <p className="font-mono tabular-nums text-2xl font-bold tracking-wider text-slate-900 dark:text-white">
                {match.handover.otpCode}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                {match.handover.pointName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {match.handover.timeSlot}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {role === 'admin'
                ? 'Help Desk Scanner: Enter OTP or QR payload to complete return'
                : role === 'owner'
                ? 'At pickup: Enter the one-time code after physically receiving your item'
                : 'Present this QR code to the Help Desk or Owner at pickup. Only they can confirm Returned.'}
            </p>
            {(role === 'owner' || role === 'admin') && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder={`Enter 6-digit OTP (${match.handover.otpCode})`}
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleConfirmCollection(role === 'admin' ? 'admin_scanner' : 'owner_otp')
                  }
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap"
                >
                  Confirm Collected
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {match.status === 'Returned' && match.handover && (
        <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-200">
                Item Returned & Archived
              </p>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                Collected at {match.handover.pointName} · Verified code {match.handover.otpCode}
              </p>
            </div>
          </div>
          <span className="font-mono tabular-nums text-xs text-emerald-700 dark:text-emerald-300">
            Finder +100 pts · Trusted Returner
          </span>
        </div>
      )}
    </section>
  );
};
