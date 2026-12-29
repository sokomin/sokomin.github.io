

export const NATIVE_BASE_STATS = {
  0: { id: 'def' },
  1: { id: 'blockRate' },
  37: { id: 'instantKillAtk' },
  46: { id: 'weaponAttrFire' },
  47: { id: 'weaponAttrWater' },
  49: { id: 'weaponAttrEarth' },
  52: { id: 'vsUndeadPhys' },
  53: { id: 'vsDemonPhys' },
  54: { id: 'vsHumanoidPhys' },
  55: { id: 'vsAnimalPhys' },
  56: { id: 'vsDeityPhys' },
  57: { id: 'reloadTime' },
  58: { id: 'transformSpeed' },
  60: { id: 'damageReturn' },
  63: { id: 'str' },
  64: { id: 'wiz' },
  65: { id: 'int' },
  66: { id: 'con' },
  68: { id: 'chs' },
  71: { id: 'criticalRate' },
  72: { id: 'hit' },
  73: { id: 'focus' },
  75: { id: 'curseResist' },
  77: { id: 'statusResist' },
  78: { stats: ['statusResist','statDownResist','curseResist'] },
  79: { id: 'attrFireResist' },
  80: { id: 'attrEarthResist' },
  81: { id: 'attrWindResist' },
  82: { id: 'attrWaterResist' },
  83: { id: 'attrLightResist' },
  84: { id: 'attrDarkResist' },
  85: { stats: ['attrFireResist','attrWaterResist','attrWindResist','attrEarthResist'] },
  86: { stats: ['attrFireResist','attrWaterResist','attrWindResist','attrEarthResist','attrLightResist','attrDarkResist'] },
  87: { id: 'knockbackResist' },
  89: { id: 'criticalResist' },
  90: { id: 'instantKillResist' },
  109: { id: 'skillLv' },
  110: { id: 'eva' },
  165: { id: 'sitRecoverySpeed' },
  302: { id: 'mvspd' },
  351: { id: 'defPercent' },
  352: { id: 'hpPercent' },
  353: { id: 'cpPercent' },
  460: { id: 'physDamagePercent' },
  461: { id: 'magicCritRate' },
  522: { id: 'vsStrangeDefense' },
  530: { id: 'pureStatPercentAll' },
  580: { id: 'creatureExp' },
  611: { id: 'petAllStat' },
  646: { id: 'attrLightResist', mul: -1 },
  653: { stats: ['vsUndeadMagic','vsDemonMagic'] },
  655: { id: 'magicEvasion' },
  673: { id: 'petAllStat' },
  694: { id: 'petHpFlat' },
  725: { id: 'hp' },
  732: { stats: ['attrFire','attrWater','attrWind','attrEarth','attrLight','attrDark'] },
  987: { id: 'vsUndeadMagic' },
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

export const ELEMENTS = ['Fire','Water','Wind','Earth','Light','Dark'];
export function nativeItemBaseStat(itemId, opId, slot) {
  const id = Number(itemId);
  if (opId >= 188 && opId <= 193) return { id: 'attr' + ELEMENTS[opId-188] + 'Weaken' };
  if (opId >= 195 && opId <= 200 && slot?.slotKind === 'base' &&
      !CORRUPTED_FORCE_TAIL_IDS.has(id) && !CORRUPTED_FORCE_FIRE_BASE_IDS.has(id) && !CORRUPTED_FORCE_DARK_CORE_IDS.has(id)) {
    return { id: 'attr' + ELEMENTS[opId-195] };
  }
  if (CORRUPTED_FORCE_TAIL_IDS.has(id) || (opId === 195 && CORRUPTED_FORCE_FIRE_BASE_IDS.has(id))) {
    return NATIVE_BASE_STATS[opId] ?? CORRUPTED_FORCE_TAIL_BASE_STATS[opId];
  }
  if (opId === 200 && CORRUPTED_FORCE_DARK_CORE_IDS.has(id)) return CORRUPTED_FORCE_TAIL_BASE_STATS[opId];
  return NATIVE_BASE_STATS[opId];
}


export const NX_OPTION_STATS = {
  94: {stats:['statusResist','statDownResist','curseResist']},
  178: {id:'walkCp'},
  179: {id:'hpPotionAmountPercent'},
  180: {id:'cpPotionAmountPercent'},
  181: {id:'foodHealPercent'},
  246: {id:'petPhysAtk'},
  247: {id:'petMagicAtk'},
  250: {id:'petAtkSpeed'},
  251: {id:'petMoveSpeed'},
  267: {id:'petAllStat'},
  283: {id:'dxUniqueDrop'},
  317: {id:'vsHumanoidMagicBonus'},
  335: {id:'pvpDamage'},
  336: {id:'pvpDefense'},
  724: {id:'finalAttackPercent'},
};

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

export const ITEM_OPTION_STATS = {
  39:'blockingSpeed', 153:'-mvspd', 161:'-defPercent', 162:'-def', 163:'-hit', 164:'-eva',
  177:'walkHp', 195:'fromHumanoidDmgReduce', 196:'graceFireSeconds', 197:'graceWaterSeconds',
  198:'graceWindSeconds', 199:'graceEarthSeconds', 213:'petDefPercent', 239:'petAttrFire',
  249:'petDefPercent', 259:'petPhysCritRate', 275:'petAttrFire', 285:'fireballCount',
  301:'-hpRegen', 315:'monsterExp', 341:'skillCpReduction', 346:'graceLightSeconds',
  347:'graceDarkSeconds', 354:'-damageReducePercent', 363:'petIgnoreCommand',
  365:'-attrMagic', 483:'hpRegen', 574:'skillCooldownReduction', 655:'magicEvasion',
  721:'atkMinFlat', 722:'atkMaxFlat', 744:'deathPenaltyReduction', 754:'magicStrongDamage',
  795:'def', 840:'statusDamageReduction', 845:'-skillCpReduction', 846:'attackHpCostPercent',
  855:'-physDamagePercent', 864:'graceDurationPercent', 865:'graceDamagePercent',
  1040:'vsBossDamage', 1041:'vsPhaseDamage',
};
export const ITEM_CONVERSIONS = {
  940: ['enemyPhysCritResistReduce', 'physCritRate'],
  943: ['magicCritRate', 'magicEnhanceCapBonus', 100],
  944: ['magicCritDamage', 'magicStrongDamage'],
  947: ['physDamagePercent', 'attrMagicWeaken'],
  948: ['attrMagic', 'targetFinalDefenseIgnorePercent'],
};
export const NATIVE_STAT_DEPENDENT = {
  931: { sourceStat: 'str', targetStat: 'limitBreakPhysPercent', divisor: 2000, perStack: 1, statCap: 20000 },
  932: { sourceStat: 'int', targetStat: 'limitBreakMagicPercent', divisor: 2000, perStack: 1, statCap: 20000 },
};


export function optionSearchValue(effect) {
  const text = effect.normalize('NFKC').trim().replace(/(\d)%\]/g, '$1]%');
  const tokens = [...text.matchAll(/([+-]?)(?:\[(-?\d+(?:\.\d+)?)~(-?\d+(?:\.\d+)?)\]|(\d+(?:\.\d+)?))\s*(%?)/g)];
  if (tokens.length !== 1 || /[~[\]]/.test(text.replace(tokens[0][0], '')) ||
      /秒|レベル毎|\/|個につき|段階/.test(text)) return null;
  const [, sign, a, b, fixed, unit] = tokens[0];
  const values = [a ?? fixed, b ?? fixed].map(v => Number(v) * (sign === '-' ? -1 : 1));
  return { unit: unit || '固定', min: Math.min(...values), max: Math.max(...values) };
}

export function matchesOption(entry, effect, kind, minimum) {
  if (effect && (effect.startsWith('*:') ? entry.roll?.unit !== effect.slice(2) : entry.effectKey !== effect)) return false;
  if (kind && !entry.equipKinds.includes(kind)) return false;
  if (minimum === '') return true;
  return !!entry.roll && entry.roll.unit === (effect ? effect.split(':').at(-1) : '固定')
    && entry.roll.max >= Number(minimum);
}

export function nativeOptionExtra(opId) {
  const sd = NATIVE_STAT_DEPENDENT[opId];
  return sd ? [sd.divisor, sd.perStack * 10, sd.statCap / sd.divisor, 0] : undefined;
}
