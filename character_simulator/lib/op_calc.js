

import { Op, OpPrefix, iterateAllOps, getLoader } from './item_api.js';
import { resolveItemPart } from './slot_resolver.js';
import { nativeItemBaseStat, NATIVE_OPTION_STATS, NATIVE_STAT_DEPENDENT, NX_OPTION_STATS,
  NATIVE_BASE_STATS, ELEMENTS, ITEM_OPTION_STATS, ITEM_CONVERSIONS } from './native_option_defs.js';
import { recordSharedAbsorption } from './absorption.js';
import { npcEffect } from './npcop_enhancement.js';

import { resolveSeirenEffect } from './seiren_effects.js';
const BRAVE_HUNTER_ITEM_IDS = new Set([12818, 12819, 14048]);

function roll(value) {
  return numOrZero(Array.isArray(value) ? value[1] : value);
}
function axes(source, ...pairs) {
  return { value:0, constant:0, statId:null, layer:'sum', multiplier:1, isDisplayOnly:false, source,
    axisResults:pairs.map(([statId,value]) => ({statId,value:roll(value),layer:'sum'})),
    displayValue:pairs.map(([,value]) => roll(value)).join('/') };
}
function nativeJobMatches(code, job) {
  const { jobs, specialTokens } = getLoader().master;
  const current = jobs?.[job];
  if (!current) return false;
  if (code === 40 || code === 41) return current[2] === code - 39;
  return specialTokens?.jobtype?.[code]?.replace(/―/g,'ー') === current[1];
}
function attackEffect(id, vals, source) {
  const [a,b,c] = vals;
  if (id === 843 && ELEMENTS[b]) return axes(source,['physicalHit'+ELEMENTS[b]+'Percent',a]);
  if (id === 844 && ELEMENTS[a]) {
    const key = 'magicHit'+ELEMENTS[a];
    return axes(source,[key+'Min',b],[key+'Max',c]);
  }
  const element = ({746:'Fire',747:'Water',749:'Light',751:'Earth'})[id];
  if (element) return axes(source,['magicHit'+element+'Min',a],['magicHit'+element+'Max',b]);
  return null;
}
const LAYER_AGG = {
  fixedCap:        'max',
  attrFixedCap:    'max',
  consumableMax:   'max',
  consumableLvMax: 'max',
  sum:             'sum',
  lvLinked:        'sum',
  setBonus:        'sum',
  sumAll:          'sum',
  lvCorrection:    'sum',
  displayOnly:     'skip',
};

export function getLayerAggregation(layer, statId) {
  const loader = getLoader();
  const stat = loader && loader.master && loader.master.statTypes
    && loader.master.statTypes.stats && loader.master.statTypes.stats[statId];
  
  if (stat?.category === 'attr_resist' && (layer === 'sum' || layer === 'sumAll')) return 'sum';
  if (stat && stat.aggregation) return stat.aggregation;
  return LAYER_AGG[layer] || 'sum';
}

function nonstandardEffect(slot) {
  if (slot.isDisplayOnly || slot.opId != null) return slot;
  const base = slot.source === 'nonstandard.base';
  const name = base ? slot.nsName : slot.ocName;
  if ((base && slot.familyId === 94) || name === '全状態異常抵抗(％)') {
    return { stats: ['statusResist', 'statDownResist', 'curseResist'], value: slot.value };
  }
  if (base && slot.stats?.length === 2) {
    const [flat, percent] = slot.stats;
    if ((flat === 'limitBreakPhysFlat' && percent === 'limitBreakPhysPercent') ||
        (flat === 'limitBreakMagicFlat' && percent === 'limitBreakMagicPercent')) {
      return { statId: flat, value: slot.value };
    }
  }
  let statId;
  switch (name) {
    case '知恵': statId = 'wiz'; break;
    case '知識': statId = 'int'; break;
    case '最終攻撃力増加': statId = 'finalAttackPercent'; break;
    case '同伴者の物理ダブルクリティカルダメージ増加': statId = 'petDoubleCritDamage'; break;
    case '同伴者の被物理ダブルクリティカルダメージ減少': statId = 'petDoubleCritDamageReduce'; break;
    default:
      switch (slot.statId) {
        case 'physDoubleCritDamage': statId = 'doubleCritDamage'; break;
        case 'physCrushChance': statId = 'physStrongRate'; break;
        case 'magicCrushChance': statId = 'magicStrongRate'; break;
        case 'physCrushDamage': statId = 'physStrongDamage'; break;
        case 'magicCrushDamage': statId = 'magicStrongDamage'; break;
        case 'finalDmgTakenReduce': statId = 'damageReducePercent'; break;
        default: return slot;
      }
  }
  return { statId, value: slot.value };
}

