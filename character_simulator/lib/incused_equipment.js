import { newSTTemp } from './sttemp.js';
import { calcOpValue, applyOpToSTTemp } from './op_calc.js';
import { recordSharedAbsorption } from './absorption.js';

const RESISTS = ['attrFireResist', 'attrWaterResist', 'attrWindResist', 'attrEarthResist', 'attrLightResist', 'attrDarkResist'];
const IncusedRing = (() => {

  const levels = [
    [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 50],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 6, 6, 6, 6, 6, 8, 8, 8, 8, 8, 10],
    [15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47, 49, 51, 53, 55, 57, 59, 61, 63, 65, 67, 69, 71, 75],
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
    [-15, -14, -13, -12, -11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5],
    [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30],
    [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 34, 38, 42, 46, 50, 55, 60, 65, 70, 75, 82, 89, 96, 103, 110, 118, 126, 134, 142, 150],
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 38, 41, 44, 47, 50],
    [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10],
    [1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40],
    [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
  ];
  function eventRing(label, effects) {
    const line = lv => effects.map(([, name, values, unit = '']) => {
      const v = values[lv - 1];
      return name + (v >= 0 ? ' +' : ' ') + v + unit;
    }).join(' / ');
    return { label, variableLine: line, desc: line, stats: lv =>
      effects.flatMap(([target, , values]) => [target].flat().map(stat => ({stat, v: values[lv - 1]}))) };
  }
  function wish(name, stat, title) {
    const line = lv => title + ' +' + lv * 3;
    return { label: '願いの指輪[' + name + ']', variableLine: line, desc: line, stats: lv => [{stat, v: lv * 3}] };
  }
  function chanceRing(name, prefix, chance, amount, describe) {
    const expected = lv => chance(lv) * amount(lv) / 100;
    const line = lv => chance(lv) + '%の確率で' + describe(amount(lv))
      + (prefix === 'ringFire' ? '（追加期待値 ' + expected(lv) : '（平均軽減率 ' + expected(lv) + '%') + '）';
    return { label: '希望の指輪[' + name + ']', variableLine: line, desc: line, stats: lv => [
      {stat: prefix + 'Chance', v: chance(lv)},
      {stat: prefix + 'Amount', v: amount(lv)},
      {stat: prefix + 'Expected', v: expected(lv)},
    ] };
  }

  const DEFS = {
    4497: chanceRing('ファイア', 'ringFire', lv => lv, lv => 200 * lv + 100, v => '火ダメージ +' + v),
    4532: chanceRing('シールド', 'ringShield', lv => lv / 2 + 1, lv => lv + 20, v => '被ダメージ ' + v + '%減少'),
    4842: wish('ヘラクレス', 'str', '力'),
    4843: wish('フォーチュン', 'luc', '運'),
    4844: wish('ウィズダム', 'int', '知識'),
    4845: wish('タフ', 'con', '健康'),
    11492: eventRing('16th Anniversaryリング', [
      ['str', '力', levels[0]],
      ['int', '知識', levels[0]],
      ['con', '健康', levels[0]],
      ['luc', '運', levels[0]],
      ['skillLv', 'スキル', levels[1]],
      ['hpPercent', '最大HP', levels[2], '%'],
    ]),
    11804: eventRing('17th Anniversaryリング', [
      ['wiz', '知恵', levels[3]],
      ['agi', '敏捷', levels[3]],
      ['chs', 'カリスマ', levels[0]],
      ['atkspd', '攻撃速度', levels[4], '%'],
      ['skillLv', 'スキル', levels[1]],
      ['hpPercent', '最大HP', levels[2], '%'],
    ]),
    11835: eventRing('真冬のリング', [
      ['atkspd', '攻撃速度', levels[5], '%'],
      [RESISTS, '全属性抵抗', levels[6], '%'],
      ['mvspd', '移動速度', levels[5], '%'],
    ]),
    12248: eventRing('19周年指輪[攻撃]', [
      ['attrMagic', '魔法攻撃力', levels[7], '%'],
      ['mvspd', '移動速度', levels[4], '%'],
      ['physDamagePercent', '物理攻撃力', levels[8], '%'],
      ['petPhysDamage', '同伴者物理攻撃力', levels[9], '%'],
    ]),
    12249: eventRing('19周年指輪[守護]', [
      [RESISTS, '全属性抵抗', levels[10], '%'],
      ['mvspd', '移動速度', levels[4], '%'],
      ['defPercent', '防御力', levels[11], '%'],
      ['hpPercent', '最大HP', levels[12], '%'],
    ]),
    12250: eventRing('19周年指輪[特化]', [
      ['mvspd', '移動速度', levels[4], '%'],
      ['magicCritRate', '魔法致命打', levels[1], '%'],
      ['enemyPhysCritResistReduce', '敵の致命打抵抗低下', levels[1], '%'],
      ['petMagicCritRate', '同伴者魔法致命打', levels[1], '%'],
      ['petEnemyCritResistReduce', '同伴者の敵致命打抵抗低下', levels[1], '%'],
    ]),
    12922: eventRing('18th Anniversaryリング', [
      ['str', '力', levels[3]],
      ['int', '知識', levels[3]],
      ['con', '健康', levels[0]],
      ['atkspd', '攻撃速度', levels[4], '%'],
      ['skillLv', 'スキル', levels[1]],
      ['hpPercent', '最大HP', levels[2], '%'],
    ]),
    4533: {
      stats: lv => [{stat: 'ringChargeCp', v: lv * 3}],
      label: '記憶の指輪[チャージ]',
      variableLine: (lv) => `[7~5]秒ごとにCPを ${lv * 3} 回復`,
      desc: (lv) => `[7~5]秒ごとにCPを ${lv * 3} 回復 (active)\n魔法抵抗 +15% / 異常抵抗 +25% (固定)`,
    },
    4534: {
      stats: lv => [{stat: 'ringTrapLv', v: lv}],
      label: '記憶の指輪[トラップ]',
      variableLine: (lv) => `レベル ${lv} のヘルプリズン使用 (60s CT)`,
      desc: (lv) => `レベル ${lv} のヘルプリズン使用 (60s CT, active)\n魔法抵抗 +15% / 異常抵抗 +25% (固定)`,
    },
    4535: {
      label: '記憶の指輪[プログレス]',
      stats: (lv) => {
        const v = lv * 2 + 10;
        return [
          { stat: 'str', v }, { stat: 'agi', v }, { stat: 'con', v },
          { stat: 'int', v }, { stat: 'wiz', v }, { stat: 'chs', v }, { stat: 'luc', v },
        ];
      },
      variableLine: (lv) => `すべてのステータス +${lv * 2 + 10}`,
      desc: (lv) => `全ステ +${lv * 2 + 10}\n魔法抵抗 +15% / 異常抵抗 +25% (固定)`,
    },
    4536: {
      stats: lv => [{stat: 'ringTransformLv', v: lv * 10}, {stat: 'ringTransformMinutes', v: lv + 1}],
      label: '記憶の指輪[トランスフォーム]',
      variableLine: (lv) => `レベル ${lv * 10} のファミリアに ${lv + 1} 分間変身`,
      desc: (lv) => `ファミリア Lv ${lv * 10} / 変身時間 ${lv + 1}分 (active)\n魔法抵抗 +15% / 異常抵抗 +25% (固定)`,
    },
    4537: {
      label: '思い出の指輪[エクスペリエンス]',
      stats: (lv) => [{ stat: 'expBonus', v: lv + 5 }],
      variableLine: (lv) => `獲得経験値が +${lv + 5}% 増加`,
      desc: (lv) => `経験値 +${lv + 5}%\nスキルレベル +3 (固定)`,
    },
    4538: {
      stats: lv => [{stat: 'ringSoulGuardSeconds', v: lv / 3 + 2}],
      label: '思い出の指輪[ソウルガード]',
      variableLine: (lv) => `${(lv / 3 + 2).toFixed(2)}秒間 パーティ無敵 (300s CT)`,
      desc: (lv) => `無敵 ${(lv / 3 + 2).toFixed(2)}秒 (300s CT, active)\nスキルレベル +3 (固定)`,
    },
    4539: {
      stats: lv => [{stat: 'ringBerserkerPercent', v: lv * 2 + 10}],
      label: '思い出の指輪[バーサーカー]',
      variableLine: (lv) => `使用時、攻撃力 +${lv * 2 + 10}% 増加 (1200s CT)`,
      desc: (lv) => `攻撃力 +${lv * 2 + 10}% (1200s CT, active)\nスキルレベル +3 (固定)`,
    },
    4540: {
      label: '思い出の指輪[バイタリティー]',
      stats: (lv) => [{ stat: 'hp', v: lv * 50 + 100 }],
      variableLine: (lv) => `最大体力 +${lv * 50 + 100}`,
      desc: (lv) => `最大HP +${lv * 50 + 100}\nスキルレベル +3 (固定)`,
    },
  };

  function isIncusedRingId(id) { return DEFS[Number(id)] != null; }
  function getDef(id) { return DEFS[Number(id)] || null; }
  function clampLv(n) {
    const v = Math.max(1, Math.min(30, Number(n) | 0));
    return Number.isFinite(v) ? v : 1;
  }

  function applyToSTTemp(STTemp, equipped) {
    if (!STTemp || !STTemp.sum || !Array.isArray(equipped)) return;
    for (const { inv } of equipped) {
      if (!inv || !inv.equippedSlot || !inv.canEquip) continue;
      const def = getDef(inv.itemId);
      if (!def || typeof def.stats !== 'function') continue;
      const lv = clampLv(inv.incusedRingLv ?? 1);
      for (const { stat, v } of def.stats(lv)) {
        STTemp.sum[stat] = (STTemp.sum[stat] || 0) + v;
      }
    }
  }

  return { DEFS, isIncusedRingId, getDef, clampLv, applyToSTTemp };
})();

