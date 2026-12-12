import { readEquipmentFile } from './tooltip_reader.js';
import { resolveEquipSlot, resolveItemPart } from './slot_resolver.js';
import { prefixOption } from './market_shop.js';
import { inverseShopNative } from './market_shop_native.js';
import { shopNativeTemplate } from './market_shop_effects.js';
import { shopEnhancements, loadShopSeirenData } from './market_shop_enhancements.js';
import { buildMarketNpcopSlot, NPCOP_STATS } from './npcop_enhancement.js';
import { parseShopNxEffect } from './market_shop_nx_options.js';
import { isUltDeepGreen, getBaseOpDef, unlockedBaseOpCount } from './ult_deep_green.js';

const compact = text => text.normalize('NFKC').replace(/\s/g, '');

function sections(lines) {
  const groups = new Map();
  let rows;
  for (const raw of lines) {
    const line = raw.normalize('NFKC');
    if (line.startsWith('<') && line.endsWith('>')) {
      const key = compact(line.slice(1, -1));
      if (groups.has(key)) throw Error('装備詳細の区切りを特定できません。');
      rows = [];
      groups.set(key, rows);
    } else if (line.startsWith('※')) continue;
    else if (rows && /^-/.test(line)) rows.push(line.slice(1).trim());
    else if (rows?.length) rows[rows.length - 1] += line;
    else throw Error('装備詳細の行を特定できません。');
  }
  return groups;
}

function identify(title, loader, nonstandard) {
  const clean = compact(title).replace(/\(\+\d+\)$/, '').replace(/\[E\]$/, '');
  const grade = clean.match(/\[(ULT|DX)\]$/)?.[1]?.toLowerCase() || 'normal';
  const name = nonstandard ? clean.replace(/\[(ULT|DX)\]$/, '') : clean;
  const titleWords = title.normalize('NFKC').replace(/\(\+\d+\)$/, '').replace(/\[(?:ULT|DX)\]$/, '').trim().split(/\s+/);
  const nameSuffixes = new Set(titleWords.map((_, i) => titleWords.slice(i).join('')));
  
  const suffixes = new Set([name]);
  let rest = name;
  for (let i = 0; i < 3 && /^\[[^\]]+\]/.test(rest); i++) {
    rest = rest.replace(/^\[[^\]]+\]/, '');
    suffixes.add(rest);
  }
  const rows = loader.itemsSearch.rows.filter(([id,, label, kind]) => {
    if (resolveItemPart(kind) == null && !resolveEquipSlot({ kind })) return false;
    if (!!loader.nonstandard?.items[id] !== nonstandard) return false;
    return (nonstandard ? nameSuffixes : suffixes).has(compact(label));
  });
  const length = Math.max(...rows.map(row => compact(row[2]).length));
  const matches = rows.filter(row => compact(row[2]).length === length);
  if (matches.length !== 1) throw Error('装備名を特定できません。読み取り結果「' + title + '」');
  const [id,, label] = matches[0];
  const prefix = name.slice(0, -compact(label).length);
  return { id, grade, prefixes: [...prefix.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]) };
}

const nsAliases = new Map([
  ['魔法強打発動確率[n%]増加', '魔法強打確率(%)+[n]%'],
  ['魔法致命打発動確率[n%]増加', '魔法致命打確率(%)+[n]%'],
  ['魔法ダメージを[n%]強化させる。', '魔法攻撃力増加[n]%'],
  ['ダブルクリティカルダメージ[n%]増加', '物理ダブルクリティカルダメージ増加[n]%'],
  ['限界突破称号の魔法効果[n]増加、[n]%増加', '限界突破称号の魔法ダメージ制限+[n]'],
  ['限界突破称号の物理効果[n]増加、[n]%増加', '限界突破称号の物理ダメージ制限+[n]'],
  ['被ダメージ[n%]減少', '被ダメージ減少[n]%'],
  ['すべての状態異常抵抗[n%]増加', '全状態異常抵抗(%)+[n]%'],
  ['フィールドのステータス低下に対する抵抗[n%]増加', 'フィールドのステータス低下抵抗(%)+[n]%'],
  ['物理回避率[n%]増加', '物理回避率(%)+[n]%'],
  ['最大CP[n%]増加', '最大CP増加[n]%'],
]);

function nonstandardRoll(text, record, data) {
  const line = compact(text).replace(/,/g, '');
  const numbers = line.match(/\d+(?:\.\d+)?/g);
  if (numbers?.length !== 1) return null;
  const value = Number(numbers[0]);
  const pattern = line.replace(numbers[0], '[n]');
  const group = data.kindGroups[record.kind];
  const matches = data.options.filter(op => {
    if (!data.optionItemTypes[op.name]?.includes(group) || value < op.min || value > op.max) return false;
    const name = compact(op.name);
    return pattern === nsAliases.get(name) || pattern === name.replace('[n%]', '[n]%').replace('[+n]', '+[n]');
  });
  if (matches.length !== 1) return null;
  const op = matches[0];
  let label = text.slice(0, text.search(/[+\d]/)).trim();
  if (line.endsWith('%') && !label.includes('%')) label += ' (%)';
  const slot = { source: 'nonstandard.base', nsName: label, nsTier: op.tier, nsMin: op.min, nsMax: op.max, value };
  if (/^限界突破称号の(魔法|物理)ダメージ制限\+/.test(line)) {
    slot.statId = line.includes('魔法') ? 'limitBreakMagicFlat' : 'limitBreakPhysFlat';
  } else {
    for (const key of ['familyId', 'statId', 'stats', 'isDisplayOnly']) if (op[key] != null) slot[key] = op[key];
  }
  return { slot, option: { key: op.key, name: op.name, tier: op.tier, value } };
}

