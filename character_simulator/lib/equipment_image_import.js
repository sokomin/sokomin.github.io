import { readEquipmentFile } from './tooltip_reader.js';
import { resolveEquipSlot, resolveItemPart } from './slot_resolver.js';
import { prefixOption } from './market_shop.js';
import { inverseShopNative } from './market_shop_native.js';
import { shopNativeTemplate } from './market_shop_effects.js';
import { shopEnhancements, loadShopSeirenData } from './market_shop_enhancements.js';
import { buildMarketNpcopSlot, NPCOP_STATS } from './npcop_enhancement.js';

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
  const clean = compact(title).replace(/\(\+\d+\)$/, '');
  const grade = clean.match(/\[(ULT|DX)\]$/)?.[1]?.toLowerCase() || 'normal';
  const name = nonstandard ? clean.replace(/\[(ULT|DX)\]$/, '') : clean;
  const titleWords = title.normalize('NFKC').replace(/\(\+\d+\)$/, '').replace(/\[(?:ULT|DX)\]$/, '').trim().split(/\s+/);
  const nameSuffixes = new Set(titleWords.map((_, i) => titleWords.slice(i).join('')));
  const plain = name.replace(/^(?:\[[^\]]+\])+/, '');
  const rows = loader.itemsSearch.rows.filter(([id,, label, kind]) => {
    if (resolveItemPart(kind) == null && !resolveEquipSlot({ kind })) return false;
    if (!!loader.nonstandard?.items[id] !== nonstandard) return false;
    return nonstandard ? nameSuffixes.has(compact(label)) : plain === compact(label) || name === compact(label);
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

function titleOption(label, effect, slot, loader) {
  const name = '[' + label + ']';
  const stat = Object.values(NPCOP_STATS).findIndex(value => compact(effect).startsWith(value + 'ステータスを'));
  if (stat >= 0) {
    for (let id = 961; id <= 971; id++) {
      const op = buildMarketNpcopSlot(id, stat, slot, name);
      if (op.name === name) return prefixOption({ label: name, text: effect, slot, amplified_npcop: { id, stat } }, loader);
    }
  }
  if (compact(effect).startsWith(name) && /^\[\d+セット\]/.test(compact(effect).slice(name.length))) effect = 'セットオプション';
  return prefixOption({ label: name, text: effect, slot }, loader);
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
    if (line === 'EMPTY') continue;
    const label = prefixes[prefixIndex++];
    const effect = line.replace(/^\[[1-3]次\]\s*/, '');
    try {
      if (!label || i >= 3 || (label + effect).includes('�')) throw Error();
      const op = titleOption(label, effect, i + 1, loader);
      if (op.familyId == null) throw Error();
      entry.ops[i] = op;
      applied.push(line);
    } catch { missing.push(line || '称号OP ' + (i + 1)); }
  }
  missing.push(...prefixes.slice(prefixIndex));
  const nx = groups.get('錬成オプション情報') || [];
  if (nx.length > 4) throw Error('錬成の枠数を特定できません。');
  for (const [i, line] of nx.entries()) {
    if (line === '封印されたオプション') { applied.push('錬成' + (i + 1) + ' 封印'); continue; }
    const slot = record.opSlots?.find(s => s.slotKind === 'nxop' && s.pos === i);
    const template = slot && shopNativeTemplate(loader, slot);
    const fixed = record.nonstandard?.fixedLines?.[i];
    if (i === entry.nxUnlockedCount && (fixed && compact(line) === compact(fixed) ||
        template && slot.vals && inverseShopNative(template, slot.vals, line, slot.opId))) {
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
      if (seiren.shopObservedSeiren) throw Error();
      entry.seirenOps = seiren.seirenOps;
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
  const known = new Set(['基本情報', '非規格', '称号オプション情報', '錬成オプション情報', '製錬情報', '魔力注入']);
  for (const [group, rows] of groups) if (!known.has(group)) missing.push(...rows.map(line => group + ' ' + line));
  return { record, entry, applied, missing };
}

export async function previewEquipment(file, loader, getItem, getScrolls) {
  return equipmentCandidate(await readEquipmentFile(file), loader, getItem, getScrolls);
}
