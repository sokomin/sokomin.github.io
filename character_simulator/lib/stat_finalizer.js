


import { PRIMARY_STAT_IDS } from './character.js';
import { getLoader } from './item_api.js';

import { ITEM_CONVERSIONS, ELEMENTS } from './native_option_defs.js';
function numOr0(v) { return Number(v) || 0; }


export function finalizeStats(STTemp, opts = {}) {
  void opts;
  const { braveHunterConversion, itemConversions, ...statLayers } = STTemp;
  const base     = Object.create(null);
  const equipped = Object.create(null);

  
  const allStatIds = new Set(PRIMARY_STAT_IDS);
  for (const layer of Object.values(statLayers)) {
    for (const sid of Object.keys(layer)) allStatIds.add(sid);
  }
  
  const loader = getLoader();
  const statMeta = loader && loader.master && loader.master.statTypes
    && loader.master.statTypes.stats;
  if (statMeta) {
    for (const sid of Object.keys(statMeta)) allStatIds.add(sid);
  }

  for (const sid of allStatIds) {
    const b   = STTemp.base[sid]            || 0;
    const sum = STTemp.sum[sid]             || 0;
    const lvL = STTemp.lvLinked[sid]        || 0;
    const set = STTemp.setBonus[sid]        || 0;
    const cMx = STTemp.consumableMax[sid]   || 0;
    const cLv = STTemp.consumableLvMax[sid] || 0;

    base[sid] = b;

    
    const naturalTotal = b + sum + lvL + set + cMx + cLv;


    
    
    let result = naturalTotal;
    if (PRIMARY_STAT_IDS.includes(sid)) {
      const fixed = STTemp.fixedCap[sid + 'FixedCap'] || 0;
      if (fixed > 0) result = fixed;
    }
    
    const meta = statMeta && statMeta[sid];
    if (meta && meta.category === 'attr_resist') {
      const attrFloor = STTemp.attrFixedCap[sid];
      if (attrFloor != null && attrFloor > result) result = attrFloor;
    }

    equipped[sid] = result;
  }
  for (const {id, step, amount, cap} of itemConversions || []) {
    const [from, to, threshold = 0] = ITEM_CONVERSIONS[id];
    const steps = Math.floor(Math.max(0,numOr0(equipped[from])-threshold)/step);
    const bonus = Math.min(steps*amount,cap);
    equipped[to] = numOr0(equipped[to]) + bonus;
    if (to === 'attrMagicWeaken') {
      for (const element of ELEMENTS) {
        const key = 'attr'+element+'Weaken';
        equipped[key] = numOr0(equipped[key]) + bonus;
      }
    }
  }


  

  
  if (braveHunterConversion) {
    const { requiredCritDamage, bonusPerStep, bonusCap } = braveHunterConversion;
    const critDamage = Math.max(0, numOr0(equipped.physCritDamage));
    const steps = Math.floor(critDamage / requiredCritDamage);
    const bonus = Math.min(steps * bonusPerStep, bonusCap);
    equipped.doubleCritDamage = numOr0(equipped.doubleCritDamage) + bonus;
  }

  const pureAll = numOr0(STTemp.sum.pureStatPercentAll);
  
  const PURE_PER_STAT_KEY = {
    str: 'pureStatPercentStr',
    agi: 'pureStatPercentAgi',
    con: 'pureStatPercentCon',
    int: 'pureStatPercentInt',
    wiz: 'pureStatPercentWiz',
    chs: 'pureStatPercentChs',
    luc: 'pureStatPercentLuc',
  };
  
  let hasAnyPerStat = false;
  for (const sid of PRIMARY_STAT_IDS) {
    if (numOr0(STTemp.sum[PURE_PER_STAT_KEY[sid]])) { hasAnyPerStat = true; break; }
  }
  if (pureAll || hasAnyPerStat) {
    for (const sid of PRIMARY_STAT_IDS) {
      const perStat = numOr0(STTemp.sum[PURE_PER_STAT_KEY[sid]]);
      const bonusPct = pureAll + perStat;
      if (bonusPct === 0 || STTemp.fixedCap[sid + 'FixedCap'] > 0) continue;
      equipped[sid] = Math.floor(equipped[sid] * (1 + bonusPct / 100));
    }
  }

  
  if (equipped.disablePhysCrit > 0) equipped.physCritRate = 0;
  const resistPenalty = numOr0(equipped.setSelfAttrResistPenalty);
  if (resistPenalty) {
    for (const element of ['Fire', 'Water', 'Wind', 'Earth', 'Light', 'Dark']) {
      const key = 'attr' + element + 'Resist';
      equipped[key] = numOr0(equipped[key]) - resistPenalty;
    }
  }
  const layers = {};
  for (const [name, layer] of Object.entries(statLayers)) {
    layers[name] = Object.assign({}, layer);
  }

  return { base, equipped, layers };
}
