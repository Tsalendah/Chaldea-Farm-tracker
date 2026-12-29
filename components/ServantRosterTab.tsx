'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Loader2,
  Star,
  AlertTriangle,
  Users,
  Check,
} from 'lucide-react';
import {
  BasicServant,
  MaterialItemCost,
  Region,
  RosterServant,
  UpgradeRange,
} from '@/types/fgo';
import {
  computeServantRequirements,
  fetchBasicServants,
  fetchServantMaterials,
  formatClassDisplay,
  formatQP,
} from '@/lib/atlas';
import { FALLBACK_SERVANTS } from '@/data/freeQuests';
import { SafeIcon } from './SafeIcon';
import { NumericField } from './NumericField';

interface ServantRosterTabProps {
  region: Region;
  roster: RosterServant[];
  inventory: Record<string, number>;
  qpDeficit: number;
  trackedMaterialCount: number;
  deficitCount: number;
  onAddServant: (servant: RosterServant) => void;
  onUpdateServant: (
    uid: string,
    updater: (prev: RosterServant) => RosterServant
  ) => void;
  onApplyUpgrade: (
    uid: string,
    name: string,
    reqQp: number,
    reqItems: Map<number, MaterialItemCost>
  ) => void;
  onRemoveServant: (uid: string, name: string) => void;
  onError: (msg: string) => void;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function generateServantUid(collectionNo: number, fallbackCounter: number): string {
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : `${Date.now().toString(36)}-${fallbackCounter}`;
  return `${collectionNo}-${suffix}`;
}

export function ServantRosterTab({
  region,
  roster,
  inventory,
  qpDeficit,
  trackedMaterialCount,
  deficitCount,
  onAddServant,
  onUpdateServant,
  onApplyUpgrade,
  onRemoveServant,
  onError,
}: ServantRosterTabProps) {
  const [index, setIndex] = useState<BasicServant[]>([]);
  const [loadedRegion, setLoadedRegion] = useState<Region | null>(null);
  const [usingFallbackIndex, setUsingFallbackIndex] = useState(false);
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [confirmApplyUid, setConfirmApplyUid] = useState<string | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const uidCounterRef = useRef(0);

  const loadingIndex = loadedRegion !== region;

  useEffect(() => {
    let active = true;
    fetchBasicServants(region).then(({ servants, usedFallback }) => {
      if (!active) return;
      setIndex(servants);
      setUsingFallbackIndex(usedFallback);
      setLoadedRegion(region);
    });
    return () => {
      active = false;
    };
  }, [region]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setConfirmApplyUid(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index.slice(0, 10);
    return index
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.className.toLowerCase().includes(q) ||
          (s.originalName && s.originalName.toLowerCase().includes(q)) ||
          formatClassDisplay(s.className).toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [index, query]);

  const quickAddServants = useMemo(
    () =>
      FALLBACK_SERVANTS.slice(0, 5).map(
        (fav) => index.find((s) => s.collectionNo === fav.collectionNo) ?? fav
      ),
    [index]
  );

  const handleSelectServant = async (basic: BasicServant) => {
    setDropdownOpen(false);
    setAddingId(basic.collectionNo);
    try {
      const { data, usedFallback } = await fetchServantMaterials(
        region,
        basic.collectionNo
      );
      uidCounterRef.current += 1;
      const newServant: RosterServant = {
        uid: generateServantUid(basic.collectionNo, uidCounterRef.current),
        id: basic.id,
        collectionNo: basic.collectionNo,
        name: basic.name,
        className: basic.className,
        rarity: basic.rarity,
        face: basic.face,
        region,
        ascension: { current: 0, target: 4 },
        skills: [
          { current: 1, target: 9 },
          { current: 1, target: 9 },
          { current: 1, target: 9 },
        ],
        appends: [
          { current: 0, target: 0 },
          { current: 0, target: 0 },
          { current: 0, target: 0 },
        ],
        materials: data,
        isFallback: usedFallback,
      };
      onAddServant(newServant);
      setQuery('');
    } catch {
      onError(`Could not load upgrade data for ${basic.name}.`);
    } finally {
      setAddingId(null);
    }
  };

  const applyPreset = (
    uid: string,
    preset: 'maxAsc' | 'skills9' | 'skills10' | 'clearAppends'
  ) => {
    onUpdateServant(uid, (prev) => {
      if (preset === 'maxAsc') {
        return { ...prev, ascension: { ...prev.ascension, target: 4 } };
      }
      if (preset === 'skills9') {
        return {
          ...prev,
          skills: [
            { current: prev.skills[0].current, target: Math.max(prev.skills[0].current, 9) },
            { current: prev.skills[1].current, target: Math.max(prev.skills[1].current, 9) },
            { current: prev.skills[2].current, target: Math.max(prev.skills[2].current, 9) },
          ],
        };
      }
      if (preset === 'skills10') {
        return {
          ...prev,
          skills: [
            { current: prev.skills[0].current, target: 10 },
            { current: prev.skills[1].current, target: 10 },
            { current: prev.skills[2].current, target: 10 },
          ],
        };
      }
      return {
        ...prev,
        appends: [
          { current: prev.appends[0].current, target: prev.appends[0].current },
          { current: prev.appends[1].current, target: prev.appends[1].current },
          { current: prev.appends[2].current, target: prev.appends[2].current },
        ],
      };
    });
  };

  const updateRange = (
    range: UpgradeRange,
    field: 'current' | 'target',
    rawVal: number,
    min: number,
    max: number
  ): UpgradeRange => {
    const val = clamp(rawVal, min, max);
    if (field === 'current') {
      return { current: val, target: Math.max(val, range.target) };
    }
    return { current: Math.min(range.current, val), target: val };
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Asymmetric Command Band (hairline-separated, no outer box wrap) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6 border-b border-hairline">
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted mb-1.5">
              <span className="text-gold">01</span>
              <span>ROSTER LEDGER</span>
              <span aria-hidden="true">/</span>
              <span>{region}</span>
            </div>
            <h2 className="text-2xl sm:text-[26px] font-semibold tracking-[-0.025em] text-white">
              My Servants
            </h2>
            <p className="mt-1 text-sm text-ink-secondary leading-relaxed">
              Track Ascension, Active Skills, and Append targets
              {index.length > 0 ? ` across ${index.length} ${region} entries.` : '.'}
            </p>
            {usingFallbackIndex && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-warn">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Offline sample index active</span>
              </div>
            )}
          </div>

          {/* Hairline Telemetry Strip (gives mobile QP visibility too) */}
          <div className="grid grid-cols-3 border-t border-hairline pt-3.5 gap-3">
            <div>
              <div className="text-[11px] font-mono text-ink-muted uppercase tracking-[0.04em]">
                Roster
              </div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white">
                {roster.length}
              </div>
            </div>
            <div className="border-l border-hairline pl-3">
              <div className="text-[11px] font-mono text-ink-muted uppercase tracking-[0.04em]">
                Deficits
              </div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-white">
                {deficitCount}
                <span className="text-xs font-normal text-ink-muted">
                  /{trackedMaterialCount}
                </span>
              </div>
            </div>
            <div className="border-l border-hairline pl-3">
              <div className="text-[11px] font-mono text-ink-muted uppercase tracking-[0.04em]">
                QP Deficit
              </div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-gold">
                {formatQP(qpDeficit)}
              </div>
            </div>
          </div>
        </div>

        {/* Search & Quick Add */}
        <div className="lg:col-span-7 flex flex-col justify-end gap-3">
          <div ref={searchBoxRef} className="relative">
            <label
              htmlFor="servant-search-input"
              className="block text-xs font-medium text-ink-secondary mb-1.5"
            >
              Add Servant by name or class
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="servant-search-input"
                type="text"
                value={query}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={dropdownOpen}
                aria-controls="servant-search-results"
                placeholder="Search e.g. Altria Caster, Oberon, Berserker..."
                className="w-full min-h-[44px] rounded-md border border-hairline bg-surface pl-10 pr-10 py-2 text-sm text-white placeholder:text-ink-muted hover:border-hairline-strong focus:border-white focus:outline-none transition-colors"
              />
              {(loadingIndex || addingId !== null) && (
                <Loader2
                  className="w-4 h-4 text-ink-secondary animate-spin absolute right-3.5"
                  aria-hidden="true"
                />
              )}
            </div>

            {dropdownOpen && (
              <div
                id="servant-search-results"
                role="listbox"
                aria-label="Matching Servants"
                className="absolute left-0 right-0 top-full mt-1.5 z-40 max-h-80 overflow-y-auto rounded-[10px] border border-hairline-strong bg-surface shadow-[0_12px_32px_rgba(0,0,0,0.85)] divide-y divide-hairline"
              >
                {searchResults.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-ink-secondary">
                    No matching Servants found for &ldquo;{query}&rdquo;.
                  </div>
                ) : (
                  searchResults.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => handleSelectServant(s)}
                      disabled={addingId !== null}
                      className="w-full flex items-center justify-between gap-3 min-h-[52px] px-3.5 py-2 text-left hover:bg-hover active:bg-well transition-colors disabled:opacity-60"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SafeIcon
                          src={s.face}
                          alt={s.name}
                          size={38}
                          variant="servant"
                          className="w-9 h-9"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {s.name}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                            <span>{formatClassDisplay(s.className)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 text-gold font-mono tabular-nums">
                              {s.rarity}
                              <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                      </div>
                      <Plus className="w-4 h-4 text-ink-secondary shrink-0" aria-hidden="true" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Quick Add Row */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted mr-1">
              Quick add
            </span>
            {quickAddServants.map((fav) => (
              <button
                key={fav.collectionNo}
                type="button"
                disabled={addingId !== null}
                onClick={() => handleSelectServant(fav)}
                className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[30px] rounded-full border border-hairline bg-surface px-3 text-xs text-ink-secondary hover:border-hairline-strong hover:text-white active:bg-hover transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Plus className="w-3 h-3 text-ink-muted" aria-hidden="true" />
                {fav.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Empty State */}
      {roster.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-hairline-strong bg-surface px-6 py-14 sm:py-16 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md border border-hairline bg-well text-ink-secondary mb-4">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-white mb-1.5">
            Your Chaldea roster is empty
          </h3>
          <p className="text-sm text-ink-secondary max-w-md mx-auto mb-6 leading-relaxed">
            Search above or pick a Servant below to calculate Ascension, Active Skill,
            and Append Skill material needs.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            {quickAddServants.slice(0, 3).map((fav, idx) => (
              <button
                key={fav.collectionNo}
                type="button"
                onClick={() => handleSelectServant(fav)}
                disabled={addingId !== null}
                className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  idx === 0
                    ? 'bg-white text-black hover:bg-[#e6e6e6]'
                    : 'border border-hairline-strong bg-black text-white hover:bg-hover'
                }`}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add {fav.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
          {roster.map((servant, rosterIdx) => {
            const req = computeServantRequirements(servant);
            const hasPendingUpgrade = req.qp > 0 || req.items.size > 0;
            const confirmingApply = confirmApplyUid === servant.uid;
            const missingMats = Array.from(req.items.values())
              .map((item) => {
                const owned = Math.max(0, Math.floor(inventory[String(item.id)] ?? 0));
                return {
                  ...item,
                  deficit: Math.max(0, item.amount - owned),
                };
              })
              .sort((a, b) => b.deficit - a.deficit || b.amount - a.amount)
              .slice(0, 4);

            return (
              <article
                key={servant.uid}
                className="rounded-[10px] border border-hairline bg-surface flex flex-col divide-y divide-hairline overflow-hidden"
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <SafeIcon
                      src={servant.face}
                      alt={servant.name}
                      size={56}
                      variant="servant"
                      className="w-14 h-14"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted">
                        <span>{String(rosterIdx + 1).padStart(2, '0')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatClassDisplay(servant.className)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 text-gold tabular-nums">
                          {servant.rarity}
                          <Star className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-white truncate mt-0.5">
                        {servant.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs mt-0.5">
                        <span className="font-mono tabular-nums text-gold">
                          {formatQP(req.qp)} QP
                        </span>
                        {servant.isFallback && (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] text-warn"
                            title="Loaded from offline sample material data"
                          >
                            <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                            Offline sample
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveServant(servant.uid, servant.name)}
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] -m-1 rounded-md border border-transparent text-ink-muted hover:border-danger/40 hover:bg-danger/10 hover:text-danger transition-colors shrink-0"
                    aria-label={`Remove ${servant.name}`}
                    title="Remove Servant"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Preset & Apply Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 bg-well/60">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted mr-1">
                      Presets
                    </span>
                    <button
                      type="button"
                      onClick={() => applyPreset(servant.uid, 'maxAsc')}
                      className="min-h-[36px] sm:min-h-[28px] rounded-md border border-hairline bg-black px-2.5 text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      Max Asc
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(servant.uid, 'skills9')}
                      className="min-h-[36px] sm:min-h-[28px] rounded-md border border-hairline bg-black px-2.5 text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      9/9/9
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(servant.uid, 'skills10')}
                      className="min-h-[36px] sm:min-h-[28px] rounded-md border border-gold/40 bg-black px-2.5 text-xs font-medium text-gold hover:border-gold transition-colors whitespace-nowrap shrink-0"
                    >
                      10/10/10
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(servant.uid, 'clearAppends')}
                      className="min-h-[36px] sm:min-h-[28px] rounded-md px-2 text-xs text-ink-muted hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      Reset Appends
                    </button>
                  </div>

                  {hasPendingUpgrade && (
                    <div className="flex items-center gap-1.5">
                      {confirmingApply ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onApplyUpgrade(servant.uid, servant.name, req.qp, req.items);
                              setConfirmApplyUid(null);
                            }}
                            className="inline-flex items-center gap-1 min-h-[36px] sm:min-h-[28px] rounded-full bg-ok px-3 text-xs font-semibold text-black hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmApplyUid(null)}
                            className="min-h-[36px] sm:min-h-[28px] rounded-md px-2 text-xs text-ink-muted hover:text-white transition-colors whitespace-nowrap shrink-0"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmApplyUid(servant.uid)}
                          title="Set current levels to targets and deduct used materials and QP"
                          className="inline-flex items-center gap-1 min-h-[36px] sm:min-h-[28px] rounded-full border border-ok/45 bg-black px-3 text-xs font-medium text-ok hover:bg-ok/10 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Apply Upgrade
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Hairline-divided Upgrade Specs (no nested cards) */}
                <div className="divide-y divide-hairline px-4 sm:px-5">
                  {/* Ascension */}
                  <div className="flex items-center justify-between gap-3 py-3">
                    <span className="text-xs font-medium text-ink-secondary">
                      Ascension (0 to 4)
                    </span>
                    <div className="flex items-center gap-2 font-mono">
                      <NumericField
                        min={0}
                        max={4}
                        value={servant.ascension.current}
                        onChange={(val) =>
                          onUpdateServant(servant.uid, (prev) => ({
                            ...prev,
                            ascension: updateRange(
                              prev.ascension,
                              'current',
                              val,
                              0,
                              4
                            ),
                          }))
                        }
                        aria-label={`${servant.name} current ascension`}
                        className="w-14 min-h-[40px] sm:min-h-[34px] rounded-md border border-hairline bg-black px-2 text-center text-xs tabular-nums text-white hover:border-hairline-strong focus:border-white focus:outline-none"
                      />
                      <span className="text-ink-muted text-xs" aria-hidden="true">
                        /
                      </span>
                      <NumericField
                        min={0}
                        max={4}
                        value={servant.ascension.target}
                        onChange={(val) =>
                          onUpdateServant(servant.uid, (prev) => ({
                            ...prev,
                            ascension: updateRange(
                              prev.ascension,
                              'target',
                              val,
                              0,
                              4
                            ),
                          }))
                        }
                        aria-label={`${servant.name} target ascension`}
                        className="w-14 min-h-[40px] sm:min-h-[34px] rounded-md border border-hairline-strong bg-black px-2 text-center text-xs tabular-nums text-gold hover:border-gold focus:border-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Active Skills */}
                  <div className="py-3 space-y-2">
                    <div className="text-xs font-medium text-ink-secondary">
                      Active Skills (1 to 10)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-2 sm:gap-x-4">
                      {[0, 1, 2].map((idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between sm:flex-col sm:items-stretch gap-1.5"
                        >
                          <span className="text-[11px] font-mono text-ink-muted">
                            Skill {idx + 1}
                          </span>
                          <div className="flex items-center gap-1.5 font-mono">
                            <NumericField
                              min={1}
                              max={10}
                              value={servant.skills[idx].current}
                              onChange={(val) =>
                                onUpdateServant(servant.uid, (prev) => {
                                  const next = [...prev.skills] as RosterServant['skills'];
                                  next[idx] = updateRange(
                                    prev.skills[idx],
                                    'current',
                                    val,
                                    1,
                                    10
                                  );
                                  return { ...prev, skills: next };
                                })
                              }
                              aria-label={`${servant.name} skill ${idx + 1} current`}
                              className="w-16 sm:w-full min-w-0 min-h-[40px] sm:min-h-[34px] rounded-md border border-hairline bg-black px-1.5 text-center text-xs tabular-nums text-white hover:border-hairline-strong focus:border-white focus:outline-none"
                            />
                            <span className="text-ink-muted text-[11px]" aria-hidden="true">
                              /
                            </span>
                            <NumericField
                              min={1}
                              max={10}
                              value={servant.skills[idx].target}
                              onChange={(val) =>
                                onUpdateServant(servant.uid, (prev) => {
                                  const next = [...prev.skills] as RosterServant['skills'];
                                  next[idx] = updateRange(
                                    prev.skills[idx],
                                    'target',
                                    val,
                                    1,
                                    10
                                  );
                                  return { ...prev, skills: next };
                                })
                              }
                              aria-label={`${servant.name} skill ${idx + 1} target`}
                              className="w-16 sm:w-full min-w-0 min-h-[40px] sm:min-h-[34px] rounded-md border border-hairline-strong bg-black px-1.5 text-center text-xs tabular-nums text-gold hover:border-gold focus:border-white focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Append Skills */}
                  <div className="py-3 space-y-2">
                    <div className="text-xs font-medium text-ink-secondary">
                      Append Skills (0 to 10)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-2 sm:gap-x-4">
                      {[0, 1, 2].map((idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between sm:flex-col sm:items-stretch gap-1.5"
                        >
                          <span className="text-[11px] font-mono text-ink-muted">
                            Append {idx + 1}
                          </span>
                          <div className="flex items-center gap-1.5 font-mono">
                            <NumericField
                              min={0}
                              max={10}
                              value={servant.appends[idx].current}
                              onChange={(val) =>
                                onUpdateServant(servant.uid, (prev) => {
                                  const next = [...prev.appends] as RosterServant['appends'];
                                  next[idx] = updateRange(
                                    prev.appends[idx],
                                    'current',
                                    val,
                                    0,
                                    10
                                  );
                                  return { ...prev, appends: next };
                                })
                              }
                              aria-label={`${servant.name} append ${idx + 1} current`}
                              className="w-16 sm:w-full min-w-0 min-h-[40px] sm:min-h-[34px] rounded-md border border-hairline bg-black px-1.5 text-center text-xs tabular-nums text-white hover:border-hairline-strong focus:border-white focus:outline-none"
                            />
                            <span className="text-ink-muted text-[11px]" aria-hidden="true">
                              /
                            </span>
                            <NumericField
                              min={0}
                              max={10}
                              value={servant.appends[idx].target}
                              onChange={(val) =>
                                onUpdateServant(servant.uid, (prev) => {
                                  const next = [...prev.appends] as RosterServant['appends'];
                                  next[idx] = updateRange(
                                    prev.appends[idx],
                                    'target',
                                    val,
                                    0,
                                    10
                                  );
                                  return { ...prev, appends: next };
                                })
                              }
                              aria-label={`${servant.name} append ${idx + 1} target`}
                              className="w-16 sm:w-full min-w-0 min-h-[40px] sm:min-h-[34px] rounded-md border border-hairline-strong bg-black px-1.5 text-center text-xs tabular-nums text-white hover:border-white focus:border-white focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Top required materials */}
                <div className="px-4 sm:px-5 py-3.5 mt-auto">
                  <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted mb-2.5">
                    <span className="uppercase tracking-[0.04em]">Top materials</span>
                    {req.items.size > 4 && (
                      <span className="tabular-nums">+{req.items.size - 4} more</span>
                    )}
                  </div>
                  {missingMats.length === 0 ? (
                    <p className="text-xs text-ok">
                      No additional materials needed for current targets.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {missingMats.map((m) => (
                        <div key={m.id} className="flex items-center gap-2.5 min-w-0">
                          <SafeIcon
                            src={m.icon}
                            alt={m.name}
                            size={28}
                            rarity={m.rarity}
                            className="w-7 h-7"
                          />
                          <div className="min-w-0">
                            <div className="text-xs text-white truncate">{m.name}</div>
                            <div className="text-[11px] font-mono tabular-nums text-ink-muted">
                              {m.amount} req
                              {m.deficit > 0 ? (
                                <span className="text-danger"> (-{m.deficit})</span>
                              ) : (
                                <span className="text-ok"> (OK)</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