export function calcOpValue(opOrSlot, inv, source, LvTemp, character) {
  if (source === 'seiren' && (opOrSlot.familyId != null || (!opOrSlot.statId && !opOrSlot.stats))) {
    opOrSlot = resolveSeirenEffect(opOrSlot);
  }
  if (opOrSlot.source === 'nonstandard.base' ||
      (source === 'nx.unlocked' && opOrSlot.ocConverter?.startsWith('nonstandard-'))) {
    opOrSlot = nonstandardEffect(opOrSlot);
  }
  if (source === 'item.base' && Number(opOrSlot.opId) === 3) {
    
    return { value: 0, constant: 0, statId: null, layer: 'displayOnly', multiplier: 1, isDisplayOnly: true, source };
  }
  if (Number(inv?.itemId) === 14460 && source === 'item.base' && Number(opOrSlot.opId) === 80) {
    const roll = Number(inv.revisions?.[0]);
    const value = Number.isInteger(roll) && roll >= 1 && roll <= 5 ? roll : 1;
    return { value, constant: 0, statId: 'attrEarthResist', layer: 'sum', multiplier: 1,
      isDisplayOnly: false, source, displayValue: value };
  }
  const npc = opOrSlot.npcEnhancement != null ? npcEffect(opOrSlot, getLoader().optionPrefix, LvTemp || 0) : null;
  if (npc) return { value: npc.value, constant: 0, statId: npc.stat, layer: npc.layer, multiplier: 1, isDisplayOnly: false, source, displayValue: npc.value };
  if (Array.isArray(opOrSlot.statAxes) && opOrSlot.familyId == null && opOrSlot.opId == null) {
    if (!opOrSlot.statAxes.length || opOrSlot.statAxes.some(a => !a.statId || !Number.isFinite(a.value))) throw Error('効果の軸別補正値が不正です');
    return { value: 0, constant: 0, statId: null, layer: 'sum', multiplier: 1,
      isDisplayOnly: false, source, axisResults: opOrSlot.statAxes.map(a => ({...a,layer:'sum'})) };
  }
  
  if ((source === 'item.base' || source === 'item.option') && opOrSlot.opId >= 746 && opOrSlot.opId <= 844) {
    const extra = attackEffect(Number(opOrSlot.opId),opOrSlot.vals || [],source);
    if (extra) return extra;
  }
  if ((source === 'item.option' || source === 'item.nxoption') && opOrSlot.familyId == null) {
    const id = Number(opOrSlot.opId);
    const vals = opOrSlot.vals || [];
    const result = (stat, value, layer = 'sum') => ({ value, constant: 0, statId: stat.id || null,
      stats: stat.stats, layer: stat.stats ? 'sumAll' : layer, multiplier: 1,
      isDisplayOnly: false, source, displayValue: value });
    if (source === 'item.nxoption' && opOrSlot.source === 'nonstandard.refine' &&
        opOrSlot.pos === 3 && opOrSlot.opId == null && opOrSlot.statId === 'finalDamagePercent') {
      return result(NATIVE_OPTION_STATS[175], numOrZero(opOrSlot.value));
    }
    if (id === 103) {
      if (source === 'item.nxoption') return calcOpValue({familyId:103, jobIdx:vals[1], value:vals[0]},inv,source,LvTemp,character);
      const match = nativeJobMatches(Number(vals[1]),character?.job);
      return {...result({id:'skillLv'},match ? roll(vals[0]) : 0),isJobMatched:match,displayValue:roll(vals[0])};
    }
    if (id === 128) return result({id:'skillLvDifficulty' + Number(vals[0])}, numOrZero(vals[1]));
    if (id === 284) return result({id:'magicHpDrainPercent'}, numOrZero(vals[0]) * numOrZero(vals[1]) / 100);
    if (id >= 165 && id <= 170) {
      const key = 'attr' + ELEMENTS[id-165] + 'Damage';
      return axes(source,[key+'Min',vals[0]],[key+'Max',vals[1]]);
    }
    if (NX_OPTION_STATS[id]) return result(NX_OPTION_STATS[id],numOrZero(vals[0]));
    if (source === 'item.option') {
      const target = ITEM_OPTION_STATS[id];
      if (target) return result({id:target.replace(/^-/,'')}, roll(vals[0]) * (target.startsWith('-') ? -1 : 1));
      if ([36,37,38,109,110,111,112,113,114,118].includes(id)) return result(OpPrefix.getFamily(id).stat,1);
      if (id === 286 || id === 306 || id === 950) return result({id:({286:'preventTransformCancel',306:'instantResummon',950:'useHighestResist'})[id]},1);
      if (id === 343) return result({id:'cpRefundOnHitPercent'},roll(vals[0])*roll(vals[1])/100);
      if (id === 355) return result(NATIVE_OPTION_STATS[172],-roll(vals[0]));
      if (id >= 357 && id <= 362) return result({id:'attr'+ELEMENTS[id-357]+'CritRate'},roll(vals[0]));
      if (id === 805) return result(NATIVE_BASE_STATS[85],roll(vals[0]));
      if (id === 945) return result({id:'areaRadiusMeters'},roll(vals[0]) * (vals[1] === 1 ? -1 : 1));
      if (id === 949) return result({stats:['damageReduceFromDoubleCrit','damageReduceFromCrit','damageReduceFromPhysStrong']},roll(vals[0]));
      if (id === 951) return axes(source,['delayedDamagePercent',vals[0]],['delayedDamageSeconds',vals[1]]);
    }
    
    if ([342, 922, 703, 704, 705, 706, 983, 1045, 1060, 1061].includes(id)) {
      return { value: 0, constant: 0, statId: null, layer: 'displayOnly', multiplier: 1, isDisplayOnly: true, source };
    }
    if (id === 942) {
      const attr = Number(vals[0]);
      if (attr === 0 || attr === 1) return result({ id: attr === 0 ? 'disablePhysCrit' : 'disableMagicCrit' }, 1);
    }
    const stat = NATIVE_OPTION_STATS[id] || OpPrefix.getFamily(id)?.stat;
    if (stat && (stat.id || stat.stats?.length)) {
      if (stat.layer === 'lvLinked') {
        const divisor = Number(vals[0]);
        const add = numOrZero(vals[1]);
        return result(stat, divisor > 0 ? Math.floor((LvTemp || 0) / divisor) * add : 0, 'lvLinked');
      }
      return result(stat, numOrZero(vals[0]) * (stat.mul ?? 1), stat.layer || 'sum');
    }
    
    return { value: 0, constant: 0, statId: null, layer: 'displayOnly', multiplier: 1, isDisplayOnly: true, source };
  }

  if (Array.isArray(opOrSlot.stats) && opOrSlot.stats.length && opOrSlot.familyId == null && opOrSlot.opId == null) {
    if (opOrSlot.isDisplayOnly) {
      return { value: 0, constant: 0, statId: null, stats: opOrSlot.stats, layer: 'sumAll',
               multiplier: 1, isDisplayOnly: true, source };
    }
    return {
      value:         numOrZero(opOrSlot.value),
      constant:      0,
      statId:        null,
      stats:         opOrSlot.stats,
      layer:         'sumAll',
      multiplier:    1,
      isDisplayOnly: false,
      source,
    };
  }

  

  if (opOrSlot.statId && opOrSlot.familyId == null && opOrSlot.opId == null) {
    if (opOrSlot.isDisplayOnly) {
      return { value: 0, constant: 0, statId: opOrSlot.statId, layer: 'sum',
               multiplier: 1, isDisplayOnly: true, source };
    }
    return {
      value:         numOrZero(opOrSlot.value),
      constant:      0,
      statId:        opOrSlot.statId,
      layer:         opOrSlot.statLayer || 'sum',
      multiplier:    1,
      isDisplayOnly: false,
      source,
    };
  }
  
  if (opOrSlot.isDisplayOnly && opOrSlot.familyId == null && opOrSlot.opId == null) {
    return { value: 0, constant: 0, statId: null, layer: 'sum',
             multiplier: 1, isDisplayOnly: true, source };
  }

  
  
  if (opOrSlot.familyId === 103) {
    const targetJob = opOrSlot.jobIdx;
    const charJob = character ? character.job : null;
    const matched = (charJob != null && targetJob != null && Number(charJob) === Number(targetJob));
    const v = matched ? numOrZero(opOrSlot.value) : 0;
    return {
      value: v,
      constant: 0,
      statId: 'skillLv',
      layer: 'sum',
      multiplier: 1,
      isDisplayOnly: false,
      source,
      
      displayValue: numOrZero(opOrSlot.value),
      isJobMatched: matched,
      targetJobIdx: targetJob,
    };
  }

  

  if (opOrSlot.familyId != null) {
    const family = OpPrefix.getFamily(opOrSlot.familyId);
    if (source === 'ui.op' && opOrSlot.familyId === 128) {
      const tier = family?.tiers.find(t => t.id === Number(opOrSlot.rowId) || (!opOrSlot.rowId && t.name === opOrSlot.name));
      const limit = tier?.effect.match(/難易度\s*(\d+)/)?.[1];
      if (limit) return {value:numOrZero(opOrSlot.value),constant:0,statId:'skillLvDifficulty'+limit,
        layer:'sum',multiplier:1,isDisplayOnly:false,source,displayValue:opOrSlot.value};
    }
    if (source === 'ui.op' && opOrSlot.familyId === 869) {
      const value = numOrZero(opOrSlot.value);
      return { value, constant: 0, statId: NATIVE_OPTION_STATS[869].id, layer: 'sum',
        multiplier: 1, isDisplayOnly: false, source, displayValue: value };
    }
    if (family && family.stat && (family.stat.id || (Array.isArray(family.stat.stats) && family.stat.stats.length))) {
      const layer = family.stat.layer || 'sum';
      let v;
      
      if (layer === 'lvLinked') {
        const addValue = numOrZero(opOrSlot.addValue);
        const divisor  = Math.max(1, numOrZero(opOrSlot.divisor));
        v = Math.floor((LvTemp || 0) / divisor) * addValue;
      } else {
        
        const value = numOrZero(opOrSlot.value);
        const mul   = (family.stat.mul != null) ? family.stat.mul : 1;
        v = value * mul;
      }

      const hasStatsArray = Array.isArray(family.stat.stats) && family.stat.stats.length > 0;
      const isSmeltedBaseDefense = source === 'seiren' && Number(opOrSlot.familyId) === 25 && family.stat.id === 'def';
      return {
        value:         v,
        constant:      0,
        statId:        isSmeltedBaseDefense ? 'defFlat' : (family.stat.id || null),
        stats:         hasStatsArray ? family.stat.stats : undefined,
        layer:         hasStatsArray ? 'sumAll' : layer,
        multiplier:    1,
        isDisplayOnly: false,
        source,
        displayValue:  v,
      };
    }
    
  }

  const rawBase = source === 'item.base' ? Op.get(opOrSlot.opId) : Op.resolveBase(opOrSlot.opId);
  const base = rawBase && source === 'item.base' ? { ...rawBase,
    baseStat: rawBase.baseStat || nativeItemBaseStat(inv?.itemId, opOrSlot.opId, opOrSlot),
    statDependent: rawBase.statDependent || NATIVE_STAT_DEPENDENT[opOrSlot.opId],
  } : rawBase;
  if (!base) {
    return { value: 0, constant: 0, statId: null, layer: 'displayOnly',
             multiplier: 1, isDisplayOnly: true, source };
  }
  if (source === 'item.base') {
    const id = Number(opOrSlot.opId);
    const [first, second] = opOrSlot.vals || [];
    const job = getLoader().master?.jobs?.[character?.job];
    const single = (statId,value) => ({value,constant:0,statId,layer:'sum',multiplier:1,
      isDisplayOnly:false,source,displayValue:roll(first)});
    if (id === 41) return axes(source,['poisonSeconds',first],['poisonPerSecond',second]);
    if (id === 61) return single('infiniteBullet',1);
    if (id === 62) return axes(source,['atkMinFlat',job?.[4] ? first : 0],['atkMaxFlat',job?.[4] ? second : 0]);
    if (id >= 91 && id <= 108) {
      const matches = id >= 107 ? job?.[2] === (id === 107 ? 2 : 1)
        : job && rawBase.displayTemplateBase?.startsWith(job[1]+'のスキル');
      return single('skillLv',matches ? roll(first) : 0);
    }
    if (id === 112) return axes(source,['coldAtk',100],['coldSeconds',first]);
    if (id === 125) return single('damageReturn',40);
    if (id === 308) return single('hpAbsorb',roll(first)*roll(second)/100);
    if (!base.baseStat && !base.statDependent) return {value:0,constant:0,statId:null,
      layer:'displayOnly',multiplier:1,isDisplayOnly:true,source};
  }

  

  
  
  if (source === 'item.base' && base.baseStat) {

    
    if (Array.isArray(base.baseStat.axes) && base.baseStat.axes.length) {
      const axes = base.baseStat.axes;
      const axisResults = [];
      for (let i = 0; i < axes.length; i++) {
        let v = 0;
        if (opOrSlot.vals && opOrSlot.vals[i] != null) {
          const vi = opOrSlot.vals[i];
          v = Array.isArray(vi) ? numOrZero(vi[1]) : numOrZero(vi);
        }
        axisResults.push({
          value:    v,
          statId:   axes[i].id,
          layer:    axes[i].layer || 'sum',
        });
      }
      return {
        value:         0,
        constant:      0,
        statId:        null,
        layer:         'sum',
        multiplier:    1,
        isDisplayOnly: false,
        source,
        axisResults,
        displayValue:  axisResults.map((a) => a.value).join('/'),
      };
    }
    
    if (base.baseStat.id) {
      
      let v = 0;
      if (opOrSlot.vals && opOrSlot.vals[0] != null) {
        const v0 = opOrSlot.vals[0];
        v = Array.isArray(v0) ? numOrZero(v0[1]) : numOrZero(v0);
      }
      return {
        value:         v,
        constant:      0,
        statId:        Number(opOrSlot.opId) === 0 && base.baseStat.id === 'def' ? 'defFlat' : base.baseStat.id,
        layer:         base.baseStat.layer || 'sum',
        multiplier:    base.baseStat.mul ?? 1,
        isDisplayOnly: false,
        source,
        displayValue:  v,
      };
    }

    if (Array.isArray(base.baseStat.stats) && base.baseStat.stats.length) {
      let v = 0;
      if (opOrSlot.vals && opOrSlot.vals[0] != null) {
        const v0 = opOrSlot.vals[0];
        v = Array.isArray(v0) ? numOrZero(v0[1]) : numOrZero(v0);
      }
      return {
        value:         v,
        constant:      0,
        statId:        null,
        stats:         base.baseStat.stats,
        layer:         'sumAll',
        multiplier:    1,
        isDisplayOnly: false,
        source,
        displayValue:  v,
      };
    }
  }

  

  

  

  
  if (base.statDependent && character && character.stats && character.stats.equipped) {
    const sd = base.statDependent;
    const stat = numOrZero(character.stats.equipped[sd.sourceStat]);
    const divisor  = Math.max(1, numOrZero(sd.divisor));
    const perStack = numOrZero(sd.perStack);
    const statCap  = numOrZero(sd.statCap);
    const effective = (statCap > 0) ? Math.min(stat, statCap) : stat;
    const stacks = Math.floor(effective / divisor);
    const v = stacks * perStack;
    return {
      value:         v,
      constant:      0,
      statId:        sd.targetStat,
      layer:         sd.layer || 'sum',
      multiplier:    1,
      isDisplayOnly: false,
      source,
      displayValue:  v,
      sourceStatValue: stat,
      stacks,
    };
  }

  const loader = getLoader();
  const resolved = loader.resolveStatTarget(base.statTargetCode);

  
  if (resolved.layer === 'lvLinked' || resolved.layer === 'consumableLvMax') {
    const isItemSlot = typeof source === 'string' && source.startsWith('item.');
    const v = computeLvLinkedValue(base, isItemSlot ? opOrSlot : null, LvTemp);
    return {
      value:         v,
      constant:      0,
      statId:        resolved.statId,
      layer:         resolved.layer,
      stats:         resolved.stats,
      multiplier:    resolved.multiplier != null ? resolved.multiplier : 1,
      isDisplayOnly: !!base.isDisplayOnly,
      source,
      
      displayValue:  v,
    };
  }

  

  const isItemSlot = typeof source === 'string' && source.startsWith('item.');
  let r1 = 0, r2 = 0;
  if (isItemSlot) {
    r1 = numOrZero(inv && inv.revisions && inv.revisions[0]);
    r2 = numOrZero(inv && inv.revisions && inv.revisions[1]);
  } else {
    r1 = numOrZero(opOrSlot.revisions && opOrSlot.revisions[0]);
    r2 = numOrZero(opOrSlot.revisions && opOrSlot.revisions[1]);
  }

  const baseValue = numOrZero(base.baseValue);
  const lvDivisor = base.lvDivisor || 1;

  

  

  const hasExplicitValue = opOrSlot.vals && opOrSlot.vals.length > 0;
  let slotMainValue = 0;
  if (hasExplicitValue) {
    const v0 = opOrSlot.vals[0];
    if (Array.isArray(v0)) {
      slotMainValue = numOrZero(v0[0]);
    } else {
      slotMainValue = numOrZero(v0);
    }
  }

  let value = 0, constant = 0;
  switch (base.calcType) {
    case 0:
      
      value = hasExplicitValue ? slotMainValue : (baseValue * r1) / lvDivisor;
      break;
    case 1:
      value = (hasExplicitValue && slotMainValue !== 0) ? slotMainValue : baseValue;
      break;
    case 2: constant = Math.floor((baseValue * r1) / Math.max(1, r2)); break; 
    case 3: constant = Math.floor((baseValue * r1) / lvDivisor);    break; 
    case 4: constant = baseValue;                                   break; 
    case 5: value    = (baseValue * r2) / lvDivisor;                break; 
    default:
      return { value: 0, constant: 0, statId: null, layer: 'displayOnly',
               multiplier: 1, isDisplayOnly: true, source };
  }

  return {
    value,
    constant,
    statId:        resolved.statId,
    layer:         resolved.layer,
    stats:         resolved.stats,
    multiplier:    resolved.multiplier != null ? resolved.multiplier : 1,
    isDisplayOnly: !!base.isDisplayOnly || resolved.layer === 'displayOnly',
    source,
    displayValue:  value + constant,
  };
}

