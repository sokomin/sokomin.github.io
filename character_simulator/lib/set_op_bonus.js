

export const SET_OP_DEFS = [
  { rowId: 883, name: '[圧倒的な]', grade: 'rare',
    summary: 'ダブルクリティカルダメージ +3% / +10% / +25%',
    tiers: [
      { count: 3, effects: [{ statId: 'doubleCritDamage', value: 3 }] },
      { count: 6, effects: [{ statId: 'doubleCritDamage', value: 10 }] },
      { count: 9, effects: [{ statId: 'doubleCritDamage', value: 25 }] },
    ],
  },
  { rowId: 884, name: '[強打の]', grade: 'rare',
    summary: '強打ダメ +10/25/100% (9 段で強打確率+10%)',
    tiers: [
      { count: 3, effects: [
        { statId: 'physStrongDamage', value: 10 },
        { statId: 'magicStrongDamage', value: 10 },
      ]},
      { count: 6, effects: [
        { statId: 'physStrongDamage', value: 25 },
        { statId: 'magicStrongDamage', value: 25 },
      ]},
      { count: 9, effects: [
        { statId: 'physStrongDamage', value: 100 },
        { statId: 'magicStrongDamage', value: 100 },
        { statId: 'physStrongRate',    value: 10 },
        { statId: 'magicStrongRate',   value: 10 },
      ]},
    ],
  },
  { rowId: 885, name: '[熱狂的な]', grade: 'rare',
    summary: '最後に与えられた恩寵ダメ分だけ物理限界ダメージ増加 (max +300/1000/3000)',
    tiers: [
      { count: 3, effects: [{ statId: 'gracePhysicalCapMax', value: 300 }] },
      { count: 6, effects: [{ statId: 'gracePhysicalCapMax', value: 1000 }] },
      { count: 9, effects: [{ statId: 'gracePhysicalCapMax', value: 3000 }] },
    ],
  },
  { rowId: 886, name: '[崩しの]', grade: 'rare',
    summary: 'ターゲット全属性抵抗 -10/30/100%',
    tiers: [
      { count: 3, effects: [{ stats: ['attrFireWeaken','attrWaterWeaken','attrWindWeaken','attrEarthWeaken','attrLightWeaken','attrDarkWeaken'], value: 10 }] },
      { count: 6, effects: [{ stats: ['attrFireWeaken','attrWaterWeaken','attrWindWeaken','attrEarthWeaken','attrLightWeaken','attrDarkWeaken'], value: 30 }] },
      { count: 9, effects: [{ stats: ['attrFireWeaken','attrWaterWeaken','attrWindWeaken','attrEarthWeaken','attrLightWeaken','attrDarkWeaken'], value: 100 }] },
    ],
  },
  { rowId: 887, name: '[超越の]', grade: 'rare',
    summary: '魔法ダメージ増加限界値 +7/25/75%',
    tiers: [
      { count: 3, effects: [{ statId: 'magicEnhanceCapBonus', value: 7 }] },
      { count: 6, effects: [{ statId: 'magicEnhanceCapBonus', value: 25 }] },
      { count: 9, effects: [{ statId: 'magicEnhanceCapBonus', value: 75 }] },
    ],
  },
  { rowId: 888, name: '[巧みな]', grade: 'rare',
    summary: '魔法精度 +3/10/30% (閾値 2/4/6)',
    tiers: [
      { count: 2, effects: [{ statId: 'magicAccuracy', value: 3 }] },
      { count: 4, effects: [{ statId: 'magicAccuracy', value: 10 }] },
      { count: 6, effects: [{ statId: 'magicAccuracy', value: 30 }] },
    ],
  },
  { rowId: 889, name: '[庇護の]', grade: 'rare',
    summary: '(召喚獣/ペット) 被ダメ -10/20/70%',
    tiers: [
      { count: 3, effects: [{ statId: 'petDamageReduction', value: 10 }] },
      { count: 6, effects: [{ statId: 'petDamageReduction', value: 20 }] },
      { count: 9, effects: [{ statId: 'petDamageReduction', value: 70 }] },
    ],
  },
  { rowId: 890, name: '[交感の]', grade: 'rare',
    summary: '(召喚獣/ペット) 全ステ +100/500/2000',
    tiers: [
      { count: 3, effects: [{ statId: 'summonStat', value: 100  }] },
      { count: 6, effects: [{ statId: 'summonStat', value: 500  }] },
      { count: 9, effects: [{ statId: 'summonStat', value: 2000 }] },
    ],
  },
  { rowId: 891, name: '[指揮の]', grade: 'rare',
    summary: '(召喚獣/ペット) 魔法精度 +3/10/30% (閾値 2/4/6)',
    tiers: [
      { count: 2, effects: [{ statId: 'petMagicAccuracy', value: 3 }] },
      { count: 4, effects: [{ statId: 'petMagicAccuracy', value: 10 }] },
      { count: 6, effects: [{ statId: 'petMagicAccuracy', value: 30 }] },
    ],
  },
  { rowId: 892, name: '[抵抗の]', grade: 'rare',
    summary: '魔法抵抗 +10/50/150% (6 段で魔法ダメ吸収 +10%)',
    tiers: [
      { count: 2, effects: [{ statId: 'attrMagicResist', value: 10  }] },
      { count: 4, effects: [{ statId: 'attrMagicResist', value: 50  }] },
      { count: 6, effects: [
        { statId: 'attrMagicResist', value: 150 },
        { statId: 'attrMagicAbsorb', value: 10  },
      ]},
    ],
  },
  { rowId: 893, name: '[鈍感の]', grade: 'rare',
    summary: '物理属性ダメージ +3/10/20% 吸収',
    tiers: [
      { count: 3, effects: [{ statId: 'physicalAbsorb', value: 3 }] },
      { count: 6, effects: [{ statId: 'physicalAbsorb', value: 10 }] },
      { count: 9, effects: [{ statId: 'physicalAbsorb', value: 20 }] },
    ],
  },
  { rowId: 894, name: '[再生の]', grade: 'rare',
    summary: 'HP 即回復 +100/300/1000/秒 (PVP 時 1/10)',
    tiers: [
      { count: 2, effects: [{ statId: 'hpRegen', value: 100  }] },
      { count: 4, effects: [{ statId: 'hpRegen', value: 300  }] },
      { count: 6, effects: [{ statId: 'hpRegen', value: 1000 }] },
    ],
  },
  { rowId: 895, name: '[克服の]', grade: 'rare',
    summary: '全状態異常最終抵抗 +5/50% (閾値 3/6)',
    tiers: [
      { count: 3, effects: [{ statId: 'allStatusResist', value: 5  }] },
      { count: 6, effects: [{ statId: 'allStatusResist', value: 50 }] },
    ],
  },

  { rowId: 896, name: '[狂暴の]', grade: 'general',
    summary: '物理致命打確率 +10/20/50%',
    tiers: [
      { count: 2, effects: [{ statId: 'physCritRate', value: 10 }] },
      { count: 4, effects: [{ statId: 'physCritRate', value: 20 }] },
      { count: 6, effects: [{ statId: 'physCritRate', value: 50 }] },
    ],
  },
  { rowId: 897, name: '[節制の]', grade: 'general',
    summary: '物理致命打無効 + 物理ダメ +200/1000% (閾値 3/6)',
    tiers: [
      { count: 3, effects: [{ statId: 'physDamagePercent', value: 200 }, { statId: 'disablePhysCrit', value: 1 }] },
      { count: 6, effects: [{ statId: 'physDamagePercent', value: 1000 }, { statId: 'disablePhysCrit', value: 1 }] },
    ],
  },
  { rowId: 898, name: '[極意の]', grade: 'general',
    summary: '全属性ダメ +30/100%, 自己全属性抵抗 -100% (閾値 3/6)',
    tiers: [
      { count: 3, effects: [
        { stats: ['attrFire','attrWater','attrWind','attrEarth','attrLight','attrDark'], value: 30 },
        { statId: 'setSelfAttrResistPenalty', value: 100 },
      ]},
      { count: 6, effects: [
        { stats: ['attrFire','attrWater','attrWind','attrEarth','attrLight','attrDark'], value: 100 },
        { statId: 'setSelfAttrResistPenalty', value: 100 },
      ]},
    ],
  },
  { rowId: 899, name: '[渇きの]', grade: 'general',
    summary: 'CP 比率低いほど 魔法ダメ +Max 30/100% (閾値 3/6)',
    tiers: [
      { count: 3, effects: [{ statId: 'setThirstMaxPercent', value: 30 }] },
      { count: 6, effects: [{ statId: 'setThirstMaxPercent', value: 100 }] },
    ],
  },
  { rowId: 900, name: '[信義の]', grade: 'general',
    summary: 'テイム成功確率 +10/30/100%',
    tiers: [
      { count: 2, effects: [{ statId: 'tameSuccessBonus', value: 10 }] },
      { count: 4, effects: [{ statId: 'tameSuccessBonus', value: 30 }] },
      { count: 6, effects: [{ statId: 'tameSuccessBonus', value: 100 }] },
    ],
  },
  { rowId: 901, name: '[耐性の]', grade: 'general',
    summary: '被出血・毒ダメ -10/30% (閾値 3/6)',
    tiers: [
      { count: 3, effects: [
        { statId: 'poisonBleedReduction', value: 10 },
      ]},
      { count: 6, effects: [
        { statId: 'poisonBleedReduction', value: 30 },
      ]},
    ],
  },
  { rowId: 902, name: '[恩寵の]', grade: 'general',
    summary: '恩寵持続 +30/100%, 4 段で 恩寵ダメ +100% (閾値 2/4)',
    tiers: [
      { count: 2, effects: [{ statId: 'graceDurationBonus', value: 30 }] },
      { count: 4, effects: [
        { statId: 'graceDurationBonus', value: 100 },
        { statId: 'graceDamageBonus', value: 100 },
      ]},
    ],
  },
  { rowId: 903, name: '[武装の]', grade: 'general',
    summary: '最大 HP を 3000/12000/40000 に固定',
    tiers: [
      { count: 2, effects: [{ statId: 'setHpFixed', value: 3000 }] },
      { count: 4, effects: [{ statId: 'setHpFixed', value: 12000 }] },
      { count: 6, effects: [{ statId: 'setHpFixed', value: 40000 }] },
    ],
  },
  { rowId: 904, name: '[迅速の]', grade: 'general',
    summary: '移動速度 +50/100% (6 段で移動低下抵抗 +100%)',
    tiers: [
      { count: 3, effects: [{ statId: 'mvspd', value: 50  }] },
      { count: 6, effects: [
        { statId: 'mvspd', value: 100 },
        { statId: 'movementImpairmentResist', value: 100 },
      ]},
    ],
  },
  { rowId: 905, name: '[次元の]', grade: 'general',
    summary: 'PT ボスモンスター与ダメ +20/100% (閾値 3/6)',
    tiers: [
      { count: 3, effects: [{ statId: 'vsBossDamage', value: 20  }] },
      { count: 6, effects: [{ statId: 'vsBossDamage', value: 100 }] },
    ],
  },
];