const TrialIncusedRing = (() => {
  const DEFS = {
    8360: { name: '試練のリング[挑戦]', minLv: 1, maxLv: 14, magicResist: 5, expBonus: 0 },
    8367: { name: '試練のリング', minLv: 1, maxLv: 14, magicResist: 5, expBonus: 0 },
    8361: { name: '試練のリング[勇気]', minLv: 15, maxLv: 30, magicResist: 15, expBonus: 5 },
  };

  function clampLv(n) {
    const v = Math.max(1, Math.min(30, Number(n) | 0));
    return Number.isFinite(v) ? v : 1;
  }
  function isTargetId(id) { return DEFS[Number(id)] != null; }
  function getDef(id) { return DEFS[Number(id)] || null; }
  function effectiveLv(id, n) {
    const def = getDef(id);
    const lv = clampLv(n);
    if (!def) return lv;
    return Math.max(def.minLv, Math.min(def.maxLv, lv));
  }
  function effects(id, lv) {
    const def = getDef(id);
    if (!def) return [];
    const l = effectiveLv(id, lv);
    const statValue = l * 3 + 10;
    const out = [
      { label: '力', stats: ['str'], value: statValue },
      { label: '知識', stats: ['int'], value: statValue },
      { label: '魔法抵抗', stats: ['attrMagicResist', ...RESISTS], value: def.magicResist, unit: '%' },
    ];
    if (def.expBonus) out.push({ label: 'モンスター討伐経験値', stats: ['expBonus'], value: def.expBonus, unit: '%' });
    return out;
  }
  function addStat(STTemp, stat, value) {
    if (!stat || value == null || !Number.isFinite(Number(value))) return;
    STTemp.sum[stat] = (STTemp.sum[stat] || 0) + Number(value);
  }
  function subtractLayer(STTemp, layer, stat, value) {
    if (!STTemp[layer] || value == null || !Number.isFinite(Number(value))) return;
    STTemp[layer][stat] = (STTemp[layer][stat] || 0) - Number(value);
  }
  function subtractNativeItemOps(STTemp, inv, item, LvTemp, character) {
    const raw = newSTTemp();
    for (const slot of (item?.opSlots || [])) {
      if (slot.slotKind !== 'base' && slot.slotKind !== 'op') continue;
      const source = slot.slotKind === 'base' ? 'item.base' : 'item.option';
      applyOpToSTTemp(raw, calcOpValue(slot, inv, source, LvTemp || 0, character), item);
    }
    for (const layer of Object.keys(raw)) {
      for (const [stat, value] of Object.entries(raw[layer])) subtractLayer(STTemp, layer, stat, value);
    }
  }
  function applyToSTTemp(STTemp, equipped, LvTemp, character) {
    if (!STTemp || !STTemp.sum || !Array.isArray(equipped)) return;
    for (const { inv, item } of equipped) {
      if (!isTargetId(inv?.itemId) || !inv?.equippedSlot || !inv.canEquip) continue;
      subtractNativeItemOps(STTemp, inv, item, LvTemp, character);
      for (const effect of effects(inv.itemId, inv.incusedRingLv ?? 1)) {
        for (const stat of effect.stats) addStat(STTemp, stat, effect.value);
      }
    }
  }
  function describe(id, lv) {
    const def = getDef(id);
    if (!def) return [];
    const rawLv = clampLv(lv);
    const usedLv = effectiveLv(id, lv);
    const out = [];
    if (rawLv !== usedLv) out.push(`適用刻印レベル ${usedLv} (対応Lv ${def.minLv}~${def.maxLv})`);
    for (const effect of effects(id, lv)) {
      out.push(`${effect.label} ${Number(effect.value) >= 0 ? '+' : ''}${effect.value}${effect.unit || ''}`);
    }
    return out;
  }
  function desc(id, lv) {
    const def = getDef(id);
    if (!def) return '';
    return [`${def.name} [刻印]`, ...describe(id, lv)].join('\n');
  }

  return { DEFS, isTargetId, getDef, clampLv, effectiveLv, applyToSTTemp, describe, desc };
})();

