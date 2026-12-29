


import { buildNpcopSlot, validateNpcAttachments } from './npcop_enhancement.js';
import { newInventoryItem } from './inventory.js';
import { Op, iterateAllOps } from './item_api.js';
import { getLoader } from './item_api.js';
import { buildBfopSlot } from './bf_options.js';
import { buildOpConvertSlot } from './op_convert.js';

import { resolveSeirenEffect } from './seiren_effects.js';
const STAT_KEYS = ['str', 'agi', 'con', 'int', 'wiz', 'chs', 'luc'];




export function seirenUnlockedCount(stage) {
  const s = Math.max(0, Math.min(15, Number(stage) || 0));
  if (s >= 15) return 4;
  if (s >= 10) return 3;
  if (s >= 5)  return 2;
  if (s >= 1)  return 1;
  return 0;
}


export function makeItem(state, itemRecord, opts = {}) {
  if (!itemRecord || itemRecord.id !== state.itemId) {
    return null;
  }
  const inv = newInventoryItem(state.itemId);
  if (state.incusedRingLv != null) inv.incusedRingLv = Math.max(1, Math.min(30, Number(state.incusedRingLv) | 0));

  
  const stRev = state.revisions || [null, null, null];
  inv.revisions[0] = normalizeRev(stRev[0]);
  inv.revisions[1] = normalizeRev(stRev[1]);
  inv.revisions[2] = normalizeRev(stRev[2]);

  
  if (Array.isArray(itemRecord.revisions)) {
    for (let i = 0; i < 3; i++) {
      if (inv.revisions[i] == null && Array.isArray(itemRecord.revisions[i])) {
        inv.revisions[i] = itemRecord.revisions[i][0] ?? null;
      }
    }
  }

  
  inv.exRevision         = state.exRevision != null ? state.exRevision : null;
  inv.durabilityRevision = state.durability != null ? state.durability : null;


  

  const opEntries = state.ops || [null, null, null];
  if (!state.opsOff) {
    const loader = getLoader();
    validateNpcAttachments(opEntries, loader.optionPrefix, itemRecord, loader.master);
    for (let k = 0; k < 3; k++) {
      const e = opEntries[k];
      if (e == null) continue;
      if (e.npcEnhancement != null) {
        const loader = getLoader();
        inv.ops[k] = { ...buildNpcopSlot(e, e.npcEnhancement.stage, e.npcEnhancement.stat, loader.optionPrefix, itemRecord, k, loader.master), source: 'ui.op' };
        continue;
      }
      if (typeof e === 'object' && e.familyId != null && e.familyId >= 0) {
        const slot = { familyId: Number(e.familyId), source: 'ui.op' };
        if (e.addValue != null || e.divisor != null) {
          slot.addValue = numOrZero(e.addValue);
          slot.divisor  = numOrZero(e.divisor) || 1;
        } else {
          slot.value = numOrZero(e.value);
        }
        if (e.jobIdx != null) slot.jobIdx = Number(e.jobIdx);

        
        if (e.rowId != null) slot.rowId = Number(e.rowId);
        
        if (e.name) slot.name = String(e.name);
        inv.ops[k] = slot;
      }
    }
  }


  

  

  

  
  inv.seirenStage = Math.max(0, Math.min(15, Number(state.seirenStage) || 0));
  const seirenOps = state.seirenOps || [];
  const unlocked = seirenUnlockedCount(inv.seirenStage);
  for (let k = 0; k < 5; k++) {
    if (k >= unlocked) { inv.seirenOps[k] = null; continue; }
    const e = seirenOps[k];
    if (e == null || typeof e !== 'object') { inv.seirenOps[k] = null; continue; }
    const slot = { source: 'ui.seiren' };
    if (e.displayOnly || e.familyId == null || e.familyId < 0) {
      
      if (!e.seirenName && !e.name) { inv.seirenOps[k] = null; continue; }
      const effect = resolveSeirenEffect(e);
      if (effect === e) {
        slot.familyId = -1;
        slot.displayOnly = true;
      } else if (effect.stats) {
        slot.stats = [...effect.stats];
      } else {
        slot.statId = effect.statId;
      }
      if (e.value    != null) slot.value    = numOrZero(e.value);
    } else {
      slot.familyId = Number(e.familyId);
      if (e.addValue != null || e.divisor != null) {
        slot.addValue = numOrZero(e.addValue);
        slot.divisor  = numOrZero(e.divisor) || 1;
      } else {
        slot.value = numOrZero(e.value);
      }
      if (e.jobIdx != null) slot.jobIdx = Number(e.jobIdx);
    }
    
    if (e.name)        slot.name        = String(e.name);
    if (e.seirenSel)   slot.seirenSel   = String(e.seirenSel);
    if (e.seirenName)  slot.seirenName  = String(e.seirenName);
    if (e.seirenTier)  slot.seirenTier  = String(e.seirenTier);
    inv.seirenOps[k] = slot;
  }


  

  

  
  
  if (typeof state.nxUnlockedCount === 'number') {
    inv.nxUnlockedCount = Math.max(0, Math.min(4, state.nxUnlockedCount));
  } else {
    inv.nxUnlockedCount = 4;
  }
  const nxOps = state.nxUnlockedOps || [];
  for (let k = 0; k < 4; k++) {
    const e = nxOps[k];
    if (!e) { inv.nxUnlockedOps[k] = null; continue; }
    
    if (e.name && e.value != null) {
      inv.nxUnlockedOps[k] = buildOpConvertSlot(
        { name: e.name, value: e.value },
        e.converter || 'normal',
      );
      continue;
    }
    
    if (e.id) {
      const slot = buildBfopSlot({
        id:    String(e.id),
        grade: (e.grade === 'white') ? 'white' : 'black',
        tier:  e.tier || 'top',
      });
      if (slot) {
        slot.source = 'nx.unlocked';
        slot._nxConverted = true;
      }
      inv.nxUnlockedOps[k] = slot;
      continue;
    }
    inv.nxUnlockedOps[k] = null;
  }


  

  if (state.bfop && state.bfop.id) {
    inv.bfop = buildBfopSlot(state.bfop);
  } else {
    inv.bfop = null;
  }


  
  
  if (state.nxActive === false) {
    inv.nxActive = false;
  } else {
    inv.nxActive = !!itemRecord.nxAvailable;
  }

  
  inv.daybreak = !!state.daybreak;

  
  inv.reqStatOverride = computeReqStatOverride(itemRecord, inv);

  
  if (opts.inventory) {
    return opts.inventory.add(inv);
  }
  return inv;
}


