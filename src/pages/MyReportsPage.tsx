import React, { useMemo, useState } from 'react';
import { ArrowRight, Award, Search } from 'lucide-react';
import { FinderRewardProfile, FoundItem, LostReport, MatchRecord, Role } from '../types';
import { CATEGORY_LABELS } from '../i18n/translations';
import { PrivacyImage } from '../components/PrivacyImage';
import { ScoreRing } from '../components/ScoreRing';

interface MyReportsPageProps {
  role: Role;
  activeOwnerAlias: string;
  activeFinderAlias: string;
  lostReports: LostReport[];
  foundItems: FoundItem[];
  matches: MatchRecord[];
  finderProfiles: Record<string, FinderRewardProfile>;
  onOpenMatch: (matchId: string) => void;
  onCreateReport: (type: 'lost' | 'found') => void;
}

export const MyReportsPage: React.FC<MyReportsPageProps> = ({
  role,
  activeOwnerAlias,
  activeFinderAlias,
  lostReports,
  foundItems,
  matches,
  finderProfiles,
  onOpenMatch,
  onCreateReport,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewScope, setViewScope] = useState<'mine' | 'campus'>('campus');

  const finderProfile = finderProfiles[activeFinderAlias];

  const lostById = useMemo(
    () => new Map(lostReports.map((l) => [l.id, l])),
    [lostReports]
  );
  const foundById = useMemo(
    () => new Map(foundItems.map((f) => [f.id, f])),
    [foundItems]
  );

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return matches.filter((m) => {
      const lost = lostById.get(m.lostId);
      const found = foundById.get(m.foundId);
      if (!lost || !found) return false;

      if (viewScope === 'mine') {
        if (role === 'owner' && lost.alias !== activeOwnerAlias) return false;
        if (role === 'finder' && found.alias !== activeFinderAlias) return false;
      }

      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (q) {
        return (
          lost.title.toLowerCase().includes(q) ||
          found.title.toLowerCase().includes(q) ||
          lost.location.zoneName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [matches, lostById, foundById, viewScope, role, activeOwnerAlias, activeFinderAlias, statusFilter, search]);

  const unmatchedLost = useMemo(
    () =>
      lostReports.filter(
        (l) => !matches.some((m) => m.lostId === l.id) && (viewScope === 'campus' || l.alias === activeOwnerAlias)
      ),
    [lostReports, matches, viewScope, activeOwnerAlias]
  );
  const unmatchedFound = useMemo(
    () =>
      foundItems.filter(
        (f) =>
          !f.archived &&
          !matches.some((m) => m.foundId === f.id) &&
          (viewScope === 'campus' || f.alias === activeFinderAlias)
      ),
    [foundItems, matches, viewScope, activeFinderAlias]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            My Reports &amp; Active Matches
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {role === 'admin'
              ? 'Help Desk Staff view · Real identities visible on Match Detail & Admin Console.'
              : `Viewing as ${role === 'owner' ? activeOwnerAlias : activeFinderAlias} · Personal contact info is hidden from other users.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCreateReport('lost')}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
          >
            + Report Lost
          </button>
          <button
            type="button"
            onClick={() => onCreateReport('found')}
            className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            + Report Found
          </button>
        </div>
      </div>

      {/* Finder Good Samaritan Rewards Card */}
      {role === 'finder' && finderProfile && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {finderProfile.alias} · Good Samaritan Recognition
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Badges: {finderProfile.badges.join(' · ') || 'None yet'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 font-mono tabular-nums text-sm">
            <div>
              <span className="text-xs text-slate-500 block">Points</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {finderProfile.points}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Returns</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {finderProfile.returnsCompleted}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewScope('campus')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                viewScope === 'campus'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All Campus Items
            </button>
            <button
              type="button"
              onClick={() => setViewScope('mine')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                viewScope === 'mine'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              My Alias Only
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            <option value="Possible Match">Possible Match</option>
            <option value="Verified">Verified</option>
            <option value="Handover Scheduled">Handover Scheduled</option>
            <option value="Returned">Returned</option>
            <option value="Escalated">Escalated</option>
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or zone..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Matches Grid */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Matched Pairs ({filteredMatches.length})
        </h2>
        {filteredMatches.length === 0 ? (
          <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
            No matches found for this filter. Submit a report or run Demo Mode to generate a match.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredMatches.map((m) => {
              const lost = lostById.get(m.lostId)!;
              const found = foundById.get(m.foundId)!;
              return (
                <div
                  key={m.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open match ${lost.title}, ${m.finalScore}% match`}
                  onClick={() => onOpenMatch(m.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenMatch(m.id);
                    }
                  }}
                  className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 transition-colors p-5 flex flex-col sm:flex-row gap-4"
                >
                  <PrivacyImage
                    src={found.imageUrl || lost.imageUrl}
                    alt={lost.title}
                    privacyShieldActive={found.privacyShieldActive || lost.privacyShieldActive}
                    redactedRegions={found.redactedRegions}
                    className="w-full sm:w-36 h-36 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {CATEGORY_LABELS[lost.category]} · {lost.location.zoneName} · {m.status}
                        </p>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                          {lost.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {lost.alias} ↔ {found.alias}
                        </p>
                      </div>
                      <ScoreRing score={m.finalScore} size={58} strokeWidth={5} />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {m.explanation}
                    </p>
                    <div className="pt-1 flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums text-slate-500">
                        {m.distanceMeters} m · {m.timeDiffMinutes} min gap
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                        Open Case <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Open Unmatched Lost & Found Listings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Unmatched Lost Reports ({unmatchedLost.length})
          </h2>
          <div className="space-y-3">
            {unmatchedLost.map((l) => (
              <div
                key={l.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {CATEGORY_LABELS[l.category]} · {l.location.zoneName} · {l.alias}
                  </span>
                  <span className="font-medium text-rose-600 dark:text-rose-400">{l.status}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{l.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {l.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Unmatched Found Submissions ({unmatchedFound.length})
          </h2>
          <div className="space-y-3">
            {unmatchedFound.map((f) => (
              <div
                key={f.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {CATEGORY_LABELS[f.category]} · {f.location.zoneName} · {f.alias}
                  </span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    Awaiting match
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {f.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