const FateIncusedEquipment = (() => {
  const FOUR_ATTR_RESISTS = ['attrFireResist', 'attrWaterResist', 'attrWindResist', 'attrEarthResist'];
  const def = (name, effects) => ({ name, effects });
  const e = (label, stat, value, unit = '') => {
    const stats = Array.isArray(stat) ? stat : (stat ? [stat] : []);
    return { label, stats, value, unit };
  };
  const note = (label) => e(label, null, null);

  const DEFS = {
    8948: def('ライダーのチョーカー', (l) => [
      e('致命打抵抗', 'physCritResist', l, '%'), e('決定打抵抗', 'criticalResist', l, '%'),
      e('すべての異常系抵抗', 'statusResist', l + 10, '%'), e('ダメージ', 'physDamagePercent', l, '%'),
      e('知恵', 'wiz', l * 5), e('健康', 'con', l * 5), e('スキルレベル', 'skillLv', 3),
      l >= 20 ? e('[怪力] PVP時、攻撃力増加', 'pvpDamage', 10, '%') : null,
    ]),
    8949: def('凛のペンダント', (l) => [
      e('致命打抵抗', 'physCritResist', l, '%'), e('決定打抵抗', 'criticalResist', l, '%'),
      e('即死抵抗', 'instantDeathResist', l, '%'), e('炎、水、風、大地抵抗', FOUR_ATTR_RESISTS, l, '%'),
      e('最大HP', 'hpPercent', l, '%'), e('知恵', 'wiz', l * 5), e('健康', 'con', l * 5),
      l >= 20 ? e('[宝石魔術] 魔法攻撃力', 'attrMagic', 50, '%') : null,
    ]),
    8944: def('ライダーのアイマスク', (l) => [
      e('防御力', 'def', l), e('大地属性抵抗', 'attrEarthResist', l, '%'),
      e('力', 'str', l * 7), e('カリスマ', 'chs', l * 7), e('攻撃速度', 'atkspd', l, '%'), e('移動速度', 'mvspd', l, '%'),
      l >= 20 ? e('[魔眼] ダメージ', 'physDamagePercent', 30, '%') : null,
    ]),
    8945: def('真アサシンの髑髏仮面', (l) => [
      e('防御力', 'def', l), e('敏捷', 'agi', l * 7), e('移動速度', 'mvspd', l, '%'),
      e('致命打発動確率', 'physCritRate', l * 0.5, '%'), note(`ブロッキング速度 +${l * 1.5}%`), e('回避率', 'eva', 10, '%'),
      l >= 20 ? e('[投擲] 命中率', 'hit', 15, '%') : null,
    ]),
    8947: def('バーサーカーのベルト', (l) => [
      e('防御力', 'def', l), note('スタックアイテム +6個'), e('防御力', 'defPercent', l, '%'),
      e('ダメージ', 'physDamagePercent', l, '%'), e('敏捷', 'agi', l * 5),
      l >= 20 ? e('[勇猛] ダメージ', 'physDamagePercent', 50, '%') : null,
    ]),
    8946: def('アーチャーのベルト', (l) => [
      e('防御力', 'def', l), note('スタックアイテム +6個'), e('致命打発動確率', 'physCritRate', l * 0.5, '%'),
      e('回避率', 'eva', l * 0.5, '%'), e('移動速度', 'mvspd', l * 0.5, '%'), e('最大HP', 'hpPercent', l, '%'),
      l >= 20 ? e('[投影魔術] PVP時、防御力増加', 'pvpDefBonus', 10, '%') : null,
    ]),
    8942: def('バーサーカーのブレスレット', (l) => [
      e('防御力', 'def', l), e('炎、水、風、大地抵抗', FOUR_ATTR_RESISTS, l, '%'),
      e('ダメージ', 'physDamagePercent', l * 2, '%'), e('攻撃速度', 'atkspd', l, '%'),
      e('致命打発動確率', 'physCritRate', l * 0.5, '%'), e('力', 'str', l + 20),
      l >= 20 ? note('[十二の試練] 受けるダメージ 50減少') : null,
    ]),
    8943: def('キャスターのグローブ', (l) => [
      e('防御力', 'def', l), e('炎、水、風、大地抵抗', FOUR_ATTR_RESISTS, l, '%'), note(`CP獲得ボーナス +${l}%`),
      e('攻撃速度', 'atkspd', l, '%'), e('移動速度', 'mvspd', l * 0.5, '%'), e('魔法攻撃力', 'attrMagic', l * 0.5, '%'),
      l >= 20 ? e('[高速神言] スキルレベル', 'skillLv', 2) : null,
    ]),
    8940: def('セイバーの甲冑', (l) => [
      e('防御力', 'def', l), e('魔法抵抗', 'attrMagicResist', l, '%'), e('知識', 'int', l * 5), e('カリスマ', 'chs', l * 5),
      e('魔法攻撃力', 'attrMagic', l, '%'), e('スキルレベル', 'skillLv', 3),
      l >= 20 ? e('[直感] 魔法致命打', 'magicCritRate', 7, '%') : null,
    ]),
    8941: def('ランサーの戦闘装束', (l) => [
      e('防御力', 'def', l), e('敏捷', 'agi', l * 5), e('健康', 'con', l * 5),
      e('致命打発動確率', 'physCritRate', l, '%'), e('攻撃速度', 'atkspd', 20, '%'),
      l >= 20 ? e('[矢避けの加護] 回避率', 'eva', 15, '%') : null,
    ]),
    8951: def('セイバーの足鎧', (l) => [
      e('防御力', 'def', l), e('ノックバック抵抗', 'knockbackResist', l * 2, '%'), e('魔法抵抗', 'attrMagicResist', l, '%'),
      e('魔法攻撃力', 'attrMagic', l, '%'), e('移動速度', 'mvspd', l, '%'), e('スキルレベル', 'skillLv', 3),
      l >= 20 ? e('[魔力放出] PVP時、攻撃力増加', 'pvpDamage', 10, '%') : null,
    ]),
    8950: def('アサシンの草履', (l) => [
      e('防御力', 'def', l), e('ノックバック抵抗', 'knockbackResist', l * 2, '%'), e('最大HP', 'hpPercent', l, '%'),
      e('ダメージ', 'physDamagePercent', l * 2, '%'), e('致命打発動確率', 'physCritRate', l * 0.5, '%'), e('命中率', 'hit', 10, '%'),
      l >= 20 ? note('[燕返し] 限界ダメージ無視確率 +3%') : null,
    ]),
  };

  function clampLv(n) {
    const v = Math.max(1, Math.min(30, Number(n) | 0));
    return Number.isFinite(v) ? v : 1;
  }
  function isTargetId(id) { return DEFS[Number(id)] != null; }
  function getDef(id) { return DEFS[Number(id)] || null; }
  function effects(id, lv) {
    const d = getDef(id);
    return d ? d.effects(clampLv(lv)).filter(Boolean) : [];
  }
  function addStat(STTemp, stat, value) {
    if (!stat || value == null || !Number.isFinite(Number(value))) return;
    STTemp.sum[stat] = (STTemp.sum[stat] || 0) + Number(value);
  }
  function subtractLayer(STTemp, layer, stat, value) {
    if (!STTemp[layer] || value == null || !Number.isFinite(Number(value))) return;
    STTemp[layer][stat] = (STTemp[layer][stat] || 0) - Number(value);
  }
  function subtractNativeItemOps(STTemp, inv, item, LvTemp, character) {
    const raw = newSTTemp();
    for (const slot of (item?.opSlots || [])) {
      if (slot.slotKind !== 'base' && slot.slotKind !== 'op') continue;
      const source = slot.slotKind === 'base' ? 'item.base' : 'item.option';
      applyOpToSTTemp(raw, calcOpValue(slot, inv, source, LvTemp || 0, character), item);
    }
    for (const layer of Object.keys(raw)) {
      for (const [stat, value] of Object.entries(raw[layer])) subtractLayer(STTemp, layer, stat, value);
    }
  }
  function applyToSTTemp(STTemp, equipped, LvTemp, character) {
    if (!STTemp || !STTemp.sum || !Array.isArray(equipped)) return;
    for (const { inv, item } of equipped) {
      if (!isTargetId(inv?.itemId) || !inv?.equippedSlot || !inv.canEquip) continue;
      subtractNativeItemOps(STTemp, inv, item, LvTemp, character);
      for (const effect of effects(inv.itemId, inv.incusedRingLv ?? 1)) {
        for (const stat of effect.stats) addStat(STTemp, stat, effect.value);
      }
    }
  }
  function fmtValue(value) {
    if (value == null) return '';
    return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
  }
  function describe(id, lv) {
    const out = [];
    for (const effect of effects(id, lv)) {
      if (effect.value == null) out.push(effect.label);
      else out.push(`${effect.label} ${Number(effect.value) >= 0 ? '+' : ''}${fmtValue(effect.value)}${effect.unit || ''}`);
    }
    return out;
  }
  function desc(id, lv) {
    const d = getDef(id);
    if (!d) return '';
    return [`${d.name} [Fate刻印]`, ...describe(id, lv)].join('\n');
  }

  return { DEFS, isTargetId, getDef, clampLv, applyToSTTemp, describe, desc };
})();

