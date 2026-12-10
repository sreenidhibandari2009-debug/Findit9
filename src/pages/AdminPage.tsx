import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  CheckCircle2,
  QrCode,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  AgentLogEntry,
  FoundItem,
  LostReport,
  MatchRecord,
  Role,
} from '../types';
import { NAMED_ZONES } from '../utils/geo';
import { confirmCollectionWithAgent } from '../agents/handoverAgent';
import { storageService } from '../services/storage';
import { AgentActivityPanel } from '../components/AgentActivityPanel';

interface AdminPageProps {
  role: Role;
  onSwitchToAdmin: () => void;
  lostReports: LostReport[];
  foundItems: FoundItem[];
  matches: MatchRecord[];
  agentLogs: AgentLogEntry[];
  onOpenMatch: (matchId: string) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  role,
  onSwitchToAdmin,
  lostReports,
  foundItems,
  matches,
  agentLogs,
  onOpenMatch,
}) => {
  const [scanInput, setScanInput] = useState('');
  const [scanMatchId, setScanMatchId] = useState(
    () => matches.find((m) => m.status === 'Handover Scheduled')?.id || ''
  );
  const [scanResult, setScanResult] = useState<string | null>(null);

  const scheduledMatches = matches.filter((m) => m.status === 'Handover Scheduled');
  const escalatedMatches = matches.filter((m) => m.status === 'Escalated');
  const returnedCount = matches.filter((m) => m.status === 'Returned').length;
  const recoveryRate = matches.length > 0 ? Math.round((returnedCount / matches.length) * 100) : 0;

  // Hotspot counts per campus zone
  const zoneCounts = NAMED_ZONES.map((z) => ({
    zone: z.zoneName,
    lost: lostReports.filter((l) => l.location.zoneName === z.zoneName).length,
    found: foundItems.filter((f) => f.location.zoneName === z.zoneName).length,
  }));
  const maxZoneCount = Math.max(1, ...zoneCounts.map((z) => z.lost + z.found));

  const handleScanConfirm = (matchId: string, otpOrQr: string) => {
    setScanResult(null);
    const res = confirmCollectionWithAgent({
      matchId,
      otpOrQr,
      verifiedBy: 'admin_scanner',
    });
    if (!res.ok) {
      setScanResult(`Error: ${res.error}`);
      return;
    }
    setScanResult(
      `Confirmed! "${res.itemTitle}" marked Returned and ${res.finderAlias} awarded +100 points.`
    );
    setScanInput('');
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
  };

  const handleResolveEscalation = (matchId: string, action: 'approve' | 'dismiss') => {
    storageService.update((draft) => {
      const m = draft.matches.find((x) => x.id === matchId);
      if (!m) return;
      if (action === 'approve') {
        m.finderVerification.passed = true;
        m.finderVerification.locked = false;
        m.ownerVerification.passed = true;
        m.ownerVerification.locked = false;
        m.status = 'Verified';
      } else {
        m.status = 'Dismissed';
      }
      m.updatedAt = new Date().toISOString();
    });
  };

  if (role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 mx-auto text-blue-600" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Help Desk Staff Role Required
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Real user names, phone numbers, emails, escalation overrides, and the handover QR scanner are restricted to Help Desk Staff.
        </p>
        <button
          type="button"
          onClick={onSwitchToAdmin}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white"
        >
          Switch to Help Desk Staff Demo Role
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Help Desk &amp; Admin Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Staff access active · Inspect unmasked contact details, resolve escalations, and scan handover codes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => storageService.resetDemoData()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Seed Demo Data</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Lost / Found', value: `${lostReports.length} / ${foundItems.length}` },
          { label: 'Recovery Rate', value: `${recoveryRate}%` },
          { label: 'Scheduled Handovers', value: scheduledMatches.length },
          { label: 'Escalated Cases', value: escalatedMatches.length },
        ].map((k) => (
          <div
            key={k.label}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Handover Scanner & Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Handover QR / OTP Scanner */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Help Desk Handover QR / OTP Scanner
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scan the owner/finder's QR payload or enter their 6-digit OTP to confirm physical pickup and mark the item Returned.
          </p>

          {scheduledMatches.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              No handovers currently awaiting pickup. Schedule a Verified match first.
            </p>
          ) : (
            <div className="space-y-3">
              <select
                value={scanMatchId || scheduledMatches[0]?.id}
                onChange={(e) => setScanMatchId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {scheduledMatches.map((m) => {
                  const lost = lostReports.find((l) => l.id === m.lostId);
                  return (
                    <option key={m.id} value={m.id}>
                      {lost?.title} · Code: {m.handover?.otpCode} ({m.handover?.pointName})
                    </option>
                  );
                })}
              </select>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="Enter 6-digit OTP or FINDIT:HANDOVER:..."
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleScanConfirm(scanMatchId || scheduledMatches[0].id, scanInput)
                  }
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap"
                >
                  Verify &amp; Return
                </button>
              </div>
            </div>
          )}

          {scanResult && (
            <p className="text-xs font-medium text-blue-700 dark:text-blue-300">{scanResult}</p>
          )}
        </section>

        {/* Zone Hotspot Analytics Chart */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Loss Hotspot &amp; Recovery Analytics by Zone
          </h2>
          <div className="space-y-2.5">
            {zoneCounts.map((z) => {
              const total = z.lost + z.found;
              const widthPct = Math.round((total / maxZoneCount) * 100);
              return (
                <div key={z.zone} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{z.zone}</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {z.lost} lost · {z.found} found
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Escalations Queue */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>Escalations &amp; Claim Queue ({escalatedMatches.length})</span>
        </h2>

        {escalatedMatches.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            No locked or escalated verification cases right now.
          </p>
        ) : (
          <div className="space-y-3">
            {escalatedMatches.map((m) => {
              const lost = lostReports.find((l) => l.id === m.lostId);
              const found = foundItems.find((f) => f.id === m.foundId);
              return (
                <div
                  key={m.id}
                  className="p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 text-xs">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {lost?.title || m.id}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Owner: {lost?.contact.realName} ({lost?.contact.phone}) · Finder:{' '}
                      {found?.contact.realName} ({found?.contact.phone})
                    </p>
                    <p className="text-rose-700 dark:text-rose-300 font-mono">
                      Flags: {m.suspiciousFlags.join('; ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenMatch(m.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveEscalation(m.id, 'approve')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white"
                    >
                      Override &amp; Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveEscalation(m.id, 'dismiss')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white"
                    >
                      Dismiss Match
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Staff-Only Registry Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            All Items &amp; Protected Contact Registry (Staff Only)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Type</th>
                <th className="py-2.5 px-4 font-semibold">Item</th>
                <th className="py-2.5 px-4 font-semibold">Alias</th>
                <th className="py-2.5 px-4 font-semibold">Real Contact (Staff Only)</th>
                <th className="py-2.5 px-4 font-semibold">Zone</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {lostReports.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-4 font-semibold text-rose-600">Lost</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">{l.title}</td>
                  <td className="py-2.5 px-4 font-mono">{l.alias}</td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                    {l.contact.realName} · {l.contact.phone} · {l.contact.email}
                  </td>
                  <td className="py-2.5 px-4">{l.location.zoneName}</td>
                  <td className="py-2.5 px-4 font-medium">{l.status}</td>
                </tr>
              ))}
              {foundItems.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-4 font-semibold text-emerald-600">Found</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">{f.title}</td>
                  <td className="py-2.5 px-4 font-mono">{f.alias}</td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                    {f.contact.realName} · {f.contact.phone} · {f.contact.email}
                  </td>
                  <td className="py-2.5 px-4">{f.location.zoneName}</td>
                  <td className="py-2.5 px-4 font-medium">{f.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Embedded Live Agent Activity Log */}
      <AgentActivityPanel logs={agentLogs} />
    </div>
  );
};
