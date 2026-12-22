








const STAT_KEYS = ['str', 'agi', 'con', 'int', 'wiz', 'chs', 'luc'];


export function newInventoryItem(itemId, overrides = {}) {
  
  const inv = {
    slotIndex:          -1,
    itemId,
    revisions:          [null, null, null],
    exRevision:         null,
    durabilityRevision: null,

    ops:                [null, null, null],

    nxActive:           false,

    
    nxUnlockedCount:    4,
    nxUnlockedOps:      [null, null, null, null],

    customBaseOps:      [null, null, null, null, null],

    bfop:               null,
    blueprint:          null,

    seirenStage:        0,
    seirenOps:          [null, null, null, null, null],

    customOps:          {},

    daybreak:           false,
    equippedSlot:       null,
    jobMismatch:        false,

    reqStatOverride:    Object.fromEntries(STAT_KEYS.map((k) => [k, null])),
  };
  return Object.assign(inv, overrides);
}


export function equipmentCost(items) {
  let sum = 0n, scale = 0, missing = 0;
  for (const item of new Set(items)) {
    if (!item.equippedSlot) continue;
    if (item.ingotPrice === undefined) { missing++; continue; }
    const [base, exponent = '0'] = String(item.ingotPrice).split('e');
    const [whole, fraction = ''] = base.split('.');
    const places = fraction.length - Number(exponent);
    const next = Math.max(scale, places);
    sum = sum * 10n ** BigInt(next - scale)
      + BigInt(whole + fraction) * 10n ** BigInt(next - places);
    scale = next;
  }
  const digits = String(sum).padStart(scale + 1, '0');
  const total = scale ? (digits.slice(0, -scale) + '.' + digits.slice(-scale)).replace(/\.?0+$/, '') : digits;
  return { total, missing };
}


export class Inventory {
  
  constructor(maxSlots = null) {
    
    this._slots = [];
    this._maxSlots = maxSlots;
    this.restoreGroups();
  }

  
  restoreGroups(data) {
    this.groups = data ? structuredClone(data) : { favorites: [], recent: [], sets: [], active: -1 };
  }

  snapshotGroups() {
    return structuredClone(this.groups);
  }

  favoritesFor(job, edit = false) {
    const groups = this.groups;
    if (edit) {
      groups.favoritesByJob ??= {};
      groups.favoritesByJob[job] ??= groups.favorites.slice();
    }
    return groups.favoritesByJob?.[job] ?? groups.favorites;
  }

  duplicateSet() {
    const groups = this.groups;
    const source = groups.sets[groups.active];
    if (!source || groups.sets.length >= 100) return false;
    const names = new Set(groups.sets.map(set => set.name));
    for (let n = 1; ; n++) {
      const suffix = ' コピー' + (n === 1 ? '' : n);
      const name = source.name.slice(0, 32 - suffix.length).replace(/[\uD800-\uDBFF]$/, '') + suffix;
      if (names.has(name)) continue;
      groups.active = groups.sets.push({ name, slots: source.slots.slice() }) - 1;
      return true;
    }
  }

  forgetSlot(idx) {
    for (const list of [this.groups.favorites, this.groups.recent,
      ...Object.values(this.groups.favoritesByJob || {}), ...this.groups.sets.map(s => s.slots)]) {
      const at = list.indexOf(idx);
      if (at >= 0) list.splice(at, 1);
    }
  }

  
  add(inv) {
    const idx = this.findEmptySlot();
    if (idx == null) return null;
    inv.slotIndex = idx;
    this._slots[idx] = inv;
    this.groups.recent.unshift(idx);
    if (this.groups.recent.length > 12) this.groups.recent.pop();
    return inv;
  }

  
  addAt(inv, idx) {
    if (!Number.isInteger(idx) || idx < 0 || (this._maxSlots != null && idx >= this._maxSlots)) return null;
    if (this._slots[idx] != null) return null;
    inv.slotIndex = idx;
    this._slots[idx] = inv;
    return inv;
  }

  
  findEmptySlot() {
    for (let i = 0; i < this._slots.length; i++) {
      if (this._slots[i] == null) return i;
    }
    if (this._maxSlots != null && this._slots.length >= this._maxSlots) return null;
    return this._slots.length;
  }

  
  get(idx) {
    return this._slots[idx] || null;
  }

  
  remove(idx) {
    if (this.get(idx)) {
      this.forgetSlot(Number(idx));
      this._slots[idx] = null;
    }
  }

  
  size() {
    let n = 0;
    for (const s of this._slots) if (s != null) n++;
    return n;
  }

  
  *items() {
    for (const s of this._slots) {
      if (s != null) yield s;
    }
  }
}
