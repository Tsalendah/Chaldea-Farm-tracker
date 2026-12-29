import {
  AggregatedMaterial,
  BasicServant,
  ComboQuestRecommendation,
  FreeQuest,
  MaterialItemCost,
  MaterialRarity,
  PartyCompositionSuggestion,
  PlannerConfig,
  Region,
  RosterServant,
  ScheduleItem,
  ServantMaterialData,
  SingleMaterialQuestOption,
  UpgradeStageCost,
} from '@/types/fgo';
import {
  FALLBACK_SERVANTS,
  FREE_QUESTS,
  getFallbackMaterials,
  inferMaterialRarity,
  normalizeMaterialName,
} from '@/data/freeQuests';

const servantIndexCache: Partial<Record<Region, BasicServant[]>> = {};

function normalizeClassLabel(cls: string): string {
  if (!cls) return 'Unknown';
  const cleaned = cls.replace(/([a-z])([A-Z])/g, '$1 $2');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function formatClassDisplay(cls: string): string {
  const lower = (cls || '').toLowerCase();
  const map: Record<string, string> = {
    saber: 'Saber',
    archer: 'Archer',
    lancer: 'Lancer',
    rider: 'Rider',
    caster: 'Caster',
    assassin: 'Assassin',
    berserker: 'Berserker',
    ruler: 'Ruler',
    avenger: 'Avenger',
    mooncancer: 'Moon Cancer',
    alterego: 'Alter Ego',
    foreigner: 'Foreigner',
    pretender: 'Pretender',
    beast: 'Beast',
    shielder: 'Shielder',
  };
  return map[lower] ?? normalizeClassLabel(cls);
}

export function formatQP(qp: number): string {
  if (qp >= 1_000_000_000) return `${(qp / 1_000_000_000).toFixed(2)}B`;
  if (qp >= 1_000_000) return `${(qp / 1_000_000).toFixed(1)}M`;
  if (qp >= 1_000) return `${(qp / 1_000).toFixed(0)}K`;
  return qp.toLocaleString();
}

export async function fetchBasicServants(region: Region): Promise<{
  servants: BasicServant[];
  usedFallback: boolean;
}> {
  if (servantIndexCache[region] && servantIndexCache[region]!.length > 0) {
    return { servants: servantIndexCache[region]!, usedFallback: false };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(
      `https://api.atlasacademy.io/export/${region}/basic_servant.json`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const raw = (await res.json()) as Array<{
      id: number;
      collectionNo: number;
      name: string;
      originalName?: string;
      className: string;
      rarity: number;
      face: string;
      type?: string;
    }>;

    const filtered: BasicServant[] = raw
      .filter((s) => s.collectionNo > 0 && s.type !== 'enemyCollectionDetail')
      .map((s) => ({
        id: s.id,
        collectionNo: s.collectionNo,
        name: s.name,
        originalName: s.originalName,
        className: s.className,
        rarity: s.rarity,
        face: s.face,
      }))
      .sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));

    servantIndexCache[region] = filtered;
    return { servants: filtered, usedFallback: false };
  } catch {
    return { servants: FALLBACK_SERVANTS, usedFallback: true };
  }
}

interface AtlasMaterialEntry {
  items?: Array<{
    item: {
      id: number;
      name: string;
      icon: string;
      background?: string;
    };
    amount: number;
  }>;
  qp?: number;
}

function mapAtlasRarity(background?: string, name?: string, icon?: string): MaterialRarity {
  if (background === 'bronze') return 'bronze';
  if (background === 'silver') return 'silver';
  if (background === 'gold') return 'gold';
  return inferMaterialRarity(name ?? '', icon);
}

function parseMaterialRecord(
  record: Record<string, AtlasMaterialEntry> | undefined,
  keys: string[]
): UpgradeStageCost[] {
  if (!record) return [];
  return keys.map((k) => {
    const stage = record[k];
    const items: MaterialItemCost[] = (stage?.items ?? []).map((entry) => ({
      id: entry.item.id,
      name: entry.item.name,
      icon: entry.item.icon,
      amount: entry.amount,
      rarity: mapAtlasRarity(entry.item.background, entry.item.name, entry.item.icon),
    }));
    return {
      qp: stage?.qp ?? 0,
      items,
    };
  });
}