export function computeReqStatOverride(itemRecord, inv) {
  
  const result = Object.fromEntries(STAT_KEYS.map((k) => [k, null]));

  const reqSt     = (itemRecord.req && itemRecord.req.st)     || {};
  const reqStType = (itemRecord.req && itemRecord.req.stType) || [];

  const loader = getLoader();
  const fixedCapRule =
    loader && loader.master && loader.master.statTypes &&
    loader.master.statTypes.statTargetCodeMap &&
    loader.master.statTypes.statTargetCodeMap.fixedCap;

  if (!fixedCapRule) return result;

  let nxReduction = 0;
  if (itemRecord.opSlots?.some(slot => slot?.opId === 364)) {
    for (const {op,source} of iterateAllOps(inv,itemRecord)) {
      if (source === 'item.nxoption' && op.opId === 364) nxReduction += numOrZero(op.vals?.[0]);
    }
  }

  for (let i = 0; i < STAT_KEYS.length; i++) {
    const statId = STAT_KEYS[i];
    const reqST  = reqSt[statId];
    if (reqST == null || reqST === 0) continue;

    
    let reqSTTemp = reqST;
    const t = reqStType[i];
    if (t === 1) reqSTTemp *= numOrZero(inv.revisions[0]);
    if (t === 2) reqSTTemp *= numOrZero(inv.revisions[1]);


    
    
    let fixST = null;
    for (const { op, source } of iterateAllOps(inv, itemRecord)) {
      const baseOp = Op.resolveBase(op.opId);
      if (!baseOp) continue;
      
      if (source === 'item.base' && baseOp.baseStat) continue;
      if (!matchesFixedCapForStat(baseOp.statTargetCode, i, fixedCapRule)) continue;

      let fixSTTemp;
      if (typeof source === 'string' && source.startsWith('item.')) {
        
        fixSTTemp = resolveFixSTByOPType(
          op.vals ? op.vals[3] : undefined,
          op.vals ? op.vals[4] : undefined,
          inv
        );
      } else {
        
        fixSTTemp = numOrZero(op.revisions && op.revisions[0]);
      }

      if (fixST == null || fixSTTemp > fixST) fixST = fixSTTemp;
    }

    
    if (fixST != null && fixST > 0 && fixST < reqSTTemp) {
      result[statId] = fixST;
    }
    if (nxReduction > 0) {
      const reduced = Math.max(0, reqSTTemp - nxReduction);
      result[statId] = Math.min(result[statId] ?? reqSTTemp, reduced);
    }
  }

  return result;
}



function normalizeRev(v) {
  if (v == null || v === '' || Number.isNaN(Number(v))) return null;
  return Number(v);
}

function numOrZero(v) {
  if (v == null || Number.isNaN(Number(v))) return 0;
  return Number(v);
}


function matchesFixedCapForStat(targetCode, statIndex, rule) {
  if (targetCode == null) return false;
  if (targetCode < rule.range[0] || targetCode > rule.range[1]) return false;
  const offset = rule.offset != null ? rule.offset : rule.range[0];
  const stride = rule.stride || 1;
  const idx = Math.floor((targetCode - offset) / stride);
  return idx === statIndex;
}


function resolveFixSTByOPType(opType, opValue, inv) {
  switch (opType) {
    case 0: return numOrZero(opValue);
    case 1: case 4: case 21: case 22: case 24: case 31: case 32:
      return numOrZero(inv.revisions[0]);
    case 2: case 23: case 25:
      return numOrZero(inv.revisions[1]);
    default:
      return 0;
  }
}

