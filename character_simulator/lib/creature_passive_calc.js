'use strict';

globalThis.CreaturePassiveCalc = (() => {
  const CREATURE_GR_OVERRIDES = {
    '0269': { main: { id: '40', lv: 30 }, sub1: { id: '41', lv: 15 }, sub2: { id: '19', lv: 15 }, sub3: { id: '51', lv: 15 } },
    '0270': { main: { id: '43', lv: 30 }, sub1: { id: '77', lv: 15 }, sub2: { id: '46', lv: 15 }, sub3: { id: '53', lv: 15 } },
    '0271': { main: { id: '87', lv: 30 }, sub1: { id: '20', lv: 15 }, sub2: { id: '46', lv: 15 }, sub3: { id: '70', lv: 15 } },
  };

  function creatureEffect(info, k, lv, optionText, baseOptionText) {
    const number = raw => String(raw ?? '').trim() && Number.isFinite(Number(raw)) ? Number(raw) : null;
    const req = number(info?.[`op${k}_reqlv`]);
    if (req === 0) return null;
    const flag = number(info?.[`flag_${k}`]);
    const id = number(info?.[`opid_${k}`]);
    const text = (flag ? optionText : baseOptionText)?.[id];
    const row = { status: 'missing', req, flag, id, text };
    if (!Number.isInteger(req) || req < 1 || ![0, 1].includes(flag) || id == null) return row;
    if (lv < req) {
      if (text) row.status = 'condition';
      return row;
    }
    const values = [0, 1, 2].map(i => number(info[`opvalue_${k}_${i}_${lv}`]));
    if (values.some((v, i) => v == null && (i === 0 || (!flag && i === 1) || text?.includes('[' + i + ']')))) return row;
    row.values = values;
    if (text) row.status = 'unsupported';
    return row;
  }

  function nativeRoles(row, passives) {
    const id = String(row.id).padStart(4, '0');
    const skill = index => ({
      id: row['skill_' + index + '_id'],
      lv: /^\d+$/.test(row['skill_' + index + '_lv']) ? Number(row['skill_' + index + '_lv']) : NaN
    });
    const roles = CREATURE_GR_OVERRIDES[id] || {
      main: skill(0), sub1: skill(2), sub2: skill(3), sub3: null
    };
    for (const part of Object.values(roles)) {
      if (part && (!Object.hasOwn(passives, part.id) || !Number.isInteger(part.lv))) {
        throw Error('クリーチャーとパッシブのデータが一致しません');
      }
    }
    return roles;
  }

  function aggregate(slots, resolve) {
    const merged = new Map();
    slots.forEach((slot, index) => {
      if (!slot) return;
      for (const role of ['main', 'sub1', 'sub2', 'sub3']) {
        if (role === 'main' && index !== 0) continue;
        const part = resolve(slot, role);
        if (!part) continue;
        const { passiveId, baseLv, awakenLv = 0, transcendLv = 0 } = part;
        if (passiveId == null || passiveId === '' || !Number.isInteger(Number(passiveId))
            || ![baseLv, awakenLv, transcendLv].every(n => Number.isInteger(n) && n >= 0)) continue;
        const key = String(passiveId);
        const entry = merged.get(key) || { passiveId: key, total: 0, contributions: [] };
        entry.total += baseLv + awakenLv + transcendLv;
        entry.contributions.push({ slot: index, creatureId: slot.id, role, baseLv, awakenLv, transcendLv });
        merged.set(key, entry);
      }
    });
    return Array.from(merged.values(), entry => {
      const slv = Math.min(entry.total, 50);
      return { ...entry, slv, excess: entry.total - slv };
    });
  }

  return Object.freeze({ nativeRoles, aggregate, creatureEffect });
})();