const SET_OP_BY_ROW_ID = Object.fromEntries(SET_OP_DEFS.map((d) => [d.rowId, d]));
const SET_OP_BY_NAME   = Object.fromEntries(SET_OP_DEFS.map((d) => [d.name, d]));

export function getSetOpDef(rowId) {
  if (rowId == null) return null;
  return SET_OP_BY_ROW_ID[Number(rowId)] || null;
}

export function rowIdForSetOpName(name) {
  if (!name) return null;
  const d = SET_OP_BY_NAME[String(name)];
  return d ? d.rowId : null;
}

const SET_TARGETS = {
  summonStat: ['petAllStat'],
  attrMagicResist: ['attrFireResist', 'attrWaterResist', 'attrWindResist', 'attrEarthResist', 'attrLightResist', 'attrDarkResist'],
  hpRegen: ['setRecoveryPerSecond'],
  allStatusResist: ['finalStatusResist'],
};

function resolveSetOpRowId(op) {
  if (!op) return null;
  if (op.familyId != null && Number(op.familyId) !== 857) return null;
  if (op.rowId != null) {
    const rid = Number(op.rowId);
    if (SET_OP_BY_ROW_ID[rid]) return rid;
  }
  if (Number(op.familyId) !== 857) return null;
  if (op.name) {
    const d = SET_OP_BY_NAME[String(op.name)];
    if (d) return d.rowId;
  }
  return null;
}

