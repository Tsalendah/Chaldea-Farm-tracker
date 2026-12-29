'use client';

import { useMemo, useState } from 'react';
import {
  Compass,
  Plus,
  Swords,
  CheckCircle2,
  Users,
} from 'lucide-react';
import {
  AggregatedMaterial,
  PlannerConfig,
  RosterServant,
} from '@/types/fgo';
import {
  computeAggregatedMaterials,
  computeComboNodes,
  formatQP,
  getBestQuestsForMaterial,
} from '@/lib/atlas';
import { SafeIcon } from './SafeIcon';
import { FarmingPlannerSection } from './FarmingPlannerSection';
import { PartyNodePlannerSection } from './PartyNodePlannerSection';

interface FarmingAdvisorTabProps {
  materials: AggregatedMaterial[];
  roster: RosterServant[];
  inventory: Record<string, number>;
  planner: PlannerConfig;
  onUpdatePlanner: (updater: (prev: PlannerConfig) => PlannerConfig) => void;
  onIncrementDrop: (materialId: number, name: string, delta?: number) => void;
  onGoToServants: () => void;
}

export function FarmingAdvisorTab({
  materials,
  roster,
  inventory,
  planner,
  onUpdatePlanner,
  onIncrementDrop,
  onGoToServants,
}: FarmingAdvisorTabProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusedServantUid, setFocusedServantUid] = useState<string>('all');

  const activeFocusServant = useMemo(() => {
    if (focusedServantUid === 'all') return null;
    return roster.find((s) => s.uid === focusedServantUid) ?? null;
  }, [focusedServantUid, roster]);

  const activeFocusUid = activeFocusServant ? activeFocusServant.uid : 'all';

  // Quick deficit counts per Servant for selector chips
  const servantSummaries = useMemo(() => {
    return roster.map((s) => {
      const agg = computeAggregatedMaterials([s], inventory);
      const deficits = agg.materials.filter((m) => m.deficit > 0).length;
      return { servant: s, totalQp: agg.totalQp, deficits };
    });
  }, [roster, inventory]);

  const scopedAggregated = useMemo(() => {
    if (!activeFocusServant) {
      return { materials, totalQp: 0 };
    }
    return computeAggregatedMaterials([activeFocusServant], inventory);
  }, [activeFocusServant, materials, inventory]);

  const scopedMaterials = scopedAggregated.materials;

  const deficitMaterials = useMemo(
    () => scopedMaterials.filter((m) => m.deficit > 0),
    [scopedMaterials]
  );

  const comboNodes = useMemo(
    () => computeComboNodes(deficitMaterials, 6),
    [deficitMaterials]
  );

  const singleMaterialRecommendations = useMemo(() => {
    return deficitMaterials.map((mat) => ({
      material: mat,
      quests: getBestQuestsForMaterial(mat.normalizedName, mat.deficit, 3),
    }));
  }, [deficitMaterials]);

  const selectableNodes = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      quest: (typeof comboNodes)[number]['quest'];
      label: string;
      tag: string;
      estimatedRuns: number;
    }> = [];

    for (const c of comboNodes) {
      if (seen.has(c.quest.id)) continue;
      seen.add(c.quest.id);
      const maxRuns = Math.max(
        ...c.matchingDrops.map((d) =>
          Math.ceil((d.deficit * d.apd) / c.quest.apCost)
        ),
        1
      );
      list.push({
        quest: c.quest,
        label: `${c.quest.chapter} · ${c.quest.node}`,
        tag: `${c.overlapCount} mats`,
        estimatedRuns: maxRuns,
      });
    }

    for (const entry of singleMaterialRecommendations) {
      const top = entry.quests[0];
      if (!top || seen.has(top.quest.id)) continue;
      seen.add(top.quest.id);
      list.push({
        quest: top.quest,
        label: `${top.quest.chapter} · ${top.quest.node}`,
        tag: entry.material.name,
        estimatedRuns: top.estimatedRuns,
      });
      if (list.length >= 16) break;
    }

    return list;
  }, [comboNodes, singleMaterialRecommendations]);

  const totalDeficitAll = useMemo(
    () => materials.filter((m) => m.deficit > 0).length,
    [materials]
  );

  const handleSelectFocus = (uid: string) => {
    setFocusedServantUid(uid);
    setSelectedNodeId(null);
  };

  const handlePlanNode = (questId: string) => {
    setSelectedNodeId(questId);
    const el = document.getElementById('party-node-planner');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (roster.length === 0) {
    return (
      <div className="rounded-[10px] border border-dashed border-hairline-strong bg-surface px-6 py-14 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md border border-hairline bg-well text-ink-secondary mb-4">
          <Compass className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-white mb-1.5">
          No farming targets yet
        </h2>
        <p className="text-sm text-ink-secondary max-w-md mx-auto mb-6 leading-relaxed">
          Add Servants to your roster first so the Farming Advisor can calculate
          multi-material overlap nodes, lowest APD quests, AP schedules, and party setups.
        </p>
        <button
          type="button"
          onClick={onGoToServants}
          className="min-h-[44px] sm:min-h-[38px] rounded-full bg-white px-5 text-xs font-semibold text-black hover:bg-[#e6e6e6] transition-colors"
        >
          Add Servants
        </button>
      </div>
    );
  }

  const featuredCombo = comboNodes[0] ?? null;
  const secondaryCombos = comboNodes.slice(1);

  return (
    <div className="space-y-10">
      {/* Servant Focus Selector */}
      <section className="space-y-3 pb-5 border-b border-hairline">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-ink-muted mb-1">
              Target Focus
            </div>
            <p className="text-sm text-ink-secondary">
              {activeFocusServant ? (
                <>
                  Showing quests and AP strictly for{' '}
                  <span className="text-white font-semibold">
                    {activeFocusServant.name}
                  </span>{' '}
                  using your current owned inventory
                  {scopedAggregated.totalQp > 0 ? (
                    <>
                      {' '}
                      (<span className="font-mono text-gold tabular-nums">
                        {formatQP(scopedAggregated.totalQp)} QP
                      </span>{' '}
                      needed).
                    </>
                  ) : (
                    '.'
                  )}
                </>
              ) : (
                'Showing combined quests and AP for all Servants in your roster.'
              )}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-ink-muted shrink-0">
            {deficitMaterials.length} missing mat
            {deficitMaterials.length === 1 ? '' : 's'}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter farming advisor by Servant"
        >
          <button
            type="button"
            onClick={() => handleSelectFocus('all')}
            aria-pressed={activeFocusUid === 'all'}
            className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[36px] rounded-full px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
              activeFocusUid === 'all'
                ? 'bg-white text-black border-white font-semibold'
                : 'bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>All Servants</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                activeFocusUid === 'all' ? 'text-black/70' : 'text-ink-muted'
              }`}
            >
              {totalDeficitAll}
            </span>
          </button>

          {servantSummaries.map(({ servant, deficits }) => {
            const active = activeFocusUid === servant.uid;
            return (
              <button
                key={servant.uid}
                type="button"
                onClick={() => handleSelectFocus(servant.uid)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[36px] rounded-full pl-1.5 pr-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  active
                    ? 'bg-white text-black border-white font-semibold'
                    : 'bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-white'
                }`}
              >
                <SafeIcon
                  src={servant.face}
                  alt=""
                  size={24}
                  variant="servant"
                  className="w-6 h-6 rounded-full"
                />
                <span>{servant.name}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active
                      ? 'text-black/70'
                      : deficits === 0
                        ? 'text-ok'
                        : 'text-gold'
                  }`}
                >
                  {deficits === 0 ? 'OK' : deficits}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {scopedMaterials.length === 0 ? (
        <div className="rounded-[10px] border border-ok/40 bg-surface px-6 py-12 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md border border-ok/40 bg-ok/10 text-ok mb-4">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-white mb-1.5">
            {activeFocusServant
              ? `${activeFocusServant.name} has no pending upgrades`
              : 'No pending material requirements'}
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto leading-relaxed">
            {activeFocusServant
              ? 'Current levels already match targets. Raise a target in My Servants or pick another Servant above.'
              : 'Raise a target level in My Servants to plan farming runs.'}
          </p>
        </div>
      ) : deficitMaterials.length === 0 ? (
        <div className="rounded-[10px] border border-ok/40 bg-surface px-6 py-12 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md border border-ok/40 bg-ok/10 text-ok mb-4">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-white mb-1.5">
            {activeFocusServant
              ? `All materials stocked for ${activeFocusServant.name}`
              : 'All material targets are complete'}
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto leading-relaxed">
            {activeFocusServant
              ? 'Your current inventory covers every material this Servant needs. Select All Servants to check shared deficits across the whole roster.'
              : 'You have enough owned inventory for every material required by your current Servant targets.'}
          </p>
        </div>
      ) : (
        <>
          {/* 01: Farming Planner */}
          <FarmingPlannerSection
            deficitMaterials={deficitMaterials}
            planner={planner}
            onUpdatePlanner={onUpdatePlanner}
          />

          {/* 02: Multi-Material Overlap Nodes */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-hairline">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted mb-1">
                  <span className="text-gold">02</span>
                  <span>OVERLAP EFFICIENCY</span>
                </div>
                <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
                  Best Multi-Material Nodes
                </h2>
              </div>
              <span className="text-xs font-mono text-ink-muted">
                {comboNodes.length} overlapping quest{comboNodes.length === 1 ? '' : 's'}
              </span>
            </div>

            {!featuredCombo ? (
              <div className="rounded-[10px] border border-hairline bg-surface px-5 py-6 text-sm text-ink-secondary">
                No single Free Quest drops 2 or more of these missing materials. Use the
                single-material APD table below to farm each target efficiently.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Featured #1 Node */}
                <div className="rounded-[10px] border border-hairline-strong bg-surface p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  <div className="lg:col-span-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-mono text-gold">
                      <span>#1 TOP PICK</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-ink-secondary">{featuredCombo.quest.chapter}</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-white">
                      {featuredCombo.quest.node}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-ink-secondary">
                      <span>{featuredCombo.quest.apCost} AP/run</span>
                      <span>Waves: {featuredCombo.quest.waveLayout ?? '3/3/2'}</span>
                      <span className="text-white">
                        {featuredCombo.efficiencyScore} eff
                      </span>
                      <span>
                        {Math.round(featuredCombo.combinedRate * 100)}% combined
                      </span>
                    </div>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => handlePlanNode(featuredCombo.quest.id)}
                        className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] rounded-full bg-white px-4 text-xs font-semibold text-black hover:bg-[#e6e6e6] transition-colors"
                      >
                        <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                        Plan Party for Node
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 divide-y divide-hairline border-t lg:border-t-0 lg:border-l lg:pl-6 border-hairline">
                    {featuredCombo.matchingDrops.map((d) => (
                      <div
                        key={d.normalizedName}
                        className="py-2.5 first:pt-2.5 lg:first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SafeIcon
                            src={d.icon}
                            alt={d.materialName}
                            size={32}
                            rarity={d.rarity}
                            className="w-8 h-8"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">
                              {d.materialName}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-ink-muted">
                              Need {d.deficit}
                            </div>
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <div className="text-xs text-white">
                            {Math.round(d.dropRate * 100)}%
                          </div>
                          <div className="text-[11px] text-ink-muted">
                            {d.apd.toFixed(1)} APD
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Secondary Overlap Nodes */}
                {secondaryCombos.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {secondaryCombos.map((combo, idx) => (
                      <div
                        key={combo.quest.id}
                        className="rounded-[10px] border border-hairline bg-surface p-4 sm:p-5 flex flex-col gap-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[11px] font-mono text-ink-muted">
                              #{idx + 2} · {combo.quest.chapter}
                            </div>
                            <h3 className="text-base font-semibold text-white truncate mt-0.5">
                              {combo.quest.node}
                            </h3>
                          </div>
                          <div className="text-right shrink-0 font-mono tabular-nums">
                            <div className="text-xs font-semibold text-gold">
                              {combo.efficiencyScore} eff
                            </div>
                            <div className="text-[11px] text-ink-muted">
                              {combo.quest.apCost} AP/run
                            </div>
                          </div>
                        </div>

                        <div className="divide-y divide-hairline border-t border-hairline flex-1">
                          {combo.matchingDrops.map((d) => (
                            <div
                              key={d.normalizedName}
                              className="py-2 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <SafeIcon
                                  src={d.icon}
                                  alt={d.materialName}
                                  size={28}
                                  rarity={d.rarity}
                                  className="w-7 h-7"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-white truncate">
                                    {d.materialName}
                                  </div>
                                  <div className="text-[11px] font-mono tabular-nums text-ink-muted">
                                    Need {d.deficit}
                                  </div>
                                </div>
                              </div>
                              <span className="text-[11px] font-mono tabular-nums text-ink-secondary shrink-0">
                                {Math.round(d.dropRate * 100)}% ({d.apd.toFixed(1)} APD)
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-ink-muted truncate">
                            Waves: {combo.quest.waveLayout ?? '3/3/2'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handlePlanNode(combo.quest.id)}
                            className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[32px] rounded-md border border-hairline bg-black px-3 text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-white transition-colors whitespace-nowrap shrink-0"
                          >
                            <Swords className="w-3 h-3" aria-hidden="true" />
                            Plan Party
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 03: Single-Material Lowest APD */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-hairline">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted mb-1">
                  <span className="text-gold">03</span>
                  <span>LOWEST APD</span>
                </div>
                <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
                  Best Single-Material Nodes
                </h2>
              </div>
              <span className="text-xs font-mono text-ink-muted">
                {singleMaterialRecommendations.length} missing material
                {singleMaterialRecommendations.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="space-y-3.5">
              {singleMaterialRecommendations.map(({ material, quests }) => (
                <div
                  key={material.id}
                  className="rounded-[10px] border border-hairline bg-surface overflow-hidden"
                >
                  <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-well">
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeIcon
                        src={material.icon}
                        alt={material.name}
                        size={36}
                        rarity={material.rarity}
                        className="w-9 h-9"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-white truncate">
                          {material.name}
                        </h3>
                        <div className="text-xs font-mono tabular-nums text-ink-muted">
                          {material.owned} / {material.needed} owned ·{' '}
                          <span className="text-danger font-semibold">
                            Deficit {material.deficit}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onIncrementDrop(material.id, material.name, 1)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] rounded-full border border-ok/45 bg-black px-3.5 text-xs font-semibold text-ok hover:bg-ok/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      +1 Drop
                    </button>
                  </div>

                  {quests.length === 0 ? (
                    <div className="px-4 py-3.5 text-xs text-ink-secondary">
                      No Free Quest drop rate mapped for this item. Farm via Class Training
                      Grounds, Events, or Story Rewards.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted border-b border-hairline">
                            <th className="py-2.5 px-4 font-medium">Free Quest</th>
                            <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                              Rate
                            </th>
                            <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                              AP
                            </th>
                            <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                              APD
                            </th>
                            <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                              Runs
                            </th>
                            <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                              Total AP
                            </th>
                            <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">
                              Party
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                          {quests.map((opt, qIdx) => (
                            <tr
                              key={opt.quest.id}
                              className="hover:bg-hover transition-colors"
                            >
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <span className="font-mono text-ink-muted mr-2">
                                  {String(qIdx + 1).padStart(2, '0')}
                                </span>
                                <span className="text-white font-medium">
                                  {opt.quest.node}
                                </span>
                                <span className="text-ink-muted ml-1.5">
                                  ({opt.quest.chapter})
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink-secondary">
                                {(opt.dropRate * 100).toFixed(1)}%
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink-secondary">
                                {opt.quest.apCost}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-white">
                                {opt.apd.toFixed(1)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink-secondary">
                                {opt.estimatedRuns}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-gold">
                                {opt.estimatedAp.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handlePlanNode(opt.quest.id)}
                                  className="min-h-[36px] sm:min-h-[28px] px-2 text-ink-secondary hover:text-white underline underline-offset-4 decoration-hairline-strong hover:decoration-white font-medium transition-colors"
                                >
                                  Plan
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 04: Party & Node Planner */}
          <PartyNodePlannerSection
            selectableNodes={selectableNodes}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            roster={roster}
          />
        </>
      )}
    </div>
  );
}