const IncusedEarring = (() => {
  const def = (name, effects) => ({ name, effects });
  const e = (label, stat, value, unit = '') => {
    const stats = Array.isArray(stat) ? stat : (stat ? [stat] : []);
    return { label, stats, value, unit };
  };
  const note = (label) => e(label, null, null);

  const DEFS = {
    8582: def('エムバーイヤリング', (l) => [
      e('すべての状態異常抵抗', 'statusResist', 10 + l, '%'), e('物理ダメージ', 'physDamagePercent', l, '%'),
      e('力', 'str', l * 3), e('物理致命打発動確率', 'physCritRate', l * 0.5, '%'), note('火ダメージ 300～300'),
    ]),
    8583: def('バードサウンド', (l) => [
      e('すべての状態異常抵抗', 'statusResist', 10 + l, '%'), e('魔法ダメージ', 'attrMagic', l, '%'),
      e('知識', 'int', l * 3), e('攻撃速度', 'atkspd', l * 0.5, '%'), e('スキルレベル', 'skillLv', 2),
    ]),
    8584: def('ブラタックボーンイヤリング', (l) => [
      e('すべての状態異常抵抗', 'statusResist', 10 + l, '%'), e('防御力', 'defPercent', l, '%'),
      e('健康', 'con', l * 3), e('最大HP', 'hpPercent', l, '%'), e('回避率', 'eva', 3, '%'),
    ]),
    8585: def('サモンファイヤーバード', (l) => [
      e('すべての状態異常抵抗', 'statusResist', 10 + l, '%'), note(`CP獲得ボーナス +${fmtValue(l * 0.5)}%`),
      e('カリスマ', 'chs', l * 3), e('最大CP', 'cpPercent', l, '%'), e('移動速度', 'mvspd', 5, '%'),
    ]),
    9603: def('インテンスブレス', (l) => [
      e('すべての状態異常抵抗', 'statusResist', 10, '%'), e('攻撃速度', 'atkspd', l * 0.5, '%'),
      e('物理ダメージ', 'physDamagePercent', l, '%'), e('力', 'str', l * 3), e('最大HP', 'hpPercent', l, '%'),
      note('アイテム自動リロード'),
    ]),
    9604: def('ブレイジングジュエル', (l) => [
      e('すべての状態異常抵抗', 'statusResist', 10, '%'), e('決定打抵抗', 'criticalResist', l, '%'),
      e('魔法ダメージ', 'attrMagic', l, '%'), e('知識', 'int', l * 3), e('ノックバック抵抗', 'knockbackResist', l, '%'),
      e('魔法致命打', 'magicCritRate', 5, '%'),
    ]),
  };

  function clampLv(n) {
    const v = Math.max(1, Math.min(30, Number(n) | 0));
    return Number.isFinite(v) ? v : 1;
  }
  function isTargetId(id) { return DEFS[Number(id)] != null; }
  function getDef(id) { return DEFS[Number(id)] || null; }
  function effects(id, lv) {
    const d = getDef(id);
    return d ? d.effects(clampLv(lv)).filter(Boolean) : [];
  }
  function addStat(STTemp, stat, value) {
    if (!stat || value == null || !Number.isFinite(Number(value))) return;
    STTemp.sum[stat] = (STTemp.sum[stat] || 0) + Number(value);
  }
  function subtractLayer(STTemp, layer, stat, value) {
    if (!STTemp[layer] || value == null || !Number.isFinite(Number(value))) return;
    STTemp[layer][stat] = (STTemp[layer][stat] || 0) - Number(value);
  }
  function subtractNativeItemOps(STTemp, inv, item, LvTemp, character) {
    const raw = newSTTemp();
    for (const slot of (item?.opSlots || [])) {
      if (slot.slotKind !== 'base' && slot.slotKind !== 'op') continue;
      const source = slot.slotKind === 'base' ? 'item.base' : 'item.option';
      applyOpToSTTemp(raw, calcOpValue(slot, inv, source, LvTemp || 0, character), item);
    }
    for (const layer of Object.keys(raw)) {
      for (const [stat, value] of Object.entries(raw[layer])) subtractLayer(STTemp, layer, stat, value);
    }
  }
  function applyToSTTemp(STTemp, equipped, LvTemp, character) {
    if (!STTemp || !STTemp.sum || !Array.isArray(equipped)) return;
    for (const { inv, item } of equipped) {
      if (!isTargetId(inv?.itemId) || !inv?.equippedSlot || !inv.canEquip) continue;
      subtractNativeItemOps(STTemp, inv, item, LvTemp, character);
      for (const effect of effects(inv.itemId, inv.incusedRingLv ?? 1)) {
        for (const stat of effect.stats) addStat(STTemp, stat, effect.value);
      }
    }
  }
  function fmtValue(value) {
    if (value == null) return '';
    return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
  }
  function describe(id, lv) {
    const out = [];
    for (const effect of effects(id, lv)) {
      if (effect.value == null) out.push(effect.label);
      else out.push(`${effect.label} ${Number(effect.value) >= 0 ? '+' : ''}${fmtValue(effect.value)}${effect.unit || ''}`);
    }
    return out;
  }
  function desc(id, lv) {
    const d = getDef(id);
    if (!d) return '';
    return [`${d.name} [火鳥刻印]`, ...describe(id, lv)].join('\n');
  }

  return { DEFS, isTargetId, getDef, clampLv, applyToSTTemp, describe, desc };
})();