function computeLvLinkedValue(base, slot, LvTemp) {
  let divisor = 1, mainValue = 0;
  if (slot && Array.isArray(slot.vals) && slot.vals.length >= 6) {
    const v5 = Number(slot.vals[5]);
    const v4 = Number(slot.vals[4]);
    if (Number.isFinite(v5) && v5 > 0) divisor = v5;
    if (Number.isFinite(v4)) mainValue = v4;
  } else {
    if (base.valueDomain1) {
      const mn = Number(base.valueDomain1.min);
      if (Number.isFinite(mn)) mainValue = mn;
    }
    if (base.valueDomain2) {
      const mn = Number(base.valueDomain2.min);
      if (Number.isFinite(mn) && mn > 0) divisor = mn;
    }
  }
  if (mainValue === 0) return 0;
  return Math.floor((LvTemp || 0) / Math.max(1, divisor)) * mainValue;
}

export function applyOpToSTTemp(STTemp, calc, item) {
  if (!calc || calc.isDisplayOnly) return;
  
  if (calc.source === 'item.base' && calc.statId === 'defFlat' && Number.isFinite(item?.combat?.def)) return;

  if (Array.isArray(calc.axisResults) && calc.axisResults.length) {
    for (const a of calc.axisResults) {
      if (a.statId == null) continue;
      let l = a.layer || 'sum';
      if (item && item.part === 13) {
        if (l === 'sum')      l = 'consumableMax';
        if (l === 'lvLinked') l = 'consumableLvMax';
      }
      accumulate(STTemp, l, a.statId, numOrZero(a.value));
    }
    return;
  }

  let layer = calc.layer;
  
  if (item && item.part === 13) {
    if (layer === 'sum')      layer = 'consumableMax';
    if (layer === 'lvLinked') layer = 'consumableLvMax';
  }

  const v = (calc.value + calc.constant) * (calc.multiplier || 1);

  if (layer === 'sumAll' && Array.isArray(calc.stats)) {
    for (const sid of calc.stats) accumulate(STTemp, 'sum', sid, v);
    recordSharedAbsorption(STTemp, calc.stats, v);
    return;
  }

  if (calc.statId == null) return;
  if (calc.statId === 'allStatusResist' && calc.source === 'ui.op') {
    for (const key of NATIVE_BASE_STATS[78].stats) accumulate(STTemp,layer,key,v);
  }
  if (calc.statId === 'attrMagicWeaken') {
    for (const attr of ['Fire','Water','Wind','Earth','Light','Dark']) {
      accumulate(STTemp, layer, 'attr' + attr + 'Weaken', v);
    }
  }
  accumulate(STTemp, layer, calc.statId, v);
}