export function countSetOpsEquipped(equippedItems, { includeInactive = false } = {}) {
  const counts = new Map();
  for (const entry of equippedItems) {
    const inv = entry && entry.inv;
    if (!inv || !inv.equippedSlot || (!includeInactive && inv.canEquip === false)) continue;
    if (Array.isArray(inv.ops)) {
      for (const op of inv.ops) {
        if (!op) continue;
        const rid = resolveSetOpRowId(op);
        if (rid == null) continue;
        counts.set(rid, (counts.get(rid) || 0) + 1);
      }
    }
  }
  return counts;
}

export function applySetOpsToSTTemp(STTemp, counts) {
  if (!counts || counts.size === 0) return;
  for (const [rowId, count] of counts) {
    const def = SET_OP_BY_ROW_ID[rowId];
    if (!def) continue;
    let chosen = null;
    for (const tier of def.tiers) {
      if (count >= tier.count) chosen = tier;
    }
    if (!chosen) continue;
    for (const eff of chosen.effects) {
      if (eff.displayOnly) continue;
      const v = Number(eff.value) || 0;
      if (v === 0) continue;
      const targets = eff.stats?.length ? eff.stats : [eff.statId, ...(SET_TARGETS[eff.statId] || [])];
      for (const sid of targets) {
        if (!STTemp.setBonus) STTemp.setBonus = Object.create(null);
        STTemp.setBonus[sid] = (STTemp.setBonus[sid] || 0) + v;
      }
    }
  }
}