function titleOption(label, effect, slot, loader, grade, record) {
  const name = '[' + label + ']';
  if (grade === '遺物') {
    if (!record.name.startsWith('[遺物]')) throw Error();
    
    const ratio = compact(effect).match(/^(知識|運)\+1\/レベル([23])$/);
    if (ratio && label === ratio[1] + '比率上昇Lv3') {
      return { familyId: ratio[1] === '知識' ? 18 : 20, name, addValue: 1, divisor: Number(ratio[2]) };
    }
    if (label === '防御力効率Lv5') {
      const defense = compact(effect).match(/^防御力増加(\d+)%$/);
      if (!defense || +defense[1] < 41 || +defense[1] > 70) throw Error();
      return { familyId: 24, name, value: Number(defense[1]) };
    }
  }
  const stat = Object.values(NPCOP_STATS).findIndex(value => compact(effect).startsWith(value + 'ステータスを'));
  if (stat >= 0) {
    for (let id = 961; id <= 971; id++) {
      const op = buildMarketNpcopSlot(id, stat, slot, name);
      if (op.name === name) return prefixOption({ label: name, text: effect, slot, amplified_npcop: { id, stat } }, loader);
    }
  }
  if (compact(effect).startsWith(name) && /^\[\d+セット\]/.test(compact(effect).slice(name.length))) effect = 'セットオプション';
  const op = prefixOption({ label: name, text: effect, slot }, loader);
  const range = compact(effect).match(/ダメージ(\d+)~(\d+)$/);
  if (range && op.value === Number(range[1]) && op.rowId != null) {
    op.revisions = [op.value, Number(range[2]), 0];
  }
  return op;
}

const engravingEffects = new Map([
  ['火属性攻撃力増加#%', 'fire_dmg'],
  ['敵の大地の抵抗(%)-#%', 'earth_resist_weak'],
  ['魔法強打確率(%)+#%', 'magic_strike_chance'],
  ['限界突破称号の魔法ダメージ制限の超過量適用(%)増加#%', 'magic_limit_dmg'],
  ['vs動物、神獣の魔法ダメージ増加#%', 'vs_animal_god_magic'],
]);

function engraving(rows, record) {
  if (!isUltDeepGreen(record)) return null;
  const level = Number(compact(rows[0] || '').match(/^レベル(\d+)$/)?.[1]);
  if (!Number.isInteger(level) || level < 1 || level > 30 || rows.length !== unlockedBaseOpCount(level) + 1) return null;
  const slots = [];
  for (const text of rows.slice(1)) {
    const line = compact(text);
    const key = engravingEffects.get(line.replace(/\d+/, '#'));
    const def = key && getBaseOpDef(key);
    if (!def || def.values[level - 1] !== Number(line.match(/\d+/)[0])) return null;
    slots.push({ ultKey: key });
  }
  return { ultLv: level, customBaseOps: slots };
}