const SennoKisekiIncusedEquipment = (() => {
  const ALL_STATS = ['str', 'agi', 'con', 'int', 'wiz', 'chs', 'luc'];
  const FOUR_ATTR_RESISTS = ['attrFireResist', 'attrWaterResist', 'attrWindResist', 'attrEarthResist'];
  const def = (name, effects) => ({ name, effects });
  const e = (label, stat, value, unit = '') => {
    const stats = Array.isArray(stat) ? stat : (stat ? [stat] : []);
    return { label, stats, value, unit };
  };
  const note = (label) => e(label, null, null);
  const baseDef = (value) => e('防御力', 'defFlat', value);
  const stack10 = () => note('スタックアイテム +10個');

  function clampLv(n) {
    const v = Math.max(1, Math.min(30, Number(n) | 0));
    return Number.isFinite(v) ? v : 1;
  }
  function span(lv, min, max) {
    const l = clampLv(lv);
    return Math.round(min + (max - min) * ((l - 1) / 29));
  }
  function unlock(lv, max, from = 11) {
    const l = clampLv(lv);
    if (l < from) return null;
    return Math.max(1, Math.round(max * ((l - from + 1) / (30 - from + 1))));
  }
  function unlocked(label, stat, lv, max, unit = '%') {
    const value = unlock(lv, max);
    return value == null ? null : e(label, stat, value, unit);
  }
  function unlockedNote(lv, makeLabel, max) {
    const value = unlock(lv, max);
    return value == null ? null : note(makeLabel(value));
  }
  function perLevel(label, stat, lv, LvTemp, div) {
    if (clampLv(lv) < 21) return null;
    const level = Number(LvTemp);
    if (!Number.isFinite(level)) return note(`${label} +1 / レベル ${div}`);
    return e(label, stat, Math.floor(level / div));
  }

  const DEFS = {
    11464: def('アビスシャドウ', (l) => [
      e('ポーション回復速度', 'potionHeal', 80, '%'), e('全てのステータス', ALL_STATS, span(l, 2, 80)),
      unlocked('移動速度', 'mvspd', l, 16), unlockedNote(l, (v) => `CP獲得ボーナス +${v}%`, 8),
      unlocked('フィールドのステータス低下に対する抵抗', 'fieldStatDownResist', l, 3),
      unlocked('フィールドの属性最大値制限に対する抵抗', 'fieldAttrCapResist', l, 4),
    ]),
    11463: def('グラールロケット', (l) => [
      e('ポーション回復速度', 'potionHeal', 80, '%'), e('全てのステータス', ALL_STATS, span(l, 3, 100)),
      unlocked('移動速度', 'mvspd', l, 20), unlockedNote(l, (v) => `CP獲得ボーナス +${v}%`, 10),
      unlocked('フィールドのステータス低下に対する抵抗', 'fieldStatDownResist', l, 5),
      unlocked('フィールドの属性最大値制限に対する抵抗', 'fieldAttrCapResist', l, 5),
    ]),
    11462: def('パシオンルージュ', (l) => [
      e('物理致命打抵抗', 'physCritResist', 40, '%'), e('決定打抵抗', 'criticalResist', 40, '%'),
      e('物理ダメージ', 'physDamagePercent', span(l, 1, 8), '%'), e('魔法ダメージ', 'attrMagic', span(l, 1, 4), '%'),
      unlocked('HP吸収', 'hpAbsorb', l, 3), unlockedNote(l, (v) => `${v}%の確率で魔法ダメージの 1%をHP吸収`, 4),
      unlocked('最終ダメージ', 'finalDamagePercent', l, 4),
    ]),
    11461: def('覇者のメダリオン', (l) => [
      e('物理致命打抵抗', 'physCritResist', 40, '%'), e('決定打抵抗', 'criticalResist', 40, '%'),
      e('物理ダメージ', 'physDamagePercent', span(l, 1, 10), '%'), e('魔法ダメージ', 'attrMagic', span(l, 1, 5), '%'),
      unlocked('HP吸収', 'hpAbsorb', l, 4), unlockedNote(l, (v) => `${v}%の確率で魔法ダメージの 1%をHP吸収`, 5),
      unlocked('最終ダメージ', 'finalDamagePercent', l, 5),
    ]),
    11454: def('パンツァーゴーグル', (l, LvTemp) => [
      baseDef(30), e('被ダメージ時、物理致命打ダメージ減少', null, span(l, 1, 24), '%'),
      unlocked('物理致命打発動確率', 'physCritRate', l, 8),
      unlockedNote(l, (v) => `武器最小攻撃力 +${v}`, 3), unlockedNote(l, (v) => `武器最大攻撃力 +${v}`, 5),
      perLevel('力', 'str', l, LvTemp, 4),
    ]),
    11453: def('ライトニングゴーグル', (l, LvTemp) => [
      baseDef(30), e('被ダメージ時、物理致命打ダメージ減少', null, span(l, 1, 30), '%'),
      unlocked('物理致命打発動確率', 'physCritRate', l, 10),
      unlockedNote(l, (v) => `武器最小攻撃力 +${v}`, 5), unlockedNote(l, (v) => `武器最大攻撃力 +${v}`, 7),
      perLevel('力', 'str', l, LvTemp, 3),
    ]),
    11456: def('覚醒ハチマキ', (l, LvTemp) => [
      baseDef(15), e('魔法ダメージ', 'attrMagic', span(l, 1, 16), '%'), e('すべての状態異常抵抗', 'statusResist', span(l, 1, 16), '%'),
      unlocked('ターゲットの魔法抵抗弱化', 'attrMagicWeaken', l, 16),
      perLevel('知恵', 'wiz', l, LvTemp, 4), perLevel('知識', 'int', l, LvTemp, 4),
    ]),
    11455: def('ローゼンクラウン', (l, LvTemp) => [
      baseDef(15), e('魔法ダメージ', 'attrMagic', span(l, 1, 20), '%'), e('すべての状態異常抵抗', 'statusResist', span(l, 1, 20), '%'),
      unlocked('ターゲットの魔法抵抗弱化', 'attrMagicWeaken', l, 20),
      perLevel('知恵', 'wiz', l, LvTemp, 3), perLevel('知識', 'int', l, LvTemp, 3),
    ]),
    11460: def('ひんやりベルト', (l, LvTemp) => [
      baseDef(25), stack10(), e('知識', 'int', span(l, 4, 160)), e('知恵', 'wiz', span(l, 4, 160)),
      unlocked('魔法属性ダメージ吸収', 'attrMagicAbsorb', l, 16), perLevel('健康', 'con', l, LvTemp, 3),
    ]),
    11459: def('ヴィクトリーベルト', (l, LvTemp) => [
      baseDef(25), stack10(), e('知識', 'int', span(l, 5, 200)), e('知恵', 'wiz', span(l, 5, 200)),
      unlocked('魔法属性ダメージ吸収', 'attrMagicAbsorb', l, 20), perLevel('健康', 'con', l, LvTemp, 3),
    ]),
    11458: def('真・闘魂ベルト', (l, LvTemp) => [
      baseDef(20), stack10(), e('力', 'str', span(l, 4, 160)), e('敏捷', 'agi', span(l, 4, 160)),
      unlocked('物理致命打抵抗', 'physCritResist', l, 24), unlocked('全てのスキルレベル', 'skillLv', l, 4, ''),
      perLevel('健康', 'con', l, LvTemp, 4),
    ]),
    11457: def('金剛黒帯', (l, LvTemp) => [
      baseDef(20), stack10(), e('力', 'str', span(l, 5, 200)), e('敏捷', 'agi', span(l, 5, 200)),
      unlocked('物理致命打抵抗', 'physCritResist', l, 30), unlocked('全てのスキルレベル', 'skillLv', l, 5, ''),
      perLevel('健康', 'con', l, LvTemp, 3),
    ]),
    11452: def('ドレスグローブ', (l) => [
      baseDef(10), e('魔法ダメージ', 'attrMagic', span(l, 1, 25), '%'),
      unlocked('移動速度', 'mvspd', l, 16), unlocked('攻撃速度', 'atkspd', l, 8), unlocked('魔法強打発動確率', 'magicStrongRate', l, 4),
    ]),
    11451: def('ソーサラーグローブ', (l) => [
      baseDef(10), e('魔法ダメージ', 'attrMagic', span(l, 1, 30), '%'),
      unlocked('移動速度', 'mvspd', l, 20), unlocked('攻撃速度', 'atkspd', l, 10), unlocked('魔法強打発動確率', 'magicStrongRate', l, 5),
    ]),
    11450: def('ライダーグローブ', (l) => [
      baseDef(15), e('物理ダメージ', 'physDamagePercent', span(l, 1, 32), '%'),
      unlocked('物理致命打発動確率', 'physCritRate', l, 16), unlocked('移動速度', 'mvspd', l, 12),
      unlocked('最大CP', 'cpPercent', l, 120), unlockedNote(l, (v) => `CP獲得ボーナス +${v}%`, 12),
    ]),
    11449: def('ソルジャーグローブ', (l) => [
      baseDef(15), e('物理ダメージ', 'physDamagePercent', span(l, 1, 40), '%'),
      unlocked('物理致命打発動確率', 'physCritRate', l, 20), unlocked('移動速度', 'mvspd', l, 15),
      unlocked('最大CP', 'cpPercent', l, 150), unlockedNote(l, (v) => `CP獲得ボーナス +${v}%`, 15),
    ]),
    11446: def('アドバンスジャケット', (l) => [
      baseDef(55), e('火、水、風、大地抵抗', FOUR_ATTR_RESISTS, 15, '%'),
      e('力', 'str', span(l, 4, 160)), e('運', 'luc', span(l, 4, 160)),
      unlocked('ダブルクリティカルダメージ', 'doubleCritDamage', l, 8), unlocked('敵の致命打抵抗減少', 'enemyPhysCritResistReduce', l, 12),
    ]),
    11445: def('アヴァロンガーヴ', (l) => [
      baseDef(55), e('火、水、風、大地抵抗', FOUR_ATTR_RESISTS, 15, '%'),
      e('力', 'str', span(l, 5, 200)), e('運', 'luc', span(l, 5, 200)),
      unlocked('ダブルクリティカルダメージ', 'doubleCritDamage', l, 10), unlocked('敵の致命打抵抗減少', 'enemyPhysCritResistReduce', l, 15),
    ]),
    11448: def('ジェネラルコート', (l) => [
      baseDef(50), e('火、水、風、大地抵抗', FOUR_ATTR_RESISTS, 15, '%'), e('知識', 'int', span(l, 4, 160)),
      unlocked('防御力', 'defPercent', l, 80), unlocked('最大CP', 'cpPercent', l, 80),
      unlocked('魔法ダメージ', 'attrMagic', l, 16), unlocked('魔法致命打', 'magicCritRate', l, 4),
    ]),
    11447: def('ヴァリアントコート', (l) => [
      baseDef(55), e('火、水、風、大地抵抗', FOUR_ATTR_RESISTS, 15, '%'), e('知識', 'int', span(l, 5, 200)),
      unlocked('防御力', 'defPercent', l, 100), unlocked('最大CP', 'cpPercent', l, 100),
      unlocked('魔法ダメージ', 'attrMagic', l, 20), unlocked('魔法致命打', 'magicCritRate', l, 5),
    ]),
    11468: def('アドバンスギア', (l) => [
      baseDef(20), e('ノックバック抵抗', 'knockbackResist', span(l, 2, 64), '%'), e('移動速度', 'mvspd', span(l, 1, 24), '%'),
      unlockedNote(l, (v) => `スキル難易度 1 以下のスキルレベル +${v}`, 3),
      unlockedNote(l, (v) => `スキル難易度 3 以下のスキルレベル +${v}`, 2),
      unlockedNote(l, (v) => `スキル難易度 5 以下のスキルレベル +${v}`, 1),
    ]),
    11467: def('エンハンスブーツ', (l) => [
      baseDef(20), e('ノックバック抵抗', 'knockbackResist', span(l, 2, 80), '%'), e('移動速度', 'mvspd', span(l, 1, 30), '%'),
      unlockedNote(l, (v) => `スキル難易度 1 以下のスキルレベル +${v}`, 4),
      unlockedNote(l, (v) => `スキル難易度 3 以下のスキルレベル +${v}`, 3),
      unlockedNote(l, (v) => `スキル難易度 5 以下のスキルレベル +${v}`, 2),
    ]),
    11466: def('ダマスカスブーツ', (l) => [
      baseDef(20), e('ノックバック抵抗', 'knockbackResist', span(l, 2, 64), '%'), e('移動速度', 'mvspd', span(l, 1, 24), '%'),
      unlocked('物理ダメージ', 'physDamagePercent', l, 48), unlocked('物理致命打発動確率', 'physCritRate', l, 12),
      unlocked('物理強打', 'physStrongRate', l, 4),
    ]),
    11465: def('ストレガーZ', (l) => [
      baseDef(20), e('ノックバック抵抗', 'knockbackResist', span(l, 2, 80), '%'), e('移動速度', 'mvspd', span(l, 1, 30), '%'),
      unlocked('物理ダメージ', 'physDamagePercent', l, 60), unlocked('物理致命打発動確率', 'physCritRate', l, 15),
      unlocked('物理強打', 'physStrongRate', l, 5),
    ]),
  };

  function isTargetId(id) { return DEFS[Number(id)] != null; }
  function getDef(id) { return DEFS[Number(id)] || null; }
  function effects(id, lv, LvTemp) {
    const d = getDef(id);
    return d ? d.effects(clampLv(lv), LvTemp).filter(Boolean) : [];
  }
  function addStat(STTemp, stat, value) {
    if (!stat || value == null || !Number.isFinite(Number(value))) return;
    STTemp.sum[stat] = (STTemp.sum[stat] || 0) + Number(value);
  }
  function subtractLayer(STTemp, layer, stat, value) {
    if (!STTemp[layer] || value == null || !Number.isFinite(Number(value))) return;
    STTemp[layer][stat] = (STTemp[layer][stat] || 0) - Number(value);
  }
  function subtractNativeItemOps(STTemp, inv, item, LvTemp, character) {
    const raw = newSTTemp();
    for (const slot of (item?.opSlots || [])) {
      if (slot.slotKind !== 'base' && slot.slotKind !== 'op') continue;
      const source = slot.slotKind === 'base' ? 'item.base' : 'item.option';
      applyOpToSTTemp(raw, calcOpValue(slot, inv, source, LvTemp || 0, character), item);
    }
    for (const layer of Object.keys(raw)) {
      for (const [stat, value] of Object.entries(raw[layer])) subtractLayer(STTemp, layer, stat, value);
    }
  }
  function applyToSTTemp(STTemp, equipped, LvTemp, character) {
    if (!STTemp || !STTemp.sum || !Array.isArray(equipped)) return;
    for (const { inv, item } of equipped) {
      if (!isTargetId(inv?.itemId) || !inv?.equippedSlot || !inv.canEquip) continue;
      subtractNativeItemOps(STTemp, inv, item, LvTemp, character);
      for (const effect of effects(inv.itemId, inv.incusedRingLv ?? 1, LvTemp)) {
        for (const stat of effect.stats) addStat(STTemp, stat, effect.value);
      }
    }
  }
  function fmtValue(value) {
    if (value == null) return '';
    return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
  }
  function describe(id, lv, LvTemp) {
    const out = [];
    for (const effect of effects(id, lv, LvTemp)) {
      if (effect.value == null) out.push(effect.label);
      else out.push(`${effect.label} ${Number(effect.value) >= 0 ? '+' : ''}${fmtValue(effect.value)}${effect.unit || ''}`);
    }
    return out;
  }
  function desc(id, lv) {
    const d = getDef(id);
    if (!d) return '';
    return [`${d.name} [閃の軌跡刻印]`, ...describe(id, lv)].join('\n');
  }

  return { DEFS, isTargetId, getDef, clampLv, applyToSTTemp, describe, desc };
})();

