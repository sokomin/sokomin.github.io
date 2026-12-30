import { SLOT_DEFINITIONS } from './preset_codec.js';
import { isWeaponJobAllowed, resolveEquipSlot, resolveItemPart } from './slot_resolver.js';

const SLOTS = new Set(SLOT_DEFINITIONS.map(({ id }) => id));

export class EquipmentSetError extends Error {}

export async function planEquipmentSet(inventory, set, character, getItem, areaRing, { validOnly = false } = {}) {
  const slots = set ? set.slots : [...inventory.items()].filter(i => i.equippedSlot).map(i => i.slotIndex);
  if (set && !slots.length) throw new EquipmentSetError('セットに装備がありません');
  if (slots.length > SLOTS.size) throw new EquipmentSetError('一度に装着できるのは19個までです');
  const partial = set && validOnly;
  const used = new Map();
  const entries = [];
  let ring = 0;
  for (const index of partial ? [...slots].sort((a, b) => a - b) : slots) {
    const original = inventory.get(index);
    const item = original && await getItem(original.itemId);
    if (!item) throw new EquipmentSetError('装備が見つかりません');
    const inv = structuredClone(original);
    if (set) {
      if (resolveItemPart(item) === 9) {
        if (!areaRing(inv.itemId) && ring >= 10) throw new EquipmentSetError('指輪は10個までです');
        inv.equippedSlot = areaRing(inv.itemId) ? 'ring_9' : 'ring_' + ring++;
      } else inv.equippedSlot = resolveEquipSlot(item, character);
    }
    const slot = inv.equippedSlot;
    if (validOnly && slot == null && !isWeaponJobAllowed(item, character)) {
      entries.push({ inv, item });
      continue;
    }
    if (!SLOTS.has(slot)) throw new EquipmentSetError('この職業で装着できない装備があります');
    const entry = { inv, item };
    const first = used.get(slot);
    if (first) {
      if (!partial) throw new EquipmentSetError('装備部位が重複しています');
      first.duplicateSlot = entry.duplicateSlot = SLOT_DEFINITIONS.find(s => s.id === slot).label;
    } else used.set(slot, entry);
    entries.push(entry);
  }
  return entries.sort((a, b) => a.inv.slotIndex - b.inv.slotIndex);
}

export function presetsForJob(data, job) {
  return (data?.presets || []).filter((preset) => preset.job === Number(job));
}

export function defaultPresetForJob(data, job) {
  const choices = presetsForJob(data, job);
  return choices.find((preset) => preset.default) || choices[0] || null;
}

export function validateEquipmentPresets(data) {
  if (data?.version !== 1 || !Array.isArray(data.presets)) throw Error('装備セットの形式が不正です');
  const ids = new Set();
  for (const preset of data.presets) {
    if (!preset.id || ids.has(preset.id) || !Number.isInteger(preset.job) || preset.job < 0 || preset.job > 25
        || preset.rank !== 'bai' || !preset.label || !preset.jobName) throw Error('装備セットの職業・識別子が不正です');
    ids.add(preset.id);
    const slots = new Set();
    if (!Array.isArray(preset.inventory) || preset.inventory.length !== SLOTS.size) throw Error('装備セットは19枠必要です');
    for (const entry of preset.inventory) {
      if (!Number.isInteger(entry.itemId) || !SLOTS.has(entry.equippedSlot) || slots.has(entry.equippedSlot)) {
        throw Error('装備セットのアイテム・装着枠が不正です');
      }
      slots.add(entry.equippedSlot);
    }
  }
  for (let job = 0; job < 26; job++) {
    if (presetsForJob(data, job).filter((preset) => preset.default).length !== 1) throw Error('職業ごとの標準セットが必要です');
  }
  return data;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
}

function signature(inv, serialize) {
  const { slotIndex, equippedSlot, ...equipment } = serialize(inv);
  return JSON.stringify(canonical(equipment));
}