export async function equipmentCandidate(tooltip, loader, getItem, getScrolls) {
  const groups = sections(tooltip.lines);
  const { id, grade, prefixes } = identify(tooltip.title, loader, groups.has('非規格'));
  const record = await getItem(id);
  if (!record) throw Error('装備データが見つかりません。');
  const entry = { itemId: id, ops: [], revisions: [null, null, null], nxUnlockedCount: 0 };
  const applied = [], missing = [];
  const basic = groups.get('基本情報') || [];
  for (const slot of record.opSlots || []) {
    if (slot.slotKind !== 'base' || !Array.isArray(slot.vals?.[0]) || slot.pos >= 3) continue;
    const template = shopNativeTemplate(loader, slot);
    const found = template && basic.map(line => inverseShopNative(template, slot.vals, line, slot.opId)).filter(Boolean);
    if (found?.length === 1 && Number.isFinite(found[0][0])) {
      entry.revisions[slot.pos] = found[0][0];
      applied.push(basic.find(line => inverseShopNative(template, slot.vals, line, slot.opId)));
    } else missing.push('基本補正 ' + (slot.pos + 1));
  }
  if (record.nonstandard) {
    const rows = groups.get('非規格');
    const [min, max] = grade === 'ult' ? [3, 5] : grade === 'dx' ? [1, 2] : [0, 0];
    if (rows.length < min || rows.length > max) throw Error('非規格の等級と枠数が一致しません。');
    entry.nonstandard = { grade, slotCount: rows.length, ops: [], openOps: [], openConverter: '' };
    entry.customBaseOps = [];
    entry.nxActive = true;
    for (const [index, line] of rows.entries()) {
      const roll = nonstandardRoll(line, record, loader.nonstandard);
      entry.customBaseOps[index] = roll?.slot || null;
      entry.nonstandard.ops[index] = roll?.option || null;
      (roll ? applied : missing).push(line);
    }
    for (const line of record.nonstandard.baseLines || []) {
      if (!basic.some(text => compact(text) === compact(line))) missing.push('基本情報 ' + line);
    }
  }
  let prefixIndex = 0;
  for (const [i, line] of (groups.get('称号オプション情報') || []).entries()) {
    if (line === 'EMPTY' || /^再調整可能な回数\s*:\s*\d+$/.test(line)) continue;
    const label = prefixes[prefixIndex++];
    const header = line.match(/^\[([1-3])次(?:\s*(DX|ULT|遺物))?\]\s*/);
    const effect = line.slice(header?.[0].length || 0);
    try {
      if (!label || i >= 3 || !header || Number(header[1]) !== i + 1 || (label + effect).includes('�')) throw Error();
      const op = titleOption(label, effect, i + 1, loader, header[2], record);
      if (op.familyId == null) throw Error();
      entry.ops[i] = op;
      applied.push(line);
    } catch { missing.push(line || '称号OP ' + (i + 1)); }
  }
  missing.push(...prefixes.slice(prefixIndex));
  const nx = groups.get('錬成オプション情報') || [];
  if (nx.length > 4) throw Error('錬成の枠数を特定できません。');
  if (nx.length) entry.nxAvailableCount = nx.length;
  for (const [i, line] of nx.entries()) {
    if (line === '封印されたオプション') { applied.push('錬成' + (i + 1) + ' 封印'); continue; }
    const slot = record.opSlots?.find(s => s.slotKind === 'nxop' && s.pos === i);
    const template = slot && shopNativeTemplate(loader, slot);
    const fixed = record.nonstandard?.fixedLines?.[i];
    const original = fixed && compact(line) === compact(fixed) ||
      template && slot.vals && inverseShopNative(template, slot.vals, line, slot.opId);
    const converted = !original && slot && !line.includes('�') && parseShopNxEffect(line, loader);
    if (i === entry.nxUnlockedCount && (original || converted)) {
      if (converted) (entry.shopObservedNx ||= []).push({ slot: i, ...converted });
      entry.nxUnlockedCount++;
      entry.nxActive = true;
      applied.push(line);
    } else missing.push('錬成' + (i + 1) + ' ' + line);
  }
  const stage = Number(compact(tooltip.title).match(/\(\+(\d+)\)$/)?.[1] || 0);
  if (stage || groups.has('製錬情報')) {
    const lines = groups.get('製錬情報') || [];
    const details = lines.map(line => {
      const match = line.match(/^\[(上級|中級|下級)\]\s*(.+)$/);
      return { label: match?.[1], text: match?.[2] };
    });
    if (stage > 0 && stage <= 15) entry.seirenStage = stage;
    try {
      if (!entry.seirenStage || details.some(row => !row.text)) throw Error();
      const seiren = shopEnhancements({ smelting_level: stage }, record,
        new Map([['製錬 +' + stage, details]]), await loadShopSeirenData(), loader);
      Object.assign(entry, seiren);
      applied.push(...lines);
    } catch { missing.push(...(lines.length ? lines : ['製錬 +' + stage])); }
  }
  const scroll = groups.get('魔力注入');
  if (scroll) {
    const match = scroll.length === 1 && compact(scroll[0]).match(/^\[称号\](.+):([1-5])段階$/);
    const choices = match && getScrolls ? (await getScrolls(record)).filter(row =>
      compact(row.name) === match[1] && row.stages.some(s => s.stage === Number(match[2]))) : [];
    if (choices.length === 1) {
      entry.scroll = { id: choices[0].id, type: choices[0].type, stage: Number(match[2]) };
      applied.push(scroll[0]);
    } else missing.push(...scroll);
  }
  const bf = groups.get('強化情報');
  if (bf) {
    try {
      const info = new Map([['異界強化', bf.map(text => ({ text }))]]);
      Object.assign(entry, shopEnhancements({ smelting_level: 0 }, record, info, null, loader));
      applied.push(...bf);
    } catch { missing.push(...bf.map(line => '強化情報 ' + line)); }
  }
  const engraved = groups.get('刻印効果');
  if (engraved) {
    const result = engraving(engraved, record);
    if (result) Object.assign(entry, result);
    (result ? applied : missing).push(...engraved.map(line => '刻印効果 ' + line));
  }
  const known = new Set(['基本情報', '非規格', '称号オプション情報', '錬成オプション情報', '製錬情報', '魔力注入', '強化情報', '刻印効果']);
  for (const [group, rows] of groups) if (!known.has(group)) missing.push(...rows.map(line => group + ' ' + line));
  return { record, entry, applied, missing };
}

export async function previewEquipment(file, loader, getItem, getScrolls) {
  return equipmentCandidate(await readEquipmentFile(file), loader, getItem, getScrolls);
}
