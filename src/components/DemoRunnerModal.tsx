import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Loader2, Play, X } from 'lucide-react';
import { FoundItem, LostReport } from '../types';
import { storageService } from '../services/storage';
import { runMatchingForLostReport } from '../agents/matchingAgent';
import { recordVerificationOutcome } from '../services/verification';
import { confirmCollectionWithAgent, scheduleHandoverWithAgent } from '../agents/handoverAgent';
import { logAgentActivity } from '../agents/agentLogger';

interface DemoRunnerModalProps {
  onClose: () => void;
  onOpenMatch: (matchId: string) => void;
}

export const DemoRunnerModal: React.FC<DemoRunnerModalProps> = ({ onClose, onOpenMatch }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [demoMatchId, setDemoMatchId] = useState<string | null>(null);
  const [demoOtp, setDemoOtp] = useState<string>('');
  const [statusLog, setStatusLog] = useState<string[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const appendLog = (line: string) => setStatusLog((prev) => [...prev, line]);

  const runFullStep = async () => {
    setBusy(true);
    try {
      if (stepIndex === 0) {
        // Step 1: Intake Lost + Found pair (simulated photo + Privacy Shield)
        const now = Date.now();
        const lostId = `lost-demo-${now}`;
        const foundId = `found-demo-${now}`;

        const demoLost: LostReport = {
          id: lostId,
          alias: 'Owner #A7F2',
          contact: {
            realName: 'Aarav Rao',
            phone: '+91 98490 55123',
            email: 'aarav.rao@campus.edu',
          },
          title: 'Demo: Navy Canvas Backpack with Brass Carabiner',
          description:
            'Left on the bench outside Student Union atrium. Contains a yellow notebook and has a brass carabiner clipped to the strap.',
          category: 'bag',
          brand: 'Herschel',
          color: 'Navy Blue',
          material: 'Canvas',
          condition: 'Good',
          distinguishingMarks: ['Brass carabiner on front strap', 'Stainless steel bottle'],
          visibleText: '',
          imageUrl: '/src/assets/images/seed_backpack_1796896960697.jpg',
          privacyShieldActive: true,
          redactedRegions: [
            { label: 'Hanging Student ID Card', ymin: 465, xmin: 755, ymax: 565, xmax: 812 },
          ],
          location: { lat: 17.4452, lng: 78.3486, zoneName: 'Student Union' },
          lostAt: new Date(now - 3600_000).toISOString(),
          createdAt: new Date(now - 3000_000).toISOString(),
          secretQuestions: [
            {
              id: 'demo-sq-1',
              question: 'What color hardcover notebook is inside the laptop sleeve?',
              expectedAnswer: 'Mustard yellow notebook',
            },
            {
              id: 'demo-sq-2',
              question: 'What cable is in the front pocket?',
              expectedAnswer: 'Red braided USB-C cable',
            },
          ],
          status: 'Lost',
        };

        const demoFound: FoundItem = {
          id: foundId,
          alias: 'Finder #K91D',
          contact: {
            realName: 'Priya Nair',
            phone: '+91 98112 44091',
            email: 'priya.nair@campus.edu',
          },
          title: 'Demo: Navy Canvas Commuter Backpack Found at Atrium',
          description:
            'Found a navy waxed canvas backpack with brass carabiner and hanging ID badge (blurred automatically) near Student Union.',
          category: 'bag',
          brand: 'Herschel',
          color: 'Navy Blue',
          material: 'Canvas',
          condition: 'Good',
          distinguishingMarks: ['Brass carabiner clip', 'Steel bottle in pocket'],
          visibleText: '',
          hiddenDetails: 'Mustard yellow dotted notebook inside sleeve and red braided Anker USB-C cable.',
          imageUrl: '/src/assets/images/seed_backpack_1796896960697.jpg',
          privacyShieldActive: true,
          redactedRegions: [
            { label: 'Hanging Student ID Card', ymin: 465, xmin: 755, ymax: 565, xmax: 812 },
          ],
          location: { lat: 17.4453, lng: 78.3487, zoneName: 'Student Union' },
          foundAt: new Date(now - 1200_000).toISOString(),
          createdAt: new Date(now - 1000_000).toISOString(),
          status: 'Lost',
        };

        storageService.update((draft) => {
          draft.lostReports.unshift(demoLost);
          draft.foundItems.unshift(demoFound);
        });

        logAgentActivity(
          'Intake Agent',
          'Demo intake created Lost & Found backpack pair with Privacy Shield',
          'Blurred hanging student ID card region and stripped contact details into staff-only vault.'
        );
        appendLog('1. Created demo Lost & Found reports with Privacy Shield active.');

        const outcome = await runMatchingForLostReport(lostId);
        const match = outcome.matchesCreatedOrUpdated[0];
        if (match) {
          setDemoMatchId(match.id);
          appendLog(
            `2. Matching Agent scored ${match.finalScore}% (${match.usedFallback ? 'text fallback' : 'Gemini Vision'}) -> Possible Match.`
          );
        }
        setStepIndex(1);
      } else if (stepIndex === 1 && demoMatchId) {
        // Step 2: Two-way verification
        recordVerificationOutcome({
          matchId: demoMatchId,
          side: 'finder',
          score: 94,
          passed: true,
          summary: 'Finder matched mustard yellow notebook and red braided cable.',
          answers: ['Mustard yellow dotted notebook', 'Red braided USB-C cable'],
        });
        recordVerificationOutcome({
          matchId: demoMatchId,
          side: 'owner',
          score: 96,
          passed: true,
          summary: 'Owner verified private pocket items.',
          answers: ['Yellow dotted hardcover', 'Red Anker USB-C'],
        });
        logAgentActivity(
          'Verification Agent',
          'Demo two-way verification passed (94% / 96%)',
          'Both owner and finder cleared 70% semantic threshold; anonymous chat unlocked.'
        );
        appendLog('3. Two-Way Verification passed! Anonymous Safe Chat unlocked.');
        setStepIndex(2);
      } else if (stepIndex === 2 && demoMatchId) {
        // Step 3: Schedule Handover
        const res = scheduleHandoverWithAgent({
          matchId: demoMatchId,
          pointId: 'hp-1',
          pointName: 'Student Union Help Desk',
          timeSlot: 'Today, 16:30 – 17:00',
        });
        if (res) {
          setDemoOtp(res.booking.otpCode);
          appendLog(
            `4. Handover scheduled at Student Union Help Desk. Generated OTP: ${res.booking.otpCode}.`
          );
        }
        setStepIndex(3);
      } else if (stepIndex === 3 && demoMatchId && demoOtp) {
        // Step 4: Physical return confirmation
        confirmCollectionWithAgent({
          matchId: demoMatchId,
          otpOrQr: demoOtp,
          verifiedBy: 'admin_scanner',
        });
        appendLog('5. Help Desk scanned QR/OTP! Item marked Returned and +100 pts awarded.');
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        setStepIndex(4);
      }
    } finally {
      setBusy(false);
    }
  };

  const stepLabels = [
    'Run Step 1: Intake + Privacy Shield + AI Matching',
    'Run Step 2: Pass Two-Way Verification & Unlock Chat',
    'Run Step 3: Schedule Safe Handover & Generate QR/OTP',
    'Run Step 4: Scan QR/OTP & Complete Return',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="demo-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
              3-Minute Guided Demo Mode
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Walk through the entire FindIt agentic lifecycle step by step.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close demo modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 min-h-[140px]">
          {statusLog.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click Step 1 below to pre-fill a Lost &amp; Found backpack pair with an unredacted ID badge, run the Intake Privacy Shield, and trigger the Matching Agent.
            </p>
          ) : (
            statusLog.map((line, i) => (
              <p key={i} className="text-xs text-slate-800 dark:text-slate-200 flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{line}</span>
              </p>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {stepIndex < 4 ? (
            <button
              type="button"
              disabled={busy}
              onClick={runFullStep}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{stepLabels[stepIndex]}</span>
            </button>
          ) : (
            <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              Full Demo Journey Complete!
            </span>
          )}

          {demoMatchId && (
            <button
              type="button"
              onClick={() => {
                onOpenMatch(demoMatchId);
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Inspect Match Live
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
