'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BackupData,
  MaterialItemCost,
  PlannerConfig,
  Region,
  RosterServant,
  ToastMessage,
} from '@/types/fgo';
import { formatLocalDate } from '@/lib/atlas';

const STORAGE_KEYS = {
  roster: 'chaldea_tracker_roster_v1',
  inventory: 'chaldea_tracker_inventory_v1',
  ownedQp: 'chaldea_tracker_owned_qp_v1',
  region: 'chaldea_tracker_region_v1',
  planner: 'chaldea_tracker_planner_v1',
};

function getDefaultFutureDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return formatLocalDate(d);
}

function isValidRange(val: unknown): boolean {
  if (!val || typeof val !== 'object') return false;
  const r = val as Record<string, unknown>;
  return Number.isFinite(r.current) && Number.isFinite(r.target);
}

function isValidStageList(val: unknown): boolean {
  if (!Array.isArray(val)) return false;
  return val.every((stage) => {
    if (!stage || typeof stage !== 'object') return false;
    const s = stage as Record<string, unknown>;
    return (
      Number.isFinite(s.qp) &&
      Array.isArray(s.items) &&
      s.items.every((item) => {
        if (!item || typeof item !== 'object') return false;
        const entry = item as Record<string, unknown>;
        return (
          Number.isFinite(entry.id) &&
          typeof entry.name === 'string' &&
          typeof entry.icon === 'string' &&
          Number.isFinite(entry.amount)
        );
      })
    );
  });
}

function isValidRosterServant(val: unknown): val is RosterServant {
  if (!val || typeof val !== 'object') return false;
  const s = val as Record<string, unknown>;
  if (
    typeof s.uid !== 'string' ||
    !Number.isFinite(s.id) ||
    !Number.isFinite(s.collectionNo) ||
    typeof s.name !== 'string' ||
    typeof s.className !== 'string' ||
    !Number.isFinite(s.rarity) ||
    typeof s.face !== 'string' ||
    (s.region !== 'NA' && s.region !== 'JP') ||
    !isValidRange(s.ascension) ||
    !Array.isArray(s.skills) ||
    s.skills.length !== 3 ||
    !s.skills.every(isValidRange) ||
    !Array.isArray(s.appends) ||
    s.appends.length !== 3 ||
    !s.appends.every(isValidRange) ||
    !s.materials ||
    typeof s.materials !== 'object'
  ) {
    return false;
  }
  const m = s.materials as Record<string, unknown>;
  return (
    isValidStageList(m.ascension) &&
    isValidStageList(m.skill) &&
    isValidStageList(m.appendSkill)
  );
}

function isValidTargetEvent(val: unknown): val is PlannerConfig['targetEvents'][number] {
  if (!val || typeof val !== 'object') return false;
  const evt = val as Record<string, unknown>;
  return (
    typeof evt.id === 'string' &&
    typeof evt.name === 'string' &&
    typeof evt.date === 'string'
  );
}

const DEFAULT_PLANNER: PlannerConfig = {
  currentAp: 140,
  dailyApRegen: 288,
  bonusDailyAp: 0,
  selectedStrategy: 'balanced',
  targetEvents: [
    {
      id: 'default-lotto',
      name: 'Next Lotto Event',
      date: getDefaultFutureDate(30),
    },
  ],
};