export function summarizeActiveSetOps(counts) {
  const out = [];
  if (!counts) return out;
  for (const [rowId, count] of counts) {
    const def = SET_OP_BY_ROW_ID[rowId];
    if (!def) continue;
    let active = null, next = null;
    for (const tier of def.tiers) {
      if (count >= tier.count) active = tier;
      else if (next == null) next = tier;
    }
    out.push({ def, count, activeTier: active, nextTier: next });
  }
  out.sort((a, b) => (b.count - a.count) || a.def.name.localeCompare(b.def.name));
  return out;
}

export function magicHitChancePercent(evasion, accuracy, charisma) {
  const values = [evasion, accuracy, charisma].map(Number);
  if (!values.every(Number.isFinite)) throw new RangeError('命中条件に数値を入力してください。');
  const [e, a, c] = values;
  return Math.max(0, Math.min(100, (100 - e) * (1 + a / 100) * (1 + c / 2000)));
}

export function thirstMagicBonusPercent(maxEffect, currentCp, maxCp) {
  const [effect, current, max] = [maxEffect, currentCp, maxCp].map(Number);
  if (!Number.isFinite(effect) || effect < 0) throw new RangeError('魔法ダメージ補正が不正です。');
  if (effect === 0) return 0;
  if (![current, max].every(Number.isFinite) || max <= 0 || current < 0 || current > max) {
    throw new RangeError('CPは最大CPを正数、現在CPを0〜最大CPにしてください。');
  }
  return effect * (1 - current / max);
}
