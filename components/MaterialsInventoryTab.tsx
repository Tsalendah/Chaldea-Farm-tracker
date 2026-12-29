'use client';

import { Fragment, useMemo, useState } from 'react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Package,
} from 'lucide-react';
import { AggregatedMaterial } from '@/types/fgo';
import { formatClassDisplay, formatQP } from '@/lib/atlas';
import { SafeIcon } from './SafeIcon';
import { NumericField } from './NumericField';

interface MaterialsInventoryTabProps {
  materials: AggregatedMaterial[];
  totalQp: number;
  ownedQp: number;
  qpDeficit: number;
  onSetOwned: (materialId: number, amount: number) => void;
  onSetOwnedQp: (amount: number) => void;
  onGoToServants: () => void;
}

export function MaterialsInventoryTab({
  materials,
  totalQp,
  ownedQp,
  qpDeficit,
  onSetOwned,
  onSetOwnedQp,
  onGoToServants,
}: MaterialsInventoryTabProps) {
  const [search, setSearch] = useState('');
  const [deficitOnly, setDeficitOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const summary = useMemo(() => {
    const withDeficit = materials.filter((m) => m.deficit > 0);
    const totalDeficitUnits = withDeficit.reduce((s, m) => s + m.deficit, 0);
    const sufficientCount = materials.length - withDeficit.length;
    return {
      totalTypes: materials.length,
      deficitTypes: withDeficit.length,
      totalDeficitUnits,
      sufficientCount,
    };
  }, [materials]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((m) => {
      if (deficitOnly && m.deficit <= 0) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [materials, search, deficitOnly]);

  if (materials.length === 0) {
    return (
      <div className="rounded-[10px] border border-dashed border-hairline-strong bg-surface px-6 py-14 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md border border-hairline bg-well text-ink-secondary mb-4">
          <Package className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-white mb-1.5">
          No material requirements yet
        </h2>
        <p className="text-sm text-ink-secondary max-w-md mx-auto mb-6 leading-relaxed">
          Add Servants and set their target Ascension or Skill levels to aggregate
          your total material inventory and QP needs here.
        </p>
        <button
          type="button"
          onClick={onGoToServants}
          className="min-h-[44px] sm:min-h-[38px] rounded-full bg-white px-5 text-xs font-semibold text-black hover:bg-[#e6e6e6] transition-colors"
        >
          Go to My Servants
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Asymmetric Focal Summary Strip (no 4 equal boxed cards) */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-hairline">
        <div className="space-y-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted mb-1.5">
              <span className="text-gold">02</span>
              <span>INVENTORY LEDGER</span>
            </div>
            <h2 className="text-xs font-mono uppercase tracking-[0.05em] text-ink-secondary">
              QP Deficit
            </h2>
            <div
              className={`mt-1 text-3xl sm:text-4xl font-mono font-semibold tabular-nums tracking-[-0.03em] ${
                qpDeficit === 0 && totalQp > 0 ? 'text-ok' : 'text-gold'
              }`}
            >
              {qpDeficit === 0 && totalQp > 0 ? '0 (OK)' : formatQP(qpDeficit)}
              <span className="ml-2 text-xs font-normal text-ink-muted tracking-normal">
                of {formatQP(totalQp)} needed
              </span>
            </div>
          </div>

          <label className="flex flex-wrap items-center gap-2.5 text-xs text-ink-secondary">
            <span className="font-mono uppercase tracking-[0.04em] text-[11px] text-ink-muted">
              Owned QP
            </span>
            <NumericField
              id="owned-qp-input"
              min={0}
              step={100000}
              value={ownedQp}
              onChange={onSetOwnedQp}
              aria-label="Owned QP amount"
              className="w-40 min-h-[40px] sm:min-h-[34px] rounded-md border border-hairline bg-surface px-3 font-mono text-xs tabular-nums text-white hover:border-hairline-strong focus:border-white focus:outline-none"
            />
            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
              ({formatQP(ownedQp)})
            </span>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:gap-8 border-t lg:border-t-0 pt-4 lg:pt-0 border-hairline">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
              Tracked
            </div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-white">
              {summary.totalTypes}
            </div>
          </div>
          <div className="border-l border-hairline pl-4 sm:pl-8">
            <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
              Missing
            </div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-danger">
              {summary.deficitTypes}
              <span className="hidden sm:inline ml-1.5 text-xs font-normal text-ink-muted">
                ({summary.totalDeficitUnits} pcs)
              </span>
            </div>
          </div>
          <div className="border-l border-hairline pl-4 sm:pl-8">
            <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
              Stocked
            </div>
            <div className="mt-1 text-xl font-mono font-semibold tabular-nums text-ok">
              {summary.sufficientCount}
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="material-filter-input" className="sr-only">
            Filter materials
          </label>
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="material-filter-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter materials..."
            className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-hairline bg-surface pl-10 pr-3 text-sm text-white placeholder:text-ink-muted hover:border-hairline-strong focus:border-white focus:outline-none transition-colors"
          />
        </div>

        <div
          className="inline-flex items-center rounded-full border border-hairline bg-surface p-0.5 self-start sm:self-auto"
          role="group"
          aria-label="Material filter mode"
        >
          <button
            type="button"
            onClick={() => setDeficitOnly(false)}
            aria-pressed={!deficitOnly}
            className={`min-h-[38px] sm:min-h-[32px] px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              !deficitOnly
                ? 'bg-white text-black font-semibold'
                : 'text-ink-secondary hover:text-white'
            }`}
          >
            All ({materials.length})
          </button>
          <button
            type="button"
            onClick={() => setDeficitOnly(true)}
            aria-pressed={deficitOnly}
            className={`min-h-[38px] sm:min-h-[32px] px-3.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              deficitOnly
                ? 'bg-white text-black font-semibold'
                : 'text-ink-secondary hover:text-white'
            }`}
          >
            Deficit ({summary.deficitTypes})
          </button>
        </div>
      </div>

      {/* Empty Filter Result */}
      {filtered.length === 0 ? (
        <div className="rounded-[10px] border border-hairline bg-surface px-6 py-10 text-center text-sm text-ink-secondary">
          {deficitOnly
            ? 'All tracked materials are sufficiently stocked.'
            : `No materials match "${search}".`}
        </div>
      ) : (
        <>
          {/* Desktop Ledger Table */}
          <div className="hidden md:block rounded-[10px] border border-hairline bg-surface overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-[11px] font-mono uppercase tracking-[0.05em] text-ink-muted bg-well">
                  <th className="py-3 px-4 font-medium">Material</th>
                  <th className="py-3 px-4 font-medium text-right">Needed</th>
                  <th className="py-3 px-4 font-medium text-right">Owned</th>
                  <th className="py-3 px-4 font-medium text-right">Status</th>
                  <th className="py-3 px-4 font-medium text-right w-32">Servants</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((mat) => {
                  const isExpanded = expandedId === mat.id;
                  const isDeficit = mat.deficit > 0;
                  const pct =
                    mat.needed > 0
                      ? Math.min(100, Math.round((mat.owned / mat.needed) * 100))
                      : 100;
                  return (
                    <Fragment key={mat.id}>
                      <tr className="hover:bg-hover transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <SafeIcon
                              src={mat.icon}
                              alt={mat.name}
                              size={36}
                              rarity={mat.rarity}
                              className="w-9 h-9"
                            />
                            <div className="min-w-0 flex-1 max-w-xs">
                              <div className="font-medium text-white truncate">
                                {mat.name}
                              </div>
                              <div className="mt-1 flex items-center gap-2">
                                <span className="h-[2px] flex-1 bg-hairline-strong overflow-hidden">
                                  <span
                                    className={`block h-full transition-all duration-200 ${
                                      isDeficit ? 'bg-gold' : 'bg-ok'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </span>
                                <span className="text-[11px] font-mono tabular-nums text-ink-muted capitalize whitespace-nowrap">
                                  {mat.rarity}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-ink-secondary">
                          {mat.needed}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <NumericField
                            min={0}
                            value={mat.owned}
                            onChange={(val) => onSetOwned(mat.id, val)}
                            aria-label={`Owned amount of ${mat.name}`}
                            className="w-20 min-h-[34px] rounded-md border border-hairline bg-black px-2.5 text-right font-mono text-xs tabular-nums text-white hover:border-hairline-strong focus:border-white focus:outline-none"
                          />
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isDeficit ? (
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-danger">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              -{mat.deficit}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium tabular-nums text-ok">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              OK
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : mat.id)
                            }
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1.5 min-h-[32px] rounded-md border border-hairline bg-black px-2.5 text-xs text-ink-secondary hover:border-hairline-strong hover:text-white transition-colors"
                          >
                            <span className="font-mono tabular-nums">
                              {mat.servants.length}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-well">
                          <td colSpan={5} className="px-6 py-4">
                            <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted mb-3">
                              Servants requiring {mat.name}
                            </div>
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5">
                              {mat.servants.map((srv) => (
                                <div
                                  key={srv.uid}
                                  className="flex items-center justify-between gap-2 pb-2 border-b border-hairline"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <SafeIcon
                                      src={srv.face}
                                      alt={srv.name}
                                      size={28}
                                      variant="servant"
                                      className="w-7 h-7"
                                    />
                                    <div className="min-w-0">
                                      <div className="text-xs font-medium text-white truncate">
                                        {srv.name}
                                      </div>
                                      <div className="text-[11px] text-ink-muted">
                                        {formatClassDisplay(srv.className)}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="font-mono text-xs font-semibold tabular-nums text-gold shrink-0">
                                    ×{srv.amount}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Single-Container Hairline List */}
          <div className="md:hidden rounded-[10px] border border-hairline bg-surface divide-y divide-hairline overflow-hidden">
            {filtered.map((mat) => {
              const isExpanded = expandedId === mat.id;
              const isDeficit = mat.deficit > 0;
              const pct =
                mat.needed > 0
                  ? Math.min(100, Math.round((mat.owned / mat.needed) * 100))
                  : 100;
              return (
                <div key={mat.id} className="p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <SafeIcon
                        src={mat.icon}
                        alt={mat.name}
                        size={40}
                        rarity={mat.rarity}
                        className="w-10 h-10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-white truncate">
                          {mat.name}
                        </div>
                        <div className="text-xs text-ink-muted capitalize">
                          {mat.rarity} · Need{' '}
                          <span className="font-mono tabular-nums text-ink-secondary">
                            {mat.needed}
                          </span>
                        </div>
                        <div className="mt-1.5 h-[2px] w-full bg-hairline-strong overflow-hidden">
                          <div
                            className={`h-full ${isDeficit ? 'bg-gold' : 'bg-ok'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      {isDeficit ? (
                        <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold tabular-nums text-danger">
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          -{mat.deficit}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-ok">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          OK
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs text-ink-secondary">
                      <span>Owned</span>
                      <NumericField
                        min={0}
                        value={mat.owned}
                        onChange={(val) => onSetOwned(mat.id, val)}
                        aria-label={`Owned amount of ${mat.name}`}
                        className="w-20 min-h-[44px] rounded-md border border-hairline bg-black px-2.5 font-mono text-xs tabular-nums text-white focus:border-white focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : mat.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 min-h-[44px] rounded-md border border-hairline bg-black px-3 text-xs text-ink-secondary active:bg-hover"
                    >
                      {mat.servants.length} Servant
                      {mat.servants.length === 1 ? '' : 's'}
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="pt-2.5 border-t border-hairline space-y-2">
                      {mat.servants.map((srv) => (
                        <div
                          key={srv.uid}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-ink-secondary truncate">
                            {srv.name}{' '}
                            <span className="text-ink-muted">
                              ({formatClassDisplay(srv.className)})
                            </span>
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-gold shrink-0">
                            ×{srv.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