export async function fetchServantMaterials(
  region: Region,
  collectionNo: number
): Promise<{ data: ServantMaterialData; usedFallback: boolean }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(
      `https://api.atlasacademy.io/nice/${region}/servant/${collectionNo}?lore=false`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      ascensionMaterials?: Record<string, AtlasMaterialEntry>;
      skillMaterials?: Record<string, AtlasMaterialEntry>;
      appendSkillMaterials?: Record<string, AtlasMaterialEntry>;
    };

    const ascension = parseMaterialRecord(json.ascensionMaterials, ['0', '1', '2', '3']);
    const skill = parseMaterialRecord(json.skillMaterials, [
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
    ]);
    const appendSkill = parseMaterialRecord(json.appendSkillMaterials, [
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
    ]);

    return {
      data: { ascension, skill, appendSkill },
      usedFallback: false,
    };
  } catch {
    return {
      data: getFallbackMaterials(collectionNo),
      usedFallback: true,
    };
  }
}

export function computeServantRequirements(servant: RosterServant): {
  qp: number;
  items: Map<number, MaterialItemCost>;
} {
  let qp = 0;
  const items = new Map<number, MaterialItemCost>();

  const addStage = (stage?: UpgradeStageCost) => {
    if (!stage) return;
    qp += stage.qp || 0;
    for (const item of stage.items) {
      if (!item || item.amount <= 0) continue;
      const existing = items.get(item.id);
      if (existing) {
        existing.amount += item.amount;
      } else {
        items.set(item.id, { ...item });
      }
    }
  };

  // Ascension: 0->4 uses indices 0,1,2,3
  const ascStart = Math.max(0, Math.min(4, servant.ascension.current));
  const ascEnd = Math.max(ascStart, Math.min(4, servant.ascension.target));
  for (let i = ascStart; i < ascEnd; i++) {
    addStage(servant.materials.ascension[i]);
  }

  // Active Skills: level 1->2 uses index 0, ..., 9->10 uses index 8
  for (const sk of servant.skills) {
    const start = Math.max(1, Math.min(10, sk.current));
    const end = Math.max(start, Math.min(10, sk.target));
    for (let lv = start; lv < end; lv++) {
      addStage(servant.materials.skill[lv - 1]);
    }
  }

  // Append Skills: 0->1 unlocks via Servant Coins (no QP/materials); 1->2 uses index 0, ..., 9->10 uses index 8
  for (const ap of servant.appends) {
    const start = Math.max(0, Math.min(10, ap.current));
    const end = Math.max(start, Math.min(10, ap.target));
    const effectiveStart = Math.max(1, start);
    for (let lv = effectiveStart; lv < end; lv++) {
      addStage(servant.materials.appendSkill[lv - 1]);
    }
  }

  return { qp, items };
}

export function computeAggregatedMaterials(
  roster: RosterServant[],
  inventory: Record<string, number>
): {
  totalQp: number;
  materials: AggregatedMaterial[];
} {
  let totalQp = 0;
  const map = new Map<number, AggregatedMaterial>();

  for (const servant of roster) {
    const req = computeServantRequirements(servant);
    totalQp += req.qp;

    req.items.forEach((cost) => {
      const key = String(cost.id);
      const owned = Math.max(0, Math.floor(inventory[key] ?? 0));
      const existing = map.get(cost.id);
      if (existing) {
        existing.needed += cost.amount;
        existing.deficit = Math.max(0, existing.needed - existing.owned);
        existing.servants.push({
          uid: servant.uid,
          name: servant.name,
          className: servant.className,
          rarity: servant.rarity,
          face: servant.face,
          amount: cost.amount,
        });
      } else {
        const rarity = cost.rarity ?? inferMaterialRarity(cost.name, cost.icon);
        map.set(cost.id, {
          id: cost.id,
          name: cost.name,
          normalizedName: normalizeMaterialName(cost.name),
          icon: cost.icon,
          rarity,
          needed: cost.amount,
          owned,
          deficit: Math.max(0, cost.amount - owned),
          servants: [
            {
              uid: servant.uid,
              name: servant.name,
              className: servant.className,
              rarity: servant.rarity,
              face: servant.face,
              amount: cost.amount,
            },
          ],
        });
      }
    });
  }

  const rarityOrder: Record<MaterialRarity, number> = {
    gold: 0,
    silver: 1,
    bronze: 2,
    other: 3,
  };

  const materials = Array.from(map.values()).sort((a, b) => {
    if (b.deficit !== a.deficit) return b.deficit - a.deficit;
    if (rarityOrder[a.rarity] !== rarityOrder[b.rarity]) {
      return rarityOrder[a.rarity] - rarityOrder[b.rarity];
    }
    return a.name.localeCompare(b.name);
  });

  return { totalQp, materials };
}

