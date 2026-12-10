import React, { useState } from 'react';
import { ExternalLink, Flame, MapPin } from 'lucide-react';
import { FoundItem, HandoverPoint, ItemCategory, LostReport } from '../types';
import { CATEGORY_LABELS } from '../i18n/translations';
import { googleMapsDirectionsUrl } from '../utils/geo';
import { CampusMap } from '../components/CampusMap';

interface MapPageProps {
  lostReports: LostReport[];
  foundItems: FoundItem[];
  handoverPoints: HandoverPoint[];
}

export const MapPage: React.FC<MapPageProps> = ({
  lostReports,
  foundItems,
  handoverPoints,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ItemCategory>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateWindow, setDateWindow] = useState<'all' | '24h' | '72h'>('all');
  const [showHeatmap, setShowHeatmap] = useState(false);

  const passesFilters = (item: { category: ItemCategory; status: string; timestamp: string }) => {
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (dateWindow !== 'all') {
      const hours = (Date.now() - new Date(item.timestamp).getTime()) / 3600_000;
      if (dateWindow === '24h' && hours > 24) return false;
      if (dateWindow === '72h' && hours > 72) return false;
    }
    return true;
  };

  const filteredLost = lostReports.filter((l) =>
    passesFilters({ category: l.category, status: l.status, timestamp: l.lostAt })
  );
  const filteredFound = foundItems.filter((f) =>
    passesFilters({ category: f.category, status: f.status, timestamp: f.foundAt })
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Campus &amp; Event Map
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Inspect lost hotspots, found submissions, and staffed handover points.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHeatmap((v) => !v)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
            showHeatmap
              ? 'bg-amber-600 text-white border-amber-600'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>{showHeatmap ? 'Hide Loss Heatmap' : 'Show Loss Heatmap'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | ItemCategory)}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
        >
          <option value="all">All Categories</option>
          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
        >
          <option value="all">All Statuses</option>
          <option value="Lost">Lost / Unmatched</option>
          <option value="Possible Match">Possible Match</option>
          <option value="Verified">Verified</option>
          <option value="Handover Scheduled">Handover Scheduled</option>
          <option value="Returned">Returned</option>
        </select>

        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          {(
            [
              { id: 'all', label: 'All Dates' },
              { id: '24h', label: 'Last 24h' },
              { id: '72h', label: 'Last 72h' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDateWindow(opt.id)}
              className={`px-3 py-1 text-xs font-medium rounded-md ${
                dateWindow === opt.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <CampusMap
            lostReports={filteredLost}
            foundItems={filteredFound}
            handoverPoints={handoverPoints}
            showHeatmap={showHeatmap}
            heightClass="h-[520px]"
          />
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Safe Handover Points
            </h2>
            <div className="space-y-3">
              {handoverPoints.map((hp) => (
                <div
                  key={hp.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {hp.name}
                    </p>
                    <span className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                      {hp.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {hp.location.zoneName} · {hp.hours}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{hp.description}</p>
                  <a
                    href={googleMapsDirectionsUrl(hp.location.lat, hp.location.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline pt-0.5"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
