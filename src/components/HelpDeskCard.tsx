import React from 'react';
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { HelpDesk } from '../types';
import { googleMapsDirectionsUrl } from '../utils/geo';

interface HelpDeskCardProps {
  desks: HelpDesk[];
  compact?: boolean;
}

export const HelpDeskCard: React.FC<HelpDeskCardProps> = ({ desks, compact = false }) => {
  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Need Staff Assistance? Contact Help Desk
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Help Desk staff can inspect unredacted IDs, mediate escalations, and verify handovers.
        </p>
      </div>

      <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
        {desks.map((desk) => (
          <div
            key={desk.id}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {desk.name}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Lead: {desk.staffLead} · {desk.deskCode}
                </p>
              </div>
            </div>

            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{desk.hours}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{desk.location.zoneName}</span>
                <a
                  href={googleMapsDirectionsUrl(desk.location.lat, desk.location.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400 hover:underline ml-1"
                >
                  Directions <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={`tel:${desk.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call {desk.phone}</span>
              </a>
              <a
                href={`mailto:${desk.email}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