export function getBestQuestsForMaterial(
  normalizedName: string,
  deficit: number,
  limit = 3
): SingleMaterialQuestOption[] {
  const options: SingleMaterialQuestOption[] = [];

  for (const quest of FREE_QUESTS) {
    const drop = quest.drops.find((d) => d.material === normalizedName);
    if (!drop) continue;
    const apd = drop.apd;
    const estimatedAp = Math.ceil(deficit * apd);
    const estimatedRuns = Math.ceil((deficit * apd) / quest.apCost);
    options.push({
      quest,
      dropRate: drop.dropRate,
      apd,
      estimatedRuns,
      estimatedAp,
    });
  }

  return options.sort((a, b) => a.apd - b.apd).slice(0, limit);
}

export function computeComboNodes(
  deficitMaterials: AggregatedMaterial[],
  limit = 8
): ComboQuestRecommendation[] {
  const deficitMap = new Map<string, AggregatedMaterial>();
  for (const mat of deficitMaterials) {
    if (mat.deficit > 0) {
      deficitMap.set(mat.normalizedName, mat);
    }
  }

  const combos: ComboQuestRecommendation[] = [];

  for (const quest of FREE_QUESTS) {
    const matchingDrops = quest.drops
      .map((drop) => {
        const mat = deficitMap.get(drop.material);
        if (!mat) return null;
        return {
          materialName: mat.name,
          normalizedName: mat.normalizedName,
          icon: mat.icon,
          rarity: mat.rarity,
          deficit: mat.deficit,
          dropRate: drop.dropRate,
          apd: drop.apd,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (matchingDrops.length >= 2) {
      const combinedRate = matchingDrops.reduce((s, d) => s + d.dropRate, 0);
      const combinedDropsPerAp = matchingDrops.reduce(
        (s, d) => s + d.dropRate / quest.apCost,
        0
      );
      const efficiencyScore = Math.round(combinedDropsPerAp * 1000) / 10; // drops per 100 AP * 10 -> intuitive scale

      combos.push({
        quest,
        matchingDrops,
        overlapCount: matchingDrops.length,
        combinedRate,
        combinedDropsPerAp,
        efficiencyScore,
      });
    }
  }

  return combos
    .sort((a, b) => {
      if (b.overlapCount !== a.overlapCount) return b.overlapCount - a.overlapCount;
      return b.combinedDropsPerAp - a.combinedDropsPerAp;
    })
    .slice(0, limit);
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToDate(base: Date, days: number): string {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + Math.max(0, Math.ceil(days)));
  return formatLocalDate(d);
}

export function computeFarmingSchedule(
  deficitMaterials: AggregatedMaterial[],
  planner: PlannerConfig
): {
  totalApNeeded: number;
  netApNeeded: number;
  effectiveDailyAp: number;
  daysToComplete: number;
  completionDate: string;
  goldenApplesEquivalent: number;
  schedule: ScheduleItem[];
  unmappedMaterials: AggregatedMaterial[];
} {
  const dailyRegen = Math.max(1, planner.dailyApRegen || 288);
  const effectiveDailyAp = dailyRegen + Math.max(0, planner.bonusDailyAp || 0);
  const now = new Date();

  const schedule: ScheduleItem[] = [];
  const unmappedMaterials: AggregatedMaterial[] = [];

  let totalApNeeded = 0;

  // Sort by rarest/biggest impact first or lowest APD so user gets quick momentum
  const sortable = [...deficitMaterials].filter((m) => m.deficit > 0);
  const mapped: Array<{
    mat: AggregatedMaterial;
    best: SingleMaterialQuestOption;
  }> = [];

  for (const mat of sortable) {
    const opts = getBestQuestsForMaterial(mat.normalizedName, mat.deficit, 1);
    if (opts.length > 0) {
      mapped.push({ mat, best: opts[0] });
      totalApNeeded += opts[0].estimatedAp;
    } else {
      unmappedMaterials.push(mat);
    }
  }

  // Order schedule by shortest AP blocks first to finish bronze/easy mats quickly, then heavier targets
  mapped.sort((a, b) => a.best.estimatedAp - b.best.estimatedAp);

  let cumulativeAp = -Math.max(0, planner.currentAp || 0);
  for (const entry of mapped) {
    const startAp = Math.max(0, cumulativeAp);
    cumulativeAp += entry.best.estimatedAp;
    const endAp = Math.max(0, cumulativeAp);
    const startDay = startAp / effectiveDailyAp;
    const endDay = endAp / effectiveDailyAp;

    schedule.push({
      materialId: entry.mat.id,
      name: entry.mat.name,
      icon: entry.mat.icon,
      rarity: entry.mat.rarity,
      deficit: entry.mat.deficit,
      bestQuestLabel: `${entry.best.quest.chapter} · ${entry.best.quest.node}`,
      apCost: entry.best.quest.apCost,
      apd: entry.best.apd,
      runsNeeded: entry.best.estimatedRuns,
      apNeeded: entry.best.estimatedAp,
      startDay: Math.round(startDay * 10) / 10,
      endDay: Math.round(endDay * 10) / 10,
      completionDate: addDaysToDate(now, endDay),
    });
  }

  const netApNeeded = Math.max(0, totalApNeeded - Math.max(0, planner.currentAp || 0));
  const daysToComplete = effectiveDailyAp > 0 ? netApNeeded / effectiveDailyAp : 0;
  const completionDate = addDaysToDate(now, daysToComplete);
  const goldenApplesEquivalent = Math.ceil(netApNeeded / 140); // standard late-game 140 AP bar

  return {
    totalApNeeded,
    netApNeeded,
    effectiveDailyAp,
    daysToComplete,
    completionDate,
    goldenApplesEquivalent,
    schedule,
    unmappedMaterials,
  };
}

export function getClassAdvantages(enemyClasses: string[] = []): string[] {
  const counters: Record<string, string> = {
    Saber: 'Archer',
    Archer: 'Lancer',
    Lancer: 'Saber',
    Rider: 'Assassin',
    Caster: 'Rider',
    Assassin: 'Caster',
    Berserker: 'All Classes (Berserker takes 2x)',
    Ruler: 'Avenger',
    Avenger: 'Moon Cancer',
  };
  const set = new Set<string>();
  for (const e of enemyClasses) {
    if (counters[e]) set.add(counters[e]);
  }
  if (set.size === 0 || enemyClasses.length >= 3) {
    set.add('Berserker');
  }
  return Array.from(set);
}

const META_DPS_BY_CLASS: Record<string, { name: string; card: 'Arts' | 'Buster' | 'Quick' }> = {
  Saber: { name: 'Ibuki-douji / Altria Pendragon', card: 'Buster' },
  Archer: { name: 'Ishtar / Space Ishtar', card: 'Buster' },
  Lancer: { name: 'Melusine / Percival', card: 'Arts' },
  Rider: { name: 'Habetrot / Da Vinci (Rider)', card: 'Arts' },
  Caster: { name: 'Summer Ibuki / Sieg', card: 'Arts' },
  Assassin: { name: 'Tezcatlipoca / Valkyrie (Summer)', card: 'Arts' },
  Berserker: { name: 'Morgan / Arjuna (Alter)', card: 'Buster' },
};

export function suggestPartyCompositions(
  quest: FreeQuest,
  roster: RosterServant[]
): PartyCompositionSuggestion[] {
  const enemyClasses = quest.enemyClasses ?? [];
  const advantageClasses = getClassAdvantages(enemyClasses);
  const primaryAdv = advantageClasses.find((c) => !c.startsWith('All')) ?? 'Berserker';

  // Try matching a Servant from user's roster with class advantage or Berserker
  const rosterDps = roster.find((s) => {
    const cls = formatClassDisplay(s.className);
    return advantageClasses.includes(cls) || cls === 'Berserker' || cls === 'Pretender';
  });

  const rosterArtsSup = roster.find((s) =>
    s.name.toLowerCase().includes('castoria') ||
    s.name.toLowerCase().includes('altria caster') ||
    s.name.toLowerCase().includes('xu fu') ||
    s.name.toLowerCase().includes('tamamo')
  );

  const rosterBusterSup = roster.find((s) =>
    s.name.toLowerCase().includes('koyanskaya') ||
    s.name.toLowerCase().includes('oberon') ||
    s.name.toLowerCase().includes('zhuge liang') ||
    s.name.toLowerCase().includes('waver')
  );

  const isIrregular =
    quest.waveLayout &&
    (quest.waveLayout.includes('/ 1') || quest.waveLayout.includes('2 /'));

  const dpsFallback = META_DPS_BY_CLASS[primaryAdv] ?? {
    name: 'Morgan / Space Ishtar',
    card: 'Buster',
  };

  return [
    {
      id: `${quest.id}-arts`,
      archetype: 'Arts 3-Turn Loop',
      summary: isIrregular
        ? 'High-refund Arts AoE paired with Oberon or a single-target swap for Wave 3.'
        : 'Consistent 3-turn refund loop using double Altria Caster with Bond/Drop CE freedom.',
      estimatedTurns: '3 Turns',
      idealFor: isIrregular ? 'Low-count boss wave' : 'Standard 3/3/x nodes',
      frontline: [
        {
          role: 'Main DPS',
          name: rosterDps ? rosterDps.name : dpsFallback.name,
          className: rosterDps ? formatClassDisplay(rosterDps.className) : primaryAdv,
          ce: 'Black Grail / 50% Charge',
          fromRoster: Boolean(rosterDps),
          face: rosterDps?.face,
        },
        {
          role: 'Support 1',
          name: rosterArtsSup ? rosterArtsSup.name : 'Altria Caster',
          className: rosterArtsSup ? formatClassDisplay(rosterArtsSup.className) : 'Caster',
          ce: 'Chaldea Teatime',
          fromRoster: Boolean(rosterArtsSup),
          face: rosterArtsSup?.face,
        },
        {
          role: 'Friend Support',
          name: 'Altria Caster',
          className: 'Caster',
          ce: 'Chaldea Teatime (+15% Bond)',
        },
      ],
    },
    {
      id: `${quest.id}-buster`,
      archetype: 'Buster Reload (Double Koyan)',
      summary:
        'Ignores refund requirements on irregular waves via 50% battery charges and cooldown reduction.',
      estimatedTurns: '3 Turns',
      idealFor: isIrregular ? 'Best for 1–2 enemy waves' : 'Fast animation clearing',
      frontline: [
        {
          role: 'Main DPS',
          name: rosterDps ? rosterDps.name : 'Morgan / Arjuna (Alter)',
          className: rosterDps ? formatClassDisplay(rosterDps.className) : 'Berserker',
          ce: '50% NP Charge (Aerial Drive / Cranking)',
          fromRoster: Boolean(rosterDps),
          face: rosterDps?.face,
        },
        {
          role: 'Support 1',
          name: rosterBusterSup ? rosterBusterSup.name : 'Koyanskaya of Light',
          className: rosterBusterSup ? formatClassDisplay(rosterBusterSup.className) : 'Assassin',
          ce: 'Chaldea Lunchtime',
          fromRoster: Boolean(rosterBusterSup),
          face: rosterBusterSup?.face,
        },
        {
          role: 'Friend / Swap',
          name: 'Koyanskaya of Light + Oberon',
          className: 'Assassin / Pretender',
          ce: 'Chaldea Teatime / Bond CE',
        },
      ],
    },
    {
      id: `${quest.id}-f2p`,
      archetype: 'Budget / Low-Cost Bond Team',
      summary:
        'Frees up party cost to slot 2–3 high-rarity Servants in the backline purely for Bond farming.',
      estimatedTurns: '3–4 Turns',
      idealFor: 'Max party cost & Bond leveling',
      frontline: [
        {
          role: 'Wave 1 Clear',
          name: 'Arash (STELLA)',
          className: 'Archer',
          ce: 'Kaleidoscope / Dragon Meridian',
        },
        {
          role: 'Wave 2 Clear',
          name: 'Spartacus / Habetrot',
          className: 'Berserker / Rider',
          ce: '50% Charge CE',
        },
        {
          role: 'Wave 3 Friend',
          name: primaryAdv === 'Archer' ? 'Gilgamesh / Ishtar' : 'Morgan / Melusine',
          className: primaryAdv === 'Archer' ? 'Archer' : 'Berserker / Lancer',
          ce: 'Black Grail / Event Drop CE',
        },
      ],
    },
  ];
}
