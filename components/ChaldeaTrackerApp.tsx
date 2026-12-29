'use client';

import { useMemo, useState } from 'react';
import { Users, Package, Compass } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ActiveTab } from '@/types/fgo';
import { useTrackerState } from '@/hooks/useTrackerState';
import { computeAggregatedMaterials } from '@/lib/atlas';
import { Header } from './Header';
import { ServantRosterTab } from './ServantRosterTab';
import { MaterialsInventoryTab } from './MaterialsInventoryTab';
import { FarmingAdvisorTab } from './FarmingAdvisorTab';
import { ToastContainer } from './ToastContainer';

export function ChaldeaTrackerApp() {
  const {
    hydrated,
    region,
    setRegion,
    roster,
    addServant,
    updateServant,
    removeServant,
    inventory,
    setOwnedMaterial,
    ownedQp,
    setOwnedQp,
    applyServantUpgrade,
    incrementMaterialDrop,
    planner,
    setPlanner,
    exportBackup,
    importBackup,
    toasts,
    pushToast,
    dismissToast,
  } = useTrackerState();

  const [activeTab, setActiveTab] = useState<ActiveTab>('servants');

  const aggregated = useMemo(
    () => computeAggregatedMaterials(roster, inventory),
    [roster, inventory]
  );

  const deficitCount = useMemo(
    () => aggregated.materials.filter((m) => m.deficit > 0).length,
    [aggregated.materials]
  );

  const qpDeficit = useMemo(
    () => Math.max(0, aggregated.totalQp - ownedQp),
    [aggregated.totalQp, ownedQp]
  );

  const tabs: Array<{
    id: ActiveTab;
    index: string;
    label: string;
    shortLabel: string;
    icon: typeof Users;
    count: number;
  }> = [
    {
      id: 'servants',
      index: '01',
      label: 'My Servants',
      shortLabel: 'Servants',
      icon: Users,
      count: roster.length,
    },
    {
      id: 'materials',
      index: '02',
      label: 'Materials & Inventory',
      shortLabel: 'Materials',
      icon: Package,
      count: aggregated.materials.length,
    },
    {
      id: 'advisor',
      index: '03',
      label: 'Farming Advisor',
      shortLabel: 'Advisor',
      icon: Compass,
      count: deficitCount,
    },
  ];

  const activeIndex = tabs.findIndex((t) => t.id === activeTab) + 1;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] flex flex-col bg-black text-white">
        <Header
          region={region}
          onRegionChange={setRegion}
          totalQpNeeded={aggregated.totalQp}
          ownedQp={ownedQp}
          qpDeficit={qpDeficit}
          onExport={exportBackup}
          onImport={importBackup}
        />

        {/* Desktop Indexed Underline Navigation */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden sm:block border-b border-hairline bg-black"
        >
          <div className="mx-auto max-w-7xl px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6" role="tablist">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-2 py-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-white'
                        : 'text-ink-muted hover:text-ink-secondary'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-gold' : 'text-ink-muted'
                      }`}
                    >
                      {tab.index}
                    </span>
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-ink-secondary' : 'text-ink-muted'
                      }`}
                    >
                      ({tab.count})
                    </span>
                    {active && (
                      <motion.span
                        layoutId="desktop-tab-rule"
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-white"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Reference counter motif: 01 / 03 + hairline progress line */}
            <div className="hidden md:flex items-center gap-3 text-[11px] font-mono tabular-nums text-ink-muted">
              <span className="text-white">0{activeIndex}</span>
              <span className="w-16 h-[1px] bg-hairline relative overflow-hidden">
                <span
                  className="absolute inset-y-0 left-0 bg-gold transition-all duration-200"
                  style={{ width: `${(activeIndex / tabs.length) * 100}%` }}
                />
              </span>
              <span>0{tabs.length}</span>
            </div>
          </div>
        </nav>

        {/* Main Content (extra bottom clearance on mobile for fixed tab bar) */}
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 pt-6 pb-24 sm:py-8">
          {!hydrated ? (
            <div className="space-y-6" aria-busy="true" aria-label="Loading saved roster">
              <div className="h-24 rounded-[10px] border border-hairline skeleton-shimmer" />
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <div className="h-64 rounded-[10px] border border-hairline skeleton-shimmer" />
                <div className="h-64 rounded-[10px] border border-hairline skeleton-shimmer" />
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
              >
                {activeTab === 'servants' && (
                  <ServantRosterTab
                    region={region}
                    roster={roster}
                    inventory={inventory}
                    qpDeficit={qpDeficit}
                    trackedMaterialCount={aggregated.materials.length}
                    deficitCount={deficitCount}
                    onAddServant={addServant}
                    onUpdateServant={updateServant}
                    onApplyUpgrade={applyServantUpgrade}
                    onRemoveServant={removeServant}
                    onError={(msg) => pushToast('error', msg)}
                  />
                )}

                {activeTab === 'materials' && (
                  <MaterialsInventoryTab
                    materials={aggregated.materials}
                    totalQp={aggregated.totalQp}
                    ownedQp={ownedQp}
                    qpDeficit={qpDeficit}
                    onSetOwned={setOwnedMaterial}
                    onSetOwnedQp={setOwnedQp}
                    onGoToServants={() => setActiveTab('servants')}
                  />
                )}

                {activeTab === 'advisor' && (
                  <FarmingAdvisorTab
                    materials={aggregated.materials}
                    roster={roster}
                    inventory={inventory}
                    planner={planner}
                    onUpdatePlanner={setPlanner}
                    onIncrementDrop={incrementMaterialDrop}
                    onGoToServants={() => setActiveTab('servants')}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>

        {/* Quiet Hairline Footer */}
        <footer className="hidden sm:block border-t border-hairline bg-black py-4 px-6">
          <div className="mx-auto max-w-7xl flex items-center justify-between gap-4 text-xs text-ink-muted">
            <span>Chaldea Farm Tracker. Saved locally in your browser.</span>
            <span>Servant data via Atlas Academy API. Drop rates are community averages.</span>
          </div>
        </footer>

        {/* Mobile Fixed Bottom Navigation */}
        <nav
          aria-label="Mobile workspace navigation"
          className="sm:hidden fixed bottom-0 left-0 right-0 z-[35] border-t border-hairline bg-surface pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-3" role="tablist">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex flex-col items-center justify-center gap-1 min-h-[56px] px-2 transition-colors ${
                    active ? 'text-white' : 'text-ink-muted active:text-ink-secondary'
                  }`}
                >
                  {active && (
                    <span className="absolute top-0 left-4 right-4 h-[2px] bg-white" />
                  )}
                  <div className="relative flex items-center justify-center">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {tab.count > 0 && (
                      <span className="ml-1 font-mono text-[10px] tabular-nums text-gold">
                        {tab.count}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium leading-none">
                    {tab.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}
