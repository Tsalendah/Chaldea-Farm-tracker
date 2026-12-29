export type Region = 'NA' | 'JP';

export type ActiveTab = 'servants' | 'materials' | 'advisor';

export type MaterialRarity = 'bronze' | 'silver' | 'gold' | 'other';

export interface BasicServant {
  id: number;
  collectionNo: number;
  name: string;
  originalName?: string;
  className: string;
  rarity: number;
  face: string;
}

export interface MaterialItemCost {
  id: number;
  name: string;
  icon: string;
  amount: number;
  rarity?: MaterialRarity;
}

export interface UpgradeStageCost {
  qp: number;
  items: MaterialItemCost[];
}

export interface ServantMaterialData {
  ascension: UpgradeStageCost[]; // index 0..3 -> Asc 0->1, 1->2, 2->3, 3->4
  skill: UpgradeStageCost[]; // index 0..8 -> Skill 1->2 .. 9->10
  appendSkill: UpgradeStageCost[]; // index 0..8 -> Append 1->2 .. 9->10 (0->1 unlock is coins)
}

export interface UpgradeRange {
  current: number;
  target: number;
}

export interface RosterServant {
  uid: string;
  id: number;
  collectionNo: number;
  name: string;
  className: string;
  rarity: number;
  face: string;
  region: Region;
  ascension: UpgradeRange; // 0..4
  skills: [UpgradeRange, UpgradeRange, UpgradeRange]; // 1..10
  appends: [UpgradeRange, UpgradeRange, UpgradeRange]; // 0..10
  materials: ServantMaterialData;
  isFallback?: boolean;
}

export interface ServantMaterialContribution {
  uid: string;
  name: string;
  className: string;
  rarity: number;
  face: string;
  amount: number;
}

export interface AggregatedMaterial {
  id: number;
  name: string;
  normalizedName: string;
  icon: string;
  rarity: MaterialRarity;
  needed: number;
  owned: number;
  deficit: number;
  servants: ServantMaterialContribution[];
}

export interface FreeQuestDrop {
  material: string; // canonical name matching normalized dataset
  dropRate: number; // decimal drop probability per run (e.g., 0.65 = 65%)
  apd: number; // AP per drop (apCost / dropRate)
}

export interface FreeQuest {
  id: string;
  chapter: string;
  node: string;
  apCost: number;
  drops: FreeQuestDrop[];
  rarityHint?: MaterialRarity;
  regionOnly?: Region;
  enemyClasses?: string[];
  waveLayout?: string;
  bondPerRun?: number;
  traitNotes?: string;
}

export interface PartyCompositionSuggestion {
  id: string;
  archetype: string;
  summary: string;
  frontline: Array<{
    role: string;
    name: string;
    className: string;
    ce: string;
    fromRoster?: boolean;
    face?: string;
  }>;
  idealFor: string;
  estimatedTurns: string;
}

export interface ComboQuestRecommendation {
  quest: FreeQuest;
  matchingDrops: Array<{
    materialName: string;
    normalizedName: string;
    icon: string;
    rarity: MaterialRarity;
    deficit: number;
    dropRate: number;
    apd: number;
  }>;
  overlapCount: number;
  combinedRate: number; // sum of drop probabilities for deficit mats
  combinedDropsPerAp: number; // sum(dropRate / apCost)
  efficiencyScore: number; // relative efficiency score (sum(apCost/apd) => drops/run)
}

export interface SingleMaterialQuestOption {
  quest: FreeQuest;
  dropRate: number;
  apd: number;
  estimatedRuns: number;
  estimatedAp: number;
}

export interface TargetEventDate {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
}

export interface PlannerConfig {
  currentAp: number;
  dailyApRegen: number; // natural regen default 288 (1 AP / 5 min)
  bonusDailyAp: number; // optional extra daily AP (e.g., silver/gold apples budget)
  targetEvents: TargetEventDate[];
  selectedStrategy: 'balanced' | 'single'; // display helper for schedule
}

export interface ScheduleItem {
  materialId: number;
  name: string;
  icon: string;
  rarity: MaterialRarity;
  deficit: number;
  bestQuestLabel: string;
  apCost: number;
  apd: number;
  runsNeeded: number;
  apNeeded: number;
  startDay: number;
  endDay: number;
  completionDate: string; // formatted YYYY-MM-DD
}

export interface BackupData {
  version: 1;
  exportedAt: string;
  region: Region;
  roster: RosterServant[];
  inventory: Record<string, number>;
  ownedQp?: number;
  planner?: PlannerConfig;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