function presetTab(groups, title, prepared) {
  const label = title.trim().slice(0, 32);
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? '' : '（' + n + '）';
    const name = label.slice(0, 32 - suffix.length) + suffix;
    const existing = groups.sets.findIndex(set => set.name === name);
    if (existing < 0) {
      if (groups.sets.length >= 100) throw Error('装備セットは100件までです');
      return { name };
    }
    const slots = groups.sets[existing].slots;
    if (slots.length === prepared.length &&
        prepared.every(({ inv, reused }, i) => reused && inv.slotIndex === slots[i])) return { existing };
  }
}

export async function distributeEquipmentPreset({ entries, inventory, restore, serialize, maxSlots, tabName }) {
  const available = new Map();
  const requested_min = new Set(entries.map(entry => entry.itemId));
  for (const inv of inventory.items()) {
    if (!requested_min.has(inv.itemId)) continue;
    const key = signature(inv, serialize);
    if (!available.has(key)) available.set(key, []);
    available.get(key).push(inv);
  }
  const prepared = [];
  for (const entry of entries) {
    const restored = await restore(entry);
    if (!restored) throw Error(`装備セットの${prepared.length + 1}点目を復元できません`);
    const match = available.get(signature(restored, serialize))?.shift();
    prepared.push({ inv: match || restored, slot: entry.equippedSlot || null, reused: !!match });
  }
  const additions_sokomin = prepared.filter(({ reused }) => !reused);
  if (inventory.size() + additions_sokomin.length > maxSlots) {
    throw Error(`空き枠不足: ${additions_sokomin.length}枠必要です（空き${maxSlots - inventory.size()}枠）`);
  }
  const tab = tabName && presetTab(inventory.groups, tabName, prepared);
  const recent = inventory.groups?.recent.slice();
  const added = [];
  try {
    for (const { inv } of additions_sokomin) {
      if (!inventory.add(inv)) throw Error('インベントリへ追加できません');
      added.push(inv);
    }
  } catch (error) {
    for (const inv of added) inventory.remove(inv.slotIndex);
    if (recent) inventory.groups.recent = recent;
    throw error;
  }
  if (tab) {
    const groups = inventory.groups;
    groups.active = tab.existing ?? (groups.sets.push({
      name: tab.name, slots: prepared.map(({ inv }) => inv.slotIndex),
    }) - 1);
  }
  return { prepared, added: added.length, reused: prepared.length - added.length };
}

export async function equipEquipmentPreset({ prepared, inventory, canEquip, recalculate }) {
  const previous = new Map([...inventory.items()].map((inv) => [inv, inv.equippedSlot]));
  try {
    for (const inv of inventory.items()) inv.equippedSlot = null;
    await recalculate();
    let pending = [...prepared];
    for (let pass = 0; pending.length && pass < prepared.length; pass++) {
      const next = [];
      for (const choice of pending) {
        if (!choice.slot || !SLOTS.has(choice.slot) || !await canEquip(choice.inv, choice.slot)) next.push(choice);
        else choice.inv.equippedSlot = choice.slot;
      }
      if (next.length === pending.length) break;
      await recalculate();
      pending = next;
    }
    return prepared.filter(({ inv }) => inv.equippedSlot).length;
  } catch (error) {
    for (const [inv, slot] of previous) inv.equippedSlot = slot;
    throw error;
  }
}

export function comparisonValues(a, b, key, unit, goal) {
  const damage = key === 'expected' || key === 'dps';
  const mismatch = damage && (!a?.context || a.context !== b?.context);
  const [x, y] = [a, b].map(side => {
    const value = side?.values?.[key];
    return mismatch || !Number.isFinite(value) ? null : unit === '%' ? value : Math.round(value);
  });
  const gap = value => value == null || !Number.isFinite(goal) ? null : value - goal;
  return [x, y, x == null || y == null ? null : y - x, gap(x), gap(y)];
}