export function useTrackerState() {
  const [hydrated, setHydrated] = useState(false);
  const [region, setRegionState] = useState<Region>('NA');
  const [roster, setRoster] = useState<RosterServant[]>([]);
  const [inventory, setInventory] = useState<Record<string, number>>({});
  const [ownedQp, setOwnedQpState] = useState<number>(0);
  const [planner, setPlanner] = useState<PlannerConfig>(DEFAULT_PLANNER);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load persisted state once on mount asynchronously to avoid SSR mismatch and cascading renders
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const savedRegion = localStorage.getItem(STORAGE_KEYS.region);
        if (savedRegion === 'NA' || savedRegion === 'JP') {
          setRegionState(savedRegion);
        }

        const savedRoster = localStorage.getItem(STORAGE_KEYS.roster);
        if (savedRoster) {
          const parsed = JSON.parse(savedRoster);
          if (Array.isArray(parsed)) setRoster(parsed);
        }

        const savedInventory = localStorage.getItem(STORAGE_KEYS.inventory);
        if (savedInventory) {
          const parsed = JSON.parse(savedInventory);
          if (parsed && typeof parsed === 'object') setInventory(parsed);
        }

        const savedOwnedQp = localStorage.getItem(STORAGE_KEYS.ownedQp);
        if (savedOwnedQp !== null) {
          const num = Number(savedOwnedQp);
          if (Number.isFinite(num) && num >= 0) {
            setOwnedQpState(Math.floor(num));
          }
        }

        const savedPlanner = localStorage.getItem(STORAGE_KEYS.planner);
        if (savedPlanner) {
          const parsed = JSON.parse(savedPlanner);
          if (parsed && typeof parsed === 'object') {
            setPlanner({
              ...DEFAULT_PLANNER,
              ...parsed,
              targetEvents: Array.isArray(parsed.targetEvents)
                ? parsed.targetEvents
                : DEFAULT_PLANNER.targetEvents,
            });
          }
        }
      } catch {
        // Ignore malformed localStorage
      } finally {
        setHydrated(true);
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.region, region);
    } catch {}
  }, [region, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.roster, JSON.stringify(roster));
    } catch {}
  }, [roster, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
    } catch {}
  }, [inventory, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.ownedQp, String(ownedQp));
    } catch {}
  }, [ownedQp, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.planner, JSON.stringify(planner));
    } catch {}
  }, [planner, hydrated]);

  const setRegion = useCallback(
    (next: Region) => {
      setRegionState(next);
      pushToast('info', `Switched server database to ${next}.`);
    },
    [pushToast]
  );

  const addServant = useCallback(
    (servant: RosterServant) => {
      setRoster((prev) => [servant, ...prev]);
      pushToast(
        'success',
        `Added ${servant.name}${servant.isFallback ? ' (offline sample data)' : ''}.`
      );
    },
    [pushToast]
  );

  const updateServant = useCallback(
    (uid: string, updater: (prev: RosterServant) => RosterServant) => {
      setRoster((prev) => prev.map((s) => (s.uid === uid ? updater(s) : s)));
    },
    []
  );

  const removeServant = useCallback(
    (uid: string, name: string) => {
      setRoster((prev) => prev.filter((s) => s.uid !== uid));
      pushToast('info', `Removed ${name} from your roster.`);
    },
    [pushToast]
  );

  const setOwnedMaterial = useCallback((materialId: number, amount: number) => {
    const safe = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
    setInventory((prev) => ({ ...prev, [String(materialId)]: safe }));
  }, []);

  const setOwnedQp = useCallback((amount: number) => {
    const safe = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
    setOwnedQpState(safe);
  }, []);

  const applyServantUpgrade = useCallback(
    (uid: string, name: string, reqQp: number, reqItems: Map<number, MaterialItemCost>) => {
      setRoster((prev) =>
        prev.map((s) =>
          s.uid === uid
            ? {
                ...s,
                ascension: { current: s.ascension.target, target: s.ascension.target },
                skills: [
                  { current: s.skills[0].target, target: s.skills[0].target },
                  { current: s.skills[1].target, target: s.skills[1].target },
                  { current: s.skills[2].target, target: s.skills[2].target },
                ],
                appends: [
                  { current: s.appends[0].target, target: s.appends[0].target },
                  { current: s.appends[1].target, target: s.appends[1].target },
                  { current: s.appends[2].target, target: s.appends[2].target },
                ],
              }
            : s
        )
      );

      if (reqItems.size > 0) {
        setInventory((prev) => {
          const next = { ...prev };
          reqItems.forEach((item) => {
            const key = String(item.id);
            const current = Math.max(0, Math.floor(next[key] ?? 0));
            next[key] = Math.max(0, current - item.amount);
          });
          return next;
        });
      }

      if (reqQp > 0) {
        setOwnedQpState((prev) => Math.max(0, prev - reqQp));
      }

      pushToast(
        'success',
        `Applied ${name} upgrades and deducted ${reqItems.size} material type(s) + QP.`
      );
    },
    [pushToast]
  );

  const incrementMaterialDrop = useCallback(
    (materialId: number, name: string, delta = 1) => {
      setInventory((prev) => {
        const current = Math.max(0, Math.floor(prev[String(materialId)] ?? 0));
        return { ...prev, [String(materialId)]: current + delta };
      });
      pushToast('success', `+${delta} ${name} added to inventory.`);
    },
    [pushToast]
  );

  const exportBackup = useCallback(() => {
    const payload: BackupData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      region,
      roster,
      inventory,
      ownedQp,
      planner,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chaldea-tracker-backup.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast('success', 'Exported chaldea-tracker-backup.json.');
  }, [region, roster, inventory, ownedQp, planner, pushToast]);

  const importBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const data = JSON.parse(text) as Partial<BackupData>;
        if (!data || typeof data !== 'object') {
          throw new Error('Invalid JSON object.');
        }
        if (!Array.isArray(data.roster)) {
          throw new Error('Missing valid "roster" array.');
        }
        const invalidIndex = data.roster.findIndex((s) => !isValidRosterServant(s));
        if (invalidIndex !== -1) {
          throw new Error(`Invalid Servant entry at roster[${invalidIndex}].`);
        }
        if (!data.inventory || typeof data.inventory !== 'object') {
          throw new Error('Missing valid "inventory" map.');
        }

        const safeRegion: Region =
          data.region === 'JP' || data.region === 'NA' ? data.region : region;
        const safeInventory: Record<string, number> = {};
        for (const [k, v] of Object.entries(data.inventory)) {
          const num = Number(v);
          if (Number.isFinite(num) && num >= 0) {
            safeInventory[k] = Math.floor(num);
          }
        }

        setRegionState(safeRegion);
        setRoster(data.roster);
        setInventory(safeInventory);
        if (typeof data.ownedQp === 'number' && Number.isFinite(data.ownedQp) && data.ownedQp >= 0) {
          setOwnedQpState(Math.floor(data.ownedQp));
        }

        if (data.planner && typeof data.planner === 'object') {
          setPlanner({
            ...DEFAULT_PLANNER,
            ...data.planner,
            targetEvents: Array.isArray(data.planner.targetEvents)
              ? data.planner.targetEvents.filter(isValidTargetEvent)
              : DEFAULT_PLANNER.targetEvents,
          });
        }

        pushToast(
          'success',
          `Imported ${data.roster.length} Servant(s) and inventory data.`
        );
      } catch (err) {
        pushToast(
          'error',
          err instanceof Error
            ? `Import failed: ${err.message}`
            : 'Import failed: invalid backup file.'
        );
      }
    },
    [region, pushToast]
  );

  return {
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
  };
}