function accumulate(STTemp, layer, statId, v) {
  const agg = getLayerAggregation(layer, statId);
  if (agg === 'skip') return;
  if (!STTemp[layer]) STTemp[layer] = Object.create(null);
  const cur = STTemp[layer][statId];
  if (agg === 'max') {
    STTemp[layer][statId] = (cur == null) ? v : Math.max(cur, v);
  } else {
    STTemp[layer][statId] = (cur || 0) + v;
  }
}

export function aggregateAllOpsForItem(STTemp, inv, item, LvTemp, character) {
  const part = resolveItemPart(item);
  if (part != null && part !== 0 && part !== 13 && item.combat && inv.equippedSlot !== 'weapon') {
    if (item.combat.atkMin) accumulate(STTemp, 'sum', 'atkMinFlat', item.combat.atkMin);
    if (item.combat.atkMax) accumulate(STTemp, 'sum', 'atkMaxFlat', item.combat.atkMax);
  }
  const enhanceOps = [];
  
  const localStatTotals = Object.create(null);

  for (const { op, source } of iterateAllOps(inv, item)) {
    if (source === 'item.option' && ITEM_CONVERSIONS[op.opId]) {
      const [step,amount,cap] = op.vals || [];
      if ([step,amount,cap].every(n => Number.isFinite(n) && n > 0)) {
        (STTemp.itemConversions ??= []).push({id:op.opId,step,amount,cap});
      }
      continue;
    }
    if (source === 'item.option' && op.opId === 939 && BRAVE_HUNTER_ITEM_IDS.has(item.id)) {
      const [requiredCritDamage, bonusPerStep, bonusCap] = op.vals || [];
      if ([requiredCritDamage, bonusPerStep, bonusCap].every(value => Number.isFinite(value) && value > 0)) {
        
        STTemp.braveHunterConversion = { requiredCritDamage, bonusPerStep, bonusCap };
      }
      continue;
    }
    
    let enhance = null;
    const enhanceId = op.familyId ?? (source === 'item.option' ? op.opId : null);
    if (source !== 'item.base' && enhanceId != null) {
      const family = OpPrefix.getFamily(enhanceId);
      if (family && family.enhance && family.enhance.targetStat) {
        enhance = family.enhance;
      }
    }
    if (enhance) {
      const percent = op.value ?? op.vals?.[0];
      if (!Number.isInteger(percent) || percent < (source === 'item.option' ? 1 : 40) || percent > 50) throw Error('増強オプションの値が範囲外です');
      enhanceOps.push({ enhance, percent, familyId: enhanceId });
      continue;  
    }

    const calc = calcOpValue(op, inv, source, LvTemp, character);
    applyOpToSTTemp(STTemp, calc, item);

    if (source === 'item.option' || source === 'ui.op') {
      const id = op.familyId ?? op.opId;
      if (id >= 44 && id <= 49 && !calc.isDisplayOnly) {
        const key = 'weaponAttr' + ELEMENTS[id-44];
        const high = source === 'item.option' ? op.vals?.[1] : op.revisions?.[1];
        if (Number.isFinite(high) && high >= calc.value) {
          accumulate(STTemp,'sum',key+'Min',calc.value);
          accumulate(STTemp,'sum',key+'Max',high);
        }
      }
    }
    if (source === 'ui.op' && calc && !calc.isDisplayOnly) {
      const v = (numOrZero(calc.value) + numOrZero(calc.constant)) * (calc.multiplier || 1);
      if (Array.isArray(calc.axisResults) && calc.axisResults.length) {
        for (const a of calc.axisResults) {
          if (a.statId) localStatTotals[a.statId] = (localStatTotals[a.statId] || 0) + numOrZero(a.value);
        }
      } else if (Array.isArray(calc.stats) && calc.layer === 'sumAll') {
        for (const sid of calc.stats) localStatTotals[sid] = (localStatTotals[sid] || 0) + v;
      } else if (calc.statId) {
        localStatTotals[calc.statId] = (localStatTotals[calc.statId] || 0) + v;
      }
    }
  }

  
  for (const { enhance, percent, familyId } of enhanceOps) {

    const target = ({886:'physDamagePercent',887:'defPercent',888:'hpPercent',889:'cpPercent'})[familyId] || enhance.targetStat;
    const sum    = numOrZero(localStatTotals[target]);
    const v      = Math.floor(sum * percent / 100);
    if (v === 0) continue;
    if (!STTemp.sum) STTemp.sum = Object.create(null);
    STTemp.sum[target] = (STTemp.sum[target] || 0) + v;
  }
}

function numOrZero(v) {
  if (v == null || Number.isNaN(Number(v))) return 0;
  return Number(v);
}
