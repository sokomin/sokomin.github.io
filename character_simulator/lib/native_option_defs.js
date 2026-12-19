

export const NATIVE_BASE_STATS = {
  0: { id: 'def' },
  59: { id: 'potionHeal' },
  1077: { id: 'potionHeal' },
  67: { id: 'agi' },
  69: { id: 'luc' },
  70: { id: 'physCritRate' },
  74: { id: 'atkspd' },
  76: { id: 'statDownResist' },
  88: { id: 'physCritResist' },
  721: { id: 'atkMinFlat' },
  722: { id: 'atkMaxFlat' },
};

const CORRUPTED_FORCE_TAIL_IDS = new Set([12545, 12546, 14027]);
const CORRUPTED_FORCE_TAIL_BASE_STATS = {
  195: { id: 'attrFire' },
  198: { id: 'attrEarth' },
  200: { id: 'attrDark' },
};
const CORRUPTED_FORCE_FIRE_BASE_IDS = new Set([12557, 12558, 12571, 12572, 14040]);
const CORRUPTED_FORCE_DARK_CORE_IDS = new Set([12573, 12574, 14041]);

export function nativeItemBaseStat(itemId, opId) {
  const id = Number(itemId);
  if (id === 14489 && opId === 68) return { id: 'chs' };
  if (CORRUPTED_FORCE_TAIL_IDS.has(id) || (opId === 195 && CORRUPTED_FORCE_FIRE_BASE_IDS.has(id))) {
    return NATIVE_BASE_STATS[opId] ?? CORRUPTED_FORCE_TAIL_BASE_STATS[opId];
  }
  if (opId === 200 && CORRUPTED_FORCE_DARK_CORE_IDS.has(id)) return CORRUPTED_FORCE_TAIL_BASE_STATS[opId];
  return NATIVE_BASE_STATS[opId];
}

export const NATIVE_OPTION_STATS = {
  160: { id: 'potionHeal' },
  288: { id: 'magicCritRate' },
  869: { id: 'finalStatusResist' },
  789: { stats: ['attrFireAbsorb','attrWaterAbsorb','attrWindAbsorb','attrEarthAbsorb','attrLightAbsorb','attrDarkAbsorb','attrMagicAbsorb'] },
  172: { stats: ['str','agi','con','int','wiz','chs','luc'] },
  174: { id: 'physStrongRate' },
  175: { id: 'finalAttackPercent' },
  732: { stats: ['attrFire', 'attrWater', 'attrWind', 'attrEarth', 'attrLight', 'attrDark'] },
  752: { id: 'magicCritDamage' },
  753: { stats: ['attrFireWeaken','attrWaterWeaken','attrWindWeaken','attrEarthWeaken','attrLightWeaken','attrDarkWeaken'] },
  756: { id: 'targetFinalDefenseIgnorePercent' },
  941: { id: 'physStrongCapAmplify' },
  1035: { id: 'finalDamagePercent' },
};

export const NATIVE_STAT_DEPENDENT = {
  931: { sourceStat: 'str', targetStat: 'limitBreakPhysPercent', divisor: 2000, perStack: 1, statCap: 20000 },
  932: { sourceStat: 'int', targetStat: 'limitBreakMagicPercent', divisor: 2000, perStack: 1, statCap: 20000 },
};

export function nativeOptionExtra(opId) {
  const sd = NATIVE_STAT_DEPENDENT[opId];
  return sd ? [sd.divisor, sd.perStack * 10, sd.statCap / sd.divisor, 0] : undefined;
}
