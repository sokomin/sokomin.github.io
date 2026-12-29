

const characterEffects = new Map(Object.entries({
  魔法の精度: 'magicAccuracy',
  魔法回避率: 'magicEvasion',
  魔法回避率増加: 'magicEvasion',
  スキルクールタイム減少: 'skillCooldownReduce',
  純粋力増加: 'pureStatPercentStr',
  純粋健康増加: 'pureStatPercentCon',
  純粋知識増加: 'pureStatPercentInt',
  純粋カリスマ増加: 'pureStatPercentChs',
  全ての属性ダメージ: ['attrFire','attrWater','attrWind','attrEarth','attrLight','attrDark'],
  全てのステータス増加: ['str','agi','con','int','wiz','chs','luc'],
}));

const petEffects = new Map(Object.entries({
  物理ダメージ: 'petPhysDamage',
  魔法攻撃力: 'petMagicAtk',
  攻撃速度: 'petAtkSpeed',
  命中率: 'petHit',
  魔法の精度: 'petMagicAccuracy',
  物理クリティカル発動確率: 'petPhysCritRate',
  魔法致命打発動確率: 'petMagicCritRate',
  物理強打: 'petPhysStrongRate',
  魔法強打: 'petMagicStrongRate',
  物理クリティカルダメージ: 'petPhysCritDamage',
  物理ダブルクリティカルダメージ増加: 'petDoubleCritDamage',
  全ての属性ダメージ: 'petAttrAllBonus',
  力ステータス: 'petStr', 敏捷ステータス: 'petAgi', 健康ステータス: 'petCon',
  知識ステータス: 'petInt', 知恵ステータス: 'petWiz', カリスマステータス: 'petChs',
  純粋力増加: 'petPureStatPercentStr', 純粋健康増加: 'petPureStatPercentCon',
  純粋知識増加: 'petPureStatPercentInt', 純粋カリスマ増加: 'petPureStatPercentChs',
  防御力: 'petDefFlat', '防御力(%)': 'petDefPercent',
  最大体力: 'petHpFlat', 最大HP: 'petMaxHp',
  火属性抵抗: 'petAttrFireResist', 水属性抵抗: 'petAttrWaterResist',
  風属性抵抗: 'petAttrWindResist', 大地属性抵抗: 'petAttrEarthResist',
  光属性抵抗: 'petAttrLightResist', 闇属性抵抗: 'petAttrDarkResist',
  物理回避率: 'petEva', 物理回避率増加: 'petEva',
  魔法回避率: 'petMagicEvasion', 魔法回避率増加: 'petMagicEvasion',
  物理クリティカル抵抗: 'petPhysCritResist',
  魔法致命打抵抗: 'petMagicCritResist',
  物理攻撃決定打抵抗: 'petPhysCrushingResist',
  クリティカルダメージ減少: 'petPhysCritDamageReduce',
  '被ダメージ時、クリティカルダメージ減少': 'petPhysCritDamageReduce',
  '被ダメージ時、物理ダブルクリティカルダメージ減少': 'petDoubleCritDamageReduce',
  異常状態抵抗: 'petStatusResist', 呪い抵抗: 'petCurseResist',
  能力値低下状態抵抗: 'petStatDownResist', ノックバック抵抗: 'petKnockbackResist',
}));

function targets(slot) {
  const name = String(slot.seirenName || slot.name || '').normalize('NFKC').replace(/\s/g, '');
  
  if (name === 'アンデット・悪魔型物理ダメージ増加') return ['vsUndeadPhys','vsDemonPhys'];
  if (name === '動物・神獣型物理ダメージ増加') return ['vsAnimalPhys','vsDeityPhys'];
  if (name === '人間型からの物理攻撃ダメージ減少') return 'vsHumanoidPhysReceived';
  if (name === '人間型からの魔法攻撃ダメージ減少') return 'vsHumanoidMagicReceived';
  if (slot.familyId != null && slot.familyId >= 0) return;

  const kind = /^(物理|魔法)攻撃ダメージ減少$/.exec(name);
  if (kind) {
    const group = /^ent:([12]):nm:[12]:tier:/.exec(slot.seirenSel)?.[1];
    if (!group) return;
    const races = group === '1' ? ['Undead','Demon'] : ['Animal','Beast'];
    return races.map(race => 'vs' + race + (kind[1] === '物理' ? 'Phys' : 'Magic') + 'Received');
  }
  const label = name.replace(/^\((召喚獣[・、]ペット|ペット・召喚獣)\)/, '');
  const effects = label === name ? characterEffects : petEffects;
  return effects.get(label) ?? effects.get(label.replace(/\([+%]\)$/, ''));
}

export function resolveSeirenEffect(slot) {
  const target = targets(slot);
  if (!target) return slot;
  return Array.isArray(target) ? { stats: target, value: slot.value } : { statId: target, value: slot.value };
}