const YatikanuIncusedArmor = (() => {
  const ATTR_RESISTS = ['attrFireResist', 'attrWaterResist', 'attrWindResist', 'attrEarthResist', 'attrLightResist', 'attrDarkResist'];
  const ATTR_WEAKENS = ['attrFireWeaken', 'attrWaterWeaken', 'attrWindWeaken', 'attrEarthWeaken', 'attrLightWeaken', 'attrDarkWeaken'];
  const ATTR_DAMAGES = ['attrFire', 'attrWater', 'attrWind', 'attrEarth', 'attrLight', 'attrDark'];
  const ATTR_ABSORBS = ['attrFireAbsorb', 'attrWaterAbsorb', 'attrWindAbsorb', 'attrEarthAbsorb', 'attrLightAbsorb', 'attrDarkAbsorb', 'attrMagicAbsorb'];

  function e(label, stat, value, unit = '') {
    const stats = Array.isArray(stat) ? stat : (stat ? [stat] : []);
    return { label, stats, value, unit };
  }
  function fixed(label, stat, value, unit = '') { return { ...e(label, stat, value, unit), mode: 'fixed' }; }
  function interp(label, stat, fromValue, toValue, unit = '') { return { ...e(label, stat, toValue, unit), mode: 'interp', fromValue, toValue }; }
  function scale(label, stat, from, toValue, unit = '') { return { ...e(label, stat, toValue, unit), mode: 'scale', from, toValue }; }
  function at(label, stat, from, value, unit = '') { return { ...e(label, stat, value, unit), mode: 'at', from }; }
  function charRatio(label, stat, divisor) { return { ...e(label, stat, null), mode: 'charRatio', divisor }; }

  const DEFS = {
    11351: { attr: '野性', name: '鋭い見張り人', effects: [
      fixed('防御力', 'def', 37), fixed('物理ダメージ', 'physDamagePercent', 80, '%'),
      interp('防御力', 'defPercent', 4, 300, '%'), scale('運', 'luc', 10, 750),
      scale('物理クリティカル発動確率', 'physCritRate', 20, 40, '%'), at('物理クリティカルダメージ', 'physCritDamage', 30, 25, '%'),
    ] },
    11352: { attr: '凶暴', name: '狩りの巨匠', effects: [
      fixed('防御力', 'def', 63), fixed('力', 'str', 250), fixed('スキルレベル', 'skillLv', 3),
      fixed('スタックアイテム', null, 10, '個'), interp('健康', 'con', 10, 2250),
      scale('最大HP', 'hp', 10, 1050), scale('フィールドのステータス低下抵抗', 'fieldStatDownResist', 20, 11, '%'),
      at('物理強打ダメージ', 'physStrongDamage', 30, 30, '%'),
    ] },
    11353: { attr: '乱暴な', name: 'エクリプスステップ', effects: [
      fixed('防御力', 'def', 27), fixed('知恵', 'wiz', 200), fixed('防御力', 'defPercent', 50, '%'),
      fixed('スキルレベル', 'skillLv', 4), fixed('ノックバック抵抗', 'knockbackResist', 80, '%'),
      interp('敏捷', 'agi', 10, 2250), scale('物理ダメージ', 'physDamagePercent', 10, 80, '%'),
      scale('物理強打発動確率', 'physStrongRate', 20, 11, '%'),
    ] },
    11354: { attr: '猛獣', name: 'ラストパイオニア', effects: [
      fixed('防御力', 'def', 55), charRatio('力', 'str', 4), fixed('防御力', 'defPercent', 30, '%'), fixed('運', 'luc', 200),
      fixed('スキルレベル', 'skillLv', 2), interp('最大HP', 'hpPercent', 4, 300, '%'),
      scale('物理ダメージ', 'physDamagePercent', 10, 120, '%'), scale('物理クリティカル発動確率', 'physCritRate', 20, 30, '%'),
      at('敵の物理クリティカル抵抗減少', 'enemyPhysCritResistReduce', 30, 32, '%'),
    ] },
    11355: { attr: '爽快な', name: '祭司長の礼服', effects: [
      fixed('防御力', 'def', 50), fixed('スキルレベル', 'skillLv', 8), fixed('知識', 'int', 200),
      interp('最大HP', 'hpPercent', 4, 300, '%'), scale('カリスマ', 'chs', 10, 300),
      scale('ターゲットの全ての属性抵抗弱化', ATTR_WEAKENS, 20, 30, '%'), at('魔法致命打', 'magicCritRate', 30, 10, '%'),
    ] },
    11356: { attr: '涼しい', name: '共鳴する未知', effects: [
      fixed('防御力', 'def', 15), fixed('全てのスキルレベル', 'skillLv', 1), fixed('魔法致命打', 'magicCritRate', 10, '%'),
      fixed('10%確率で魔法ダメージの5%をHPに吸収', null, null), fixed('知恵', 'wiz', 300),
      scale('知識', 'int', 10, 2250), scale('力', 'str', 20, 1050),
      at('スキルレベル', 'skillLv', 30, 24), at('ターゲットの魔法抵抗弱化', 'attrMagicWeaken', 30, 50, '%'),
    ] },
    11357: { attr: '瞑想', name: '燃え上がる意志', effects: [
      fixed('防御力', 'def', 11), fixed('健康', 'con', 200), fixed('防御力', 'defPercent', 50, '%'),
      fixed('スキルレベル', 'skillLv', 4), interp('知識', 'int', 5, 1125),
      scale('カリスマ', 'chs', 10, 600), scale('ターゲットの魔法抵抗弱化', 'attrMagicWeaken', 20, 25, '%'),
      at('魔法強打', 'magicStrongRate', 30, 15, '%'),
    ] },
    11358: { attr: 'そよ風', name: '先導者の足跡', effects: [
      fixed('防御力', 'def', 27), fixed('ノックバック抵抗', 'knockbackResist', 80, '%'), fixed('健康', 'con', 200),
      fixed('スキルレベル', 'skillLv', 8), fixed('防御力', 'defPercent', 30, '%'), interp('カリスマ', 'chs', 5, 1125),
      scale('移動速度', 'mvspd', 10, 41, '%'), scale('ターゲットの全ての属性抵抗弱化', ATTR_WEAKENS, 20, 25, '%'),
      at('全ての属性ダメージ', ATTR_DAMAGES, 30, 30, '%'),
    ] },
    11359: { attr: '根', name: '古代森の残影', effects: [
      fixed('防御力', 'def', 33), fixed('スタックアイテム', null, 10, '個'), fixed('全ての属性抵抗', ATTR_RESISTS, 15, '%'),
      fixed('カリスマ', 'chs', 300), interp('健康', 'con', 10, 1300), scale('防御力', 'defPercent', 10, 30, '%'),
      scale('最大HP', 'hpPercent', 20, 30, '%'), at('魔法ダメージ吸収', ATTR_ABSORBS, 30, 30, '%'),
    ] },
    11360: { attr: '茎', name: '古代森の庇護', effects: [
      fixed('防御力', 'def', 75), fixed('知恵', 'wiz', 600), fixed('防御力', 'defPercent', 50, '%'),
      interp('最大HP', 'hpPercent', 4, 300, '%'), scale('健康', 'con', 10, 600),
      scale('全ての属性抵抗', ATTR_RESISTS, 20, 30, '%'), at('魔法クリティカル抵抗', 'magicCritResist', 30, 15, '%'),
    ] },
    11361: { attr: '葉', name: '古代森のささやき', effects: [
      fixed('最大HP', 'hpPercent', 300, '%'), fixed('回避率', 'eva', 15, '%'), fixed('魔法抵抗', 'attrMagicResist', 30, '%'),
      interp('魔法回避', null, 1, 13, '%'), scale('スキルレベル', 'skillLv', 10, 9),
      scale('運', 'luc', 20, 100), at('健康', 'con', 30, 600),
    ] },
  };

  function clampLv(n) {
    const v = Math.max(1, Math.min(30, Number(n) | 0));
    return Number.isFinite(v) ? v : 1;
  }
  function isTargetId(id) { return DEFS[Number(id)] != null; }
  function getDef(id) { return DEFS[Number(id)] || null; }
  function valueOf(effect, lv, LvTemp) {
    const l = clampLv(lv);
    if (effect.mode === 'fixed') return effect.value == null ? 0 : effect.value;
    if (effect.mode === 'interp') return Math.round(effect.fromValue + (effect.toValue - effect.fromValue) * ((l - 1) / 29));
    if (effect.mode === 'scale') return l >= effect.from ? Math.round(effect.toValue * l / 30) : null;
    if (effect.mode === 'at') return l >= effect.from ? effect.value : null;
    if (effect.mode === 'charRatio') {
      const level = Number(LvTemp);
      return Number.isFinite(level) ? Math.floor(level / Math.max(1, Number(effect.divisor) || 1)) : null;
    }
    return null;
  }
  function addStat(STTemp, stat, value) {
    if (!stat || value == null || !Number.isFinite(Number(value))) return;
    STTemp.sum[stat] = (STTemp.sum[stat] || 0) + Number(value);
  }
  function subtractLayer(STTemp, layer, stat, value) {
    if (!STTemp[layer] || value == null || !Number.isFinite(Number(value))) return;
    STTemp[layer][stat] = (STTemp[layer][stat] || 0) - Number(value);
  }
  function subtractNativeItemOps(STTemp, inv, item, LvTemp, character) {
    const raw = newSTTemp();
    for (const slot of (item?.opSlots || [])) {
      if (slot.slotKind !== 'base' && slot.slotKind !== 'op') continue;
      const source = slot.slotKind === 'base' ? 'item.base' : 'item.option';
      applyOpToSTTemp(raw, calcOpValue(slot, inv, source, LvTemp || 0, character), item);
    }
    for (const layer of Object.keys(raw)) {
      for (const [stat, value] of Object.entries(raw[layer])) subtractLayer(STTemp, layer, stat, value);
    }
  }
  function applyToSTTemp(STTemp, equipped, LvTemp, character) {
    if (!STTemp || !STTemp.sum || !Array.isArray(equipped)) return;
    for (const { inv, item } of equipped) {
      const def = getDef(inv?.itemId);
      if (!def || !inv?.equippedSlot || !inv.canEquip) continue;
      const lv = clampLv(inv.incusedRingLv ?? 1);
      subtractNativeItemOps(STTemp, inv, item, LvTemp, character);
      for (const effect of def.effects) {
        const value = valueOf(effect, lv, LvTemp);
        if (value == null) continue;
        for (const stat of effect.stats) addStat(STTemp, stat, value);
        recordSharedAbsorption(STTemp, effect.stats, value);
      }
    }
  }
  function describe(id, lv, LvTemp) {
    const def = getDef(id);
    if (!def) return [];
    const out = [];
    for (const effect of def.effects) {
      const value = valueOf(effect, lv, LvTemp);
      if (effect.mode === 'charRatio' && value == null) {
        out.push(`${effect.label} +1 / レベル ${Math.max(1, Number(effect.divisor) || 1)}`);
        continue;
      }
      if (value == null) continue;
      if (effect.mode === 'charRatio') {
        out.push(`${effect.label} ${Number(value) >= 0 ? '+' : ''}${value}${effect.unit || ''}`);
        continue;
      }
      if (effect.value == null) out.push(effect.label);
      else out.push(`${effect.label} ${Number(value) >= 0 ? '+' : ''}${value}${effect.unit || ''}`);
    }
    return out;
  }
  function desc(id, lv, LvTemp) {
    const def = getDef(id);
    if (!def) return '';
    return [`${def.name} / 刻印属性 [${def.attr}]`, ...describe(id, lv, LvTemp)].join('\n');
  }

  return { DEFS, isTargetId, getDef, clampLv, applyToSTTemp, describe, desc };
})();

