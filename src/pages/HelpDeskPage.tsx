import React from 'react';
import { Clock, ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { HandoverPoint, HelpDesk } from '../types';
import { googleMapsDirectionsUrl } from '../utils/geo';
import { HelpDeskCard } from '../components/HelpDeskCard';

interface HelpDeskPageProps {
  helpDesks: HelpDesk[];
  handoverPoints: HandoverPoint[];
}

export const HelpDeskPage: React.FC<HelpDeskPageProps> = ({ helpDesks, handoverPoints }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Help Desks &amp; Safe Handover Points
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Direct phone, email, hours, and directions for campus Lost &amp; Found staff and staffed exchange counters.
        </p>
      </div>

      <HelpDeskCard desks={helpDesks} />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          All Verified Handover Points ({handoverPoints.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {handoverPoints.map((hp) => (
            <div
              key={hp.id}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">{hp.name}</h3>
                <span className="text-xs font-medium text-blue-600 dark:text-blue-400">{hp.type}</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{hp.description}</p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {hp.hours}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {hp.location.zoneName}
                </span>
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
                <a
                  href={`tel:${hp.contactPhone.replace(/\s+/g, '')}`}
                  className="font-semibold text-slate-800 dark:text-slate-200 hover:underline"
                >
                  Call {hp.contactPhone}
                </a>
                <a
                  href={googleMapsDirectionsUrl(hp.location.lat, hp.location.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Open in Google Maps <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <span>Safety &amp; Handover Rules</span>
        </h2>
        <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
          <li>· Never share personal phone numbers, room numbers, or home addresses in public listings or chat.</li>
          <li>· Always meet at a staffed Handover Point or Security Office during listed hours.</li>
          <li>· Items remain open until the Help Desk staff scans the handover QR or the owner confirms physical receipt with the 6-digit OTP.</li>
        </ul>
      </section>
    </div>
  );
};
