'use client';

import { useMemo } from 'react';
import { FreeQuest, RosterServant } from '@/types/fgo';
import {
  formatClassDisplay,
  getClassAdvantages,
  suggestPartyCompositions,
} from '@/lib/atlas';
import { SafeIcon } from './SafeIcon';

interface SelectableNodeOption {
  quest: FreeQuest;
  label: string;
  tag: string;
  estimatedRuns: number;
}

interface PartyNodePlannerSectionProps {
  selectableNodes: SelectableNodeOption[];
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
  roster: RosterServant[];
}

export function PartyNodePlannerSection({
  selectableNodes,
  selectedNodeId,
  onSelectNode,
  roster,
}: PartyNodePlannerSectionProps) {
  const activeOption = useMemo(() => {
    if (selectableNodes.length === 0) return null;
    return (
      selectableNodes.find((n) => n.quest.id === selectedNodeId) ??
      selectableNodes[0]
    );
  }, [selectableNodes, selectedNodeId]);

  const compositions = useMemo(() => {
    if (!activeOption) return [];
    return suggestPartyCompositions(activeOption.quest, roster);
  }, [activeOption, roster]);

  const bondedCandidates = useMemo(() => {
    if (!activeOption) return [];
    const baseBond = activeOption.quest.bondPerRun ?? 600;
    const estRuns = Math.max(1, activeOption.estimatedRuns || 10);

    const sorted = [...roster].sort(
      (a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name)
    );
    if (sorted.length === 0) {
      return [
        {
          id: 'demo-1',
          name: 'Altria Caster',
          className: 'caster',
          rarity: 5,
          face: 'https://static.atlasacademy.io/NA/Faces/f_5045000.png',
          bondGain: baseBond * estRuns,
        },
        {
          id: 'demo-2',
          name: 'Oberon',
          className: 'pretender',
          rarity: 5,
          face: 'https://static.atlasacademy.io/NA/Faces/f_28001000.png',
          bondGain: baseBond * estRuns,
        },
        {
          id: 'demo-3',
          name: 'Koyanskaya of Light',
          className: 'assassin',
          rarity: 5,
          face: 'https://static.atlasacademy.io/NA/Faces/f_6042000.png',
          bondGain: baseBond * estRuns,
        },
      ];
    }

    return sorted.slice(0, 4).map((s) => ({
      id: s.uid,
      name: s.name,
      className: s.className,
      rarity: s.rarity,
      face: s.face,
      bondGain: baseBond * estRuns,
    }));
  }, [activeOption, roster]);

  if (!activeOption) {
    return null;
  }

  const quest = activeOption.quest;
  const advantageClasses = getClassAdvantages(quest.enemyClasses);
  const baseBond = quest.bondPerRun ?? 600;
  const boostedBondPerRun = Math.round(baseBond * 1.2);

  return (
    <section
      id="party-node-planner"
      className="space-y-4 scroll-mt-24"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted mb-1">
            <span className="text-gold">04</span>
            <span>PARTY CONFIG</span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
            Party & Node Planner
          </h2>
        </div>

        <label className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 text-xs text-ink-secondary">
          <span className="whitespace-nowrap shrink-0 font-mono uppercase tracking-[0.04em] text-[11px] text-ink-muted">
            Active Node
          </span>
          <select
            value={quest.id}
            onChange={(e) => onSelectNode(e.target.value)}
            className="min-h-[44px] sm:min-h-[38px] rounded-md border border-hairline bg-surface px-3 text-xs text-white hover:border-hairline-strong focus:border-white focus:outline-none max-w-full sm:max-w-xs"
          >
            {selectableNodes.map((opt) => (
              <option key={opt.quest.id} value={opt.quest.id}>
                {opt.label} ({opt.tag})
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Single Outer Hairline Container with Spec Dividers */}
      <div className="rounded-[10px] border border-hairline bg-surface divide-y divide-hairline overflow-hidden">
        {/* Technical Spec Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-well/60">
          <div className="p-4 border-b border-r lg:border-b-0 border-hairline">
            <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
              Wave Layout
            </div>
            <div className="mt-1 text-sm font-mono font-semibold text-white tabular-nums">
              {quest.waveLayout ?? '3 / 3 / 2'}
            </div>
            <div className="mt-0.5 text-[11px] text-ink-muted truncate">
              {quest.traitNotes ?? 'Standard enemies'}
            </div>
          </div>

          <div className="p-4 border-b lg:border-b-0 lg:border-r border-hairline">
            <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
              Enemy Classes
            </div>
            <div className="mt-1 text-sm font-medium text-white">
              {(quest.enemyClasses ?? ['Mixed']).join(' · ')}
            </div>
            <div className="mt-0.5 text-[11px] font-mono tabular-nums text-ink-muted">
              {quest.apCost} AP / run
            </div>
          </div>

          <div className="p-4 border-r border-hairline">
            <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
              Advantage
            </div>
            <div className="mt-1 text-sm font-medium text-ok">
              {advantageClasses.join(' · ')}
            </div>
            <div className="mt-0.5 text-[11px] text-ink-muted">
              Class priority
            </div>
          </div>

          <div className="p-4">
            <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
              Bond Yield
            </div>
            <div className="mt-1 text-sm font-mono font-semibold text-gold tabular-nums">
              {baseBond.toLocaleString()} / run
            </div>
            <div className="mt-0.5 text-[11px] font-mono tabular-nums text-ink-muted">
              ~{boostedBondPerRun.toLocaleString()} w/ +20% CEs
            </div>
          </div>
        </div>

        {/* Suggested Compositions (divided columns, no nested boxes) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {compositions.map((comp) => (
            <div key={comp.id} className="p-4 sm:p-5 flex flex-col gap-3.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">
                    {comp.archetype}
                  </h3>
                  <span className="text-[11px] font-mono text-gold whitespace-nowrap shrink-0">
                    {comp.estimatedTurns}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                  {comp.summary}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-hairline pt-3 flex-1">
                {comp.frontline.map((slot) => (
                  <div
                    key={`${comp.id}-${slot.role}-${slot.name}`}
                    className="flex items-center gap-2.5 min-w-0"
                  >
                    <SafeIcon
                      src={slot.face}
                      alt={slot.name}
                      size={32}
                      variant="servant"
                      className="w-8 h-8"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-medium text-white truncate">
                          {slot.name}
                        </span>
                        {slot.fromRoster && (
                          <span className="text-[10px] font-mono uppercase text-ok shrink-0">
                            Roster
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-ink-muted truncate">
                        {slot.role} · {slot.className} · {slot.ce}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-[11px] text-ink-muted pt-2 border-t border-hairline">
                Best for: {comp.idealFor}
              </div>
            </div>
          ))}
        </div>

        {/* Backline Bonded Servants */}
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h3 className="text-sm font-semibold text-white">
              Backline Bond Targets
            </h3>
            <span className="text-xs font-mono tabular-nums text-ink-muted">
              Projected over ~{Math.max(1, activeOption.estimatedRuns)} run
              {activeOption.estimatedRuns === 1 ? '' : 's'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3">
            {bondedCandidates.map((srv) => (
              <div
                key={srv.id}
                className="flex items-center gap-3 pb-2.5 border-b border-hairline min-w-0"
              >
                <SafeIcon
                  src={srv.face}
                  alt={srv.name}
                  size={40}
                  variant="servant"
                  className="w-10 h-10"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {srv.name}
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    {formatClassDisplay(srv.className)} · {srv.rarity}★
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-gold mt-0.5">
                    +{srv.bondGain.toLocaleString()} Bond
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-ink-muted">
            Equip Chaldea Teatime (+15% Friend Support Bond) and Chaldea Lunchtime (+10%
            Party Bond) when your DPS can 3-turn clear with open CE slots.
          </p>
        </div>
      </div>
    </section>
  );
}