const ChaosIncusedRing = (() => {
  const ALL_STATS = ['str', 'agi', 'con', 'int', 'wiz', 'chs', 'luc'];
  const DEFS = {
    10362: { name: '混沌', effects: [
      step('ダブルクリティカルダメージ', 'doubleCritDamage', 1, 0.15, 6, '%'),
      step('魔法致命打', 'magicCritRate', 1, 0.15, 6, '%'),
      fixed('クリティカル確率', 'physCritRate', 3, '%'),
      fixed('敵のクリティカル抵抗低下', 'enemyPhysCritResistReduce', 2, '%'),
      fixed('運', 'luc', 15),
      at('最終ダメージ', 'finalDamagePercent', 30, 4, '%'),
    ] },
    10363: { name: '破壊', effects: [
      step('すべての能力値', ALL_STATS, 10, 2, 70),
      step('能力値の低下を防ぐ', 'fieldStatDownResist', 1, 0.15, 6, '%'),
      step('抵抗値の低下を防ぐ', 'fieldAttrCapResist', 1, 0.15, 6, '%'),
      fixed('すべての能力値増加', ALL_STATS, 15),
      fixed('HP吸収', 'hpAbsorb', 2, '%'),
      fixed('すべての異常攻撃に対する抵抗', ['statusResist', 'statDownResist', 'curseResist'], 3, '%'),
      at('最終ダメージ', 'finalDamagePercent', 30, 4, '%'),
    ] },
    10364: { name: '破滅', effects: [
      step('最大HP', 'hpPercent', 2, 0.25, 10, '%'),
      step('防御力', 'defPercent', 2, 0.25, 10, '%'),
      fixed('被ダメージ減少', 'damageReducePercent', 3, '%'),
      fixed('防御力', 'def', 6),
      fixed('健康', 'con', 15),
      at('最終ダメージ', 'finalDamagePercent', 30, 4, '%'),
    ] },
    10365: { name: '滅亡', effects: [
      step('PVP 攻撃力/魔法攻撃力増加', ['pvpDamage', 'attrMagic'], 1, 0.15, 6, '%'),
      fixed('PVP 防御力', 'pvpDefBonus', 3, '%'),
      fixed('攻撃速度', 'atkspd', 3, '%'),
      fixed('ターゲットの魔法抵抗弱化', ['attrMagicWeaken', ...RESISTS.map(key => key.replace('Resist', 'Weaken'))], 2, '%'),
      at('最終ダメージ', 'finalDamagePercent', 30, 4, '%'),
    ] },
    10366: { name: '災厄', effects: [
      step('物理ダメージ', 'physDamagePercent', 2, 0.25, 10, '%'),
      step('魔法攻撃力', 'attrMagic', 1, 0.15, 6, '%'),
      fixed('すべてのスキルレベル', 'skillLv', 1),
      fixed('最大CP', 'cp', 50),
      fixed('回避率', 'eva', 3, '%'),
      at('最終ダメージ', 'finalDamagePercent', 30, 4, '%'),
    ] },
  };

  function e(label, stat, value, unit = '') {
    const stats = Array.isArray(stat) ? stat : (stat ? [stat] : []);
    return { label, stats, value, unit };
  }
  function fixed(label, stat, value, unit = '') { return { ...e(label, stat, value, unit), mode: 'fixed' }; }
  function step(label, stat, base, perLv, max, unit = '') { return { ...e(label, stat, max, unit), mode: 'step', base, perLv, max }; }
  function at(label, stat, from, value, unit = '') { return { ...e(label, stat, value, unit), mode: 'at', from }; }
  function clampLv(n) {
    const v = Math.max(1, Math.min(30, Number(n) | 0));
    return Number.isFinite(v) ? v : 1;
  }
  function isTargetId(id) { return DEFS[Number(id)] != null; }
  function getDef(id) { return DEFS[Number(id)] || null; }
  function valueOf(effect, lv) {
    const l = clampLv(lv);
    if (effect.mode === 'fixed') return effect.value;
    if (effect.mode === 'step') return Math.min(effect.max, Math.round(effect.base + effect.perLv * l));
    if (effect.mode === 'at') return l >= effect.from ? effect.value : null;
    return null;
  }
  function addStat(STTemp, stat, value) {
    if (!stat || value == null || !Number.isFinite(Number(value))) return;
    STTemp.sum[stat] = (STTemp.sum[stat] || 0) + Number(value);
  }
  function subtractLayer(STTemp, layer, stat, value) {
    if (!STTemp[layer] || value == null || !Number.isFinite(Number(value))) return;
    STTemp[layer][stat] = (STTemp[layer][stat] || 0) - Number(value);
  }
  function subtractNativeItemOps(STTemp, inv, item, LvTemp, character) {
    const raw = newSTTemp();
    for (const slot of (item?.opSlots || [])) {
      if (slot.slotKind !== 'base' && slot.slotKind !== 'op') continue;
      const source = slot.slotKind === 'base' ? 'item.base' : 'item.option';
      applyOpToSTTemp(raw, calcOpValue(slot, inv, source, LvTemp || 0, character), item);
    }
    for (const layer of Object.keys(raw)) {
      for (const [stat, value] of Object.entries(raw[layer])) subtractLayer(STTemp, layer, stat, value);
    }
  }
  function applyToSTTemp(STTemp, equipped, LvTemp, character) {
    if (!STTemp || !STTemp.sum || !Array.isArray(equipped)) return;
    for (const { inv, item } of equipped) {
      const def = getDef(inv?.itemId);
      if (!def || !inv?.equippedSlot || !inv.canEquip) continue;
      const lv = clampLv(inv.incusedRingLv ?? 1);
      subtractNativeItemOps(STTemp, inv, item, LvTemp, character);
      for (const effect of def.effects) {
        const value = valueOf(effect, lv);
        if (value == null) continue;
        for (const stat of effect.stats) addStat(STTemp, stat, value);
      }
    }
  }
  function describe(id, lv) {
    const def = getDef(id);
    if (!def) return [];
    const out = [];
    for (const effect of def.effects) {
      const value = valueOf(effect, lv);
      if (value == null) continue;
      out.push(`${effect.label} ${Number(value) >= 0 ? '+' : ''}${value}${effect.unit || ''}`);
    }
    return out;
  }
  function desc(id, lv) {
    const def = getDef(id);
    if (!def) return '';
    return [`${def.name} [刻印]`, ...describe(id, lv)].join('\n');
  }

  return { DEFS, isTargetId, getDef, clampLv, applyToSTTemp, describe, desc };
})();

export { IncusedRing, TrialIncusedRing, FateIncusedEquipment, IncusedEarring, SennoKisekiIncusedEquipment, YatikanuIncusedArmor, ChaosIncusedRing };
