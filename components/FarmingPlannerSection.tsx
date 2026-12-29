'use client';

import { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AggregatedMaterial, PlannerConfig } from '@/types/fgo';
import { computeFarmingSchedule, formatLocalDate } from '@/lib/atlas';
import { SafeIcon } from './SafeIcon';

interface FarmingPlannerSectionProps {
  deficitMaterials: AggregatedMaterial[];
  planner: PlannerConfig;
  onUpdatePlanner: (updater: (prev: PlannerConfig) => PlannerConfig) => void;
}

function getDaysUntil(dateStr: string): number {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const target = new Date(y, m - 1, d);
  return Math.ceil((target.getTime() - startToday.getTime()) / (1000 * 60 * 60 * 24));
}

function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function FarmingPlannerSection({
  deficitMaterials,
  planner,
  onUpdatePlanner,
}: FarmingPlannerSectionProps) {
  const [newEventName, setNewEventName] = useState('');
  const [newEventDate, setNewEventDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return formatLocalDate(d);
  });
  const [showAllSchedule, setShowAllSchedule] = useState(false);

  const plan = useMemo(
    () => computeFarmingSchedule(deficitMaterials, planner),
    [deficitMaterials, planner]
  );

  const visibleSchedule = showAllSchedule ? plan.schedule : plan.schedule.slice(0, 6);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newEventName.trim();
    if (!label || !newEventDate) return;
    onUpdatePlanner((prev) => ({
      ...prev,
      targetEvents: [
        ...prev.targetEvents,
        {
          id: `evt-${Date.now()}`,
          name: label,
          date: newEventDate,
        },
      ],
    }));
    setNewEventName('');
  };

  const handleRemoveEvent = (id: string) => {
    onUpdatePlanner((prev) => ({
      ...prev,
      targetEvents: prev.targetEvents.filter((evt) => evt.id !== id),
    }));
  };

  const handleUpdateEventDate = (id: string, date: string) => {
    onUpdatePlanner((prev) => ({
      ...prev,
      targetEvents: prev.targetEvents.map((evt) =>
        evt.id === id ? { ...evt, date } : evt
      ),
    }));
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-hairline">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-ink-muted mb-1">
            <span className="text-gold">01</span>
            <span>AP SCHEDULE</span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-white">
            AP & Completion Schedule Planner
          </h2>
        </div>
        <p className="text-xs text-ink-secondary">
          Natural regen default: 288 AP/day (1 AP per 5 min).
        </p>
      </div>

      {/* Single Outer Hairline Panel (internal dividers, zero nested card boxes) */}
      <div className="rounded-[10px] border border-hairline bg-surface divide-y divide-hairline overflow-hidden">
        {/* Inputs + Telemetry Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          <div className="lg:col-span-5 p-4 sm:p-5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs text-ink-secondary">Current AP</span>
                <input
                  type="number"
                  min={0}
                  value={planner.currentAp}
                  onChange={(e) =>
                    onUpdatePlanner((prev) => ({
                      ...prev,
                      currentAp: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-hairline bg-black px-3 font-mono text-sm tabular-nums text-white hover:border-hairline-strong focus:border-white focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs text-ink-secondary">Daily Regen AP</span>
                <input
                  type="number"
                  min={1}
                  value={planner.dailyApRegen}
                  onChange={(e) =>
                    onUpdatePlanner((prev) => ({
                      ...prev,
                      dailyApRegen: Math.max(1, Math.floor(Number(e.target.value) || 288)),
                    }))
                  }
                  className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-hairline bg-black px-3 font-mono text-sm tabular-nums text-white hover:border-hairline-strong focus:border-white focus:outline-none"
                />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs text-ink-secondary">
                Bonus Daily AP (Apples / Login)
              </span>
              <input
                type="number"
                min={0}
                step={10}
                value={planner.bonusDailyAp}
                onChange={(e) =>
                  onUpdatePlanner((prev) => ({
                    ...prev,
                    bonusDailyAp: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                  }))
                }
                className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-hairline bg-black px-3 font-mono text-sm tabular-nums text-white hover:border-hairline-strong focus:border-white focus:outline-none"
              />
            </label>
            <p className="text-[11px] font-mono text-ink-muted">
              Effective daily budget:{' '}
              <span className="text-white tabular-nums">
                {plan.effectiveDailyAp} AP/day
              </span>
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2">
            <div className="p-4 sm:p-5 border-b border-r border-hairline flex flex-col justify-between">
              <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
                Total AP Needed
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold tabular-nums text-white">
                {plan.totalApNeeded.toLocaleString()}
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-ink-muted">
                Net after current: {plan.netApNeeded.toLocaleString()} AP
              </div>
            </div>

            <div className="p-4 sm:p-5 border-b border-hairline flex flex-col justify-between">
              <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
                Est. Duration
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold tabular-nums text-gold">
                {plan.daysToComplete.toFixed(1)}d
              </div>
              <div className="mt-1 text-xs font-mono text-ink-muted">
                at {plan.effectiveDailyAp} AP/day
              </div>
            </div>

            <div className="p-4 sm:p-5 border-r border-hairline flex flex-col justify-between">
              <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
                Est. Finish
              </div>
              <div className="mt-2 text-lg sm:text-xl font-mono font-semibold tabular-nums text-white">
                {plan.netApNeeded === 0
                  ? 'Ready Now'
                  : formatReadableDate(plan.completionDate)}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                {plan.schedule.length} mapped target
                {plan.schedule.length === 1 ? '' : 's'}
              </div>
            </div>

            <div className="p-4 sm:p-5 flex flex-col justify-between">
              <div className="text-[11px] font-mono uppercase tracking-[0.04em] text-ink-muted">
                Golden Apple Equiv.
              </div>
              <div className="mt-2 text-2xl font-mono font-semibold tabular-nums text-white">
                {plan.goldenApplesEquivalent}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                At 140 AP per apple
              </div>
            </div>
          </div>
        </div>

        {/* Target Event Deadlines */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">
              Target Event Deadlines
            </h3>
            <form onSubmit={handleAddEvent} className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-2 w-full md:w-auto">
              <label className="block space-y-1 w-full sm:w-auto">
                <span className="sr-only">Event name</span>
                <input
                  type="text"
                  value={newEventName}
                  onChange={(e) => setNewEventName(e.target.value)}
                  placeholder="Event name (e.g. Nerofest)"
                  className="w-full sm:w-48 min-h-[44px] sm:min-h-[36px] rounded-md border border-hairline bg-black px-3 text-xs text-white placeholder:text-ink-muted hover:border-hairline-strong focus:border-white focus:outline-none"
                />
              </label>
              <div className="flex items-center gap-2">
                <label className="block space-y-1 flex-1 sm:flex-none">
                  <span className="sr-only">Event target date</span>
                  <input
                    type="date"
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[36px] rounded-md border border-hairline bg-black px-2.5 font-mono text-xs text-white hover:border-hairline-strong focus:border-white focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] rounded-full bg-white px-4 text-xs font-semibold text-black hover:bg-[#e6e6e6] transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add Event
                </button>
              </div>
            </form>
          </div>

          {planner.targetEvents.length === 0 ? (
            <p className="text-xs text-ink-muted">
              No target event dates added. Add one above to check if natural AP regen finishes on time.
            </p>
          ) : (
            <div className="divide-y divide-hairline border-t border-hairline">
              {planner.targetEvents.map((evt) => {
                const daysUntil = getDaysUntil(evt.date);
                const availableAp =
                  Math.max(0, planner.currentAp) +
                  Math.max(0, daysUntil) * plan.effectiveDailyAp;
                const diffAp = availableAp - plan.totalApNeeded;
                const onTrack = diffAp >= 0;
                const applesShort = onTrack ? 0 : Math.ceil(Math.abs(diffAp) / 140);

                return (
                  <div
                    key={evt.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">
                        {evt.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-ink-muted">
                        <input
                          type="date"
                          value={evt.date}
                          onChange={(e) => handleUpdateEventDate(evt.id, e.target.value)}
                          aria-label={`${evt.name} target date`}
                          className="bg-transparent font-mono text-xs text-ink-secondary border-b border-transparent hover:border-hairline-strong focus:border-white focus:outline-none min-h-[28px]"
                        />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {daysUntil < 0
                            ? `${Math.abs(daysUntil)}d ago`
                            : `${daysUntil}d left`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      {onTrack ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ok font-mono tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          +{diffAp.toLocaleString()} AP buffer
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warn font-mono tabular-nums">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          -{Math.abs(diffAp).toLocaleString()} AP (~{applesShort} G. Apple
                          {applesShort === 1 ? '' : 's'})
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveEvent(evt.id)}
                        className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-[32px] sm:min-h-[32px] rounded-md text-ink-muted hover:text-danger hover:bg-danger/10 transition-colors shrink-0"
                        aria-label={`Remove ${evt.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sequential Completion Timeline */}
        {plan.schedule.length > 0 && (
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">
                Completion Timeline
              </h3>
              {plan.schedule.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllSchedule((v) => !v)}
                  className="min-h-[40px] sm:min-h-[30px] px-2 text-xs font-mono text-ink-secondary hover:text-white transition-colors"
                >
                  {showAllSchedule
                    ? 'Show fewer'
                    : `Show all (${plan.schedule.length})`}
                </button>
              )}
            </div>

            <div className="divide-y divide-hairline border-t border-hairline">
              {visibleSchedule.map((item) => {
                const barWidth =
                  plan.totalApNeeded > 0
                    ? Math.max(3, Math.min(100, (item.apNeeded / plan.totalApNeeded) * 100))
                    : 0;
                return (
                  <div
                    key={item.materialId}
                    className="py-3 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4"
                  >
                    <div className="flex items-center gap-2.5 sm:w-56 shrink-0 min-w-0">
                      <SafeIcon
                        src={item.icon}
                        alt={item.name}
                        size={32}
                        rarity={item.rarity}
                        className="w-8 h-8"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-ink-muted truncate">
                          {item.bestQuestLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-ink-secondary">
                        <span>
                          {item.deficit} req · {item.runsNeeded} runs ({item.apNeeded.toLocaleString()} AP)
                        </span>
                        <span className="text-white whitespace-nowrap ml-2">
                          Day {item.startDay} to {item.endDay}
                        </span>
                      </div>
                      <div className="h-[2px] w-full bg-hairline-strong overflow-hidden">
                        <div
                          className="h-full bg-gold"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>

                    <div className="sm:w-28 sm:text-right font-mono text-xs tabular-nums text-ink-secondary shrink-0">
                      {formatReadableDate(item.completionDate)}
                    </div>
                  </div>
                );
              })}
            </div>

            {plan.unmappedMaterials.length > 0 && (
              <p className="text-[11px] text-ink-muted pt-1">
                {plan.unmappedMaterials.length} item(s) (such as Gems, Pieces, Monuments, or
                Lores) are excluded from Free Quest AP totals because they are typically farmed in
                Training Grounds or Events.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
