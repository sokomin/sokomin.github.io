import { restoreShopAvailability, preserveShopNative, restoreShopGameCorrections, preserveShopNx, restoreShopBf, restoreShopSeiren, renderShopBfEditor, renderShopNxSelection, shopItemRecord, renderShopGameNative } from './market_shop.js';
import { OpPrefix, Item } from './item_api.js';
import { formatOpText } from './op_text_formatter.js';
import { nativeOptionExtra, matchesOption } from './native_option_defs.js';
import { IncusedRing, TrialIncusedRing, FateIncusedEquipment, IncusedEarring, SennoKisekiIncusedEquipment, YatikanuIncusedArmor, ChaosIncusedRing } from './incused_equipment.js';
import { computeRequiredLvBreakdown } from './req_lv.js';
import { calcOpValue } from './op_calc.js';
import { npcEffect, npcSource, buildNpcopSlot, renderNpcopControls, npcAttachment, npcAttachmentIssue, isNpcopSlot, validateNpcAttachments, removeOptionAt } from './npcop_enhancement.js';
import { getEffectiveLv } from './character.js';
import { getBaseOpDef as ultGetBaseOpDef, BASE_OP_DEFS as ULT_BASE_OP_DEFS, isUltDeepGreen, buildBaseOpSlots as ultBuildBaseOpSlots } from './ult_deep_green.js';
import { TIER_LABELS as ABR_TIER_LABELS, isAreaBossRing, getBaseOpDef as abrGetBaseOpDef, getRingMeta as abrGetRingMeta, formatValue as abrFormatValue, getOpsForRing as abrGetOpsForRing, buildBaseOpSlots as abrBuildBaseOpSlots } from './area_boss_ring.js';
import { TIER_LABELS as ARCANA_TIER_LABELS, TABLE_LABELS as ARCANA_TABLE_LABELS, getDef as arcanaGetDef, formatValue as arcanaFormatValue, isArcana, getDefs as arcanaGetDefs, buildBaseOpSlot as arcanaBuildBaseOpSlot } from './arcana.js';
import { BF_TIER_LABELS, BF_TIER_COLORS, BF_GRADE_LABELS, getBfOption, getBfRange, formatBfOption, listBfOptionsForGrade } from './bf_options.js';
import { getSetOpDef } from './set_op_bonus.js';
import { resolveEquipSlot, optionEquipKind } from './slot_resolver.js';
import { makeItem, seirenUnlockedCount } from './make_item.js';
import { loadOpConvertData } from './op_convert.js';

export function createItemUI({
  loader, $, esc, optionTemplateDisplayText, optionDisplayName, optionDisplayEffect,
  formatOpConvertNameValue, jobNameById, STAT_KEYS, scrollById, NONSTANDARD_GRADE_LIMITS,
  isNonstandardItem, nonstandardBaseLabel, NONSTANDARD_OPEN_CONVERTER_LABELS,
  formatNonstandardOpenSlotLine, resolveOpDisplayInfo, getSeirenFamilyUnit, stripGameTags,
  formatPrefixEffect, formatPrefixRatioEffect, getItemIconUrl, equipmentLimitText, kindName,
  reportEquipmentSlotEntries, AncientIncusedRing, formState, inventory, scrollAllowedForItem,
  scrollsForItem, refreshScrollTypeOptions, isScrollableForItem, isBfTargetForItem, isNxFormItem,
  getNonstandardOpenPart, nonstandardOpenOptionByKey, listNonstandardOpenOptionsForSlot,
  formatNonstandardOpenOptionLabel, buildNonstandardOpenSlot, listConvertOptionsForSlot,
  formatConvertOpForDropdown, loadSeirenData, isSeirenTarget, buildSeirenOptionList,
  applySeirenSelection, mismatchLabel, readCharacter, buildOpSearchIndex, opFilters, filteredOpSearch, opDisplayLabel,
  extractEffectRange, extractRatioRanges, restoreDamageRange, renderEquipmentCost, bag, removeLoggedItem,
  recalcAll, reportEquippedDisplayName, logWork, scheduleAutosave, notify, Relic, live,
}) {
function buildItemDetailHtml(inv, rec, character) {
  rec = shopItemRecord(inv, rec);
  if (!rec) return '';
  const iconUrl = getItemIconUrl(rec.imgId) || '';
  const kindStr = kindName(rec.kind);
  
  const GRADE_NAMES = { 3:'エクセレント', 4:'ユニーク', 5:'DXユニーク', 6:'ULTユニーク', 7:'ユニークNx', 8:'DXユニークNx', 9:'ULTユニークNx' };
  const gradeStr = GRADE_NAMES[rec.grade] || '';

  let html = '';
  html += `<div class="idp-header">`;
  html += `<img src="${iconUrl}" alt="" onerror="this.style.visibility='hidden'">`;
  const metaParts = [kindStr, gradeStr].filter(Boolean).join(' / ');
  html += `<div class="idp-title"><span class="idp-title-main">${esc(stripGameTags(rec.name))}</span><span class="idp-title-meta">${esc(metaParts)}</span></div>`;
  html += `</div>`;

  html += `<div class="idp-section-title">&lt;基本情報&gt;</div>`;
  const nonstandardBaseLines = rec.nonstandard && Array.isArray(rec.nonstandard.baseLines)
    ? rec.nonstandard.baseLines.map((line) => String(line || '').trim()).filter(Boolean)
        .filter((line) => Number(rec.kind) !== 2 || !/^射程距離(?:\s|$)/.test(line))
    : [];
  if (nonstandardBaseLines.length === 0) {
    if (rec.durability != null) {
      html += `<span class="idp-row"><span class="idp-key">耐久力</span> <span class="idp-val">${rec.durability}</span></span>`;
    }
    const countLimit = equipmentLimitText(rec.id);
    if (countLimit) html += '<span class="idp-row">着用数制限 ' + countLimit + '</span>';
    if (rec.combat && (rec.combat.atkMin || rec.combat.atkMax)) {
      const spdSec = rec.combat.speed ? (rec.combat.speed / 100).toFixed(2) + '秒' : '';
      html += `<span class="idp-row"><span class="idp-key">攻撃力</span> <span class="idp-val">${rec.combat.atkMin}~${rec.combat.atkMax}</span>${spdSec ? ` (${spdSec})` : ''}</span>`;
      if (Number(rec.kind) !== 2 && rec.combat.range != null) {
        html += `<span class="idp-row"><span class="idp-key">射程距離</span> <span class="idp-val">${rec.combat.range}</span></span>`;
      }
    }
    if (rec.combat && rec.combat.def != null) {
      html += `<span class="idp-row"><span class="idp-key">防御力</span> <span class="idp-val">+${rec.combat.def}</span></span>`;
    }
  }
  
  const LvTemp = getEffectiveLv(character);

  const isIncusedRingItem = IncusedRing.isIncusedRingId(rec.id);
  const isYatikanuIncusedArmor = YatikanuIncusedArmor.isTargetId(rec.id);
  const isAncientIncusedRing = AncientIncusedRing.isTargetId(rec.id);
  const isChaosIncusedRing = ChaosIncusedRing.isTargetId(rec.id);
  const isTrialIncusedRing = TrialIncusedRing.isTargetId(rec.id);
  const isFateIncusedEquipment = FateIncusedEquipment.isTargetId(rec.id);
  const isSennoKisekiIncusedEquipment = SennoKisekiIncusedEquipment.isTargetId(rec.id);
  const isIncusedEarring = IncusedEarring.isTargetId(rec.id);
  const incusedLv = isIncusedRingItem ? IncusedRing.clampLv(inv?.incusedRingLv ?? 1) : 1;
  const yatikanuLv = isYatikanuIncusedArmor ? YatikanuIncusedArmor.clampLv(inv?.incusedRingLv ?? 1) : 1;
  const ancientLv = isAncientIncusedRing ? AncientIncusedRing.clampLv(inv?.incusedRingLv ?? 1) : 1;
  const chaosLv = isChaosIncusedRing ? ChaosIncusedRing.clampLv(inv?.incusedRingLv ?? 1) : 1;
  const trialLv = isTrialIncusedRing ? TrialIncusedRing.effectiveLv(rec.id, inv?.incusedRingLv ?? 1) : 1;
  const fateLv = isFateIncusedEquipment ? FateIncusedEquipment.clampLv(inv?.incusedRingLv ?? 1) : 1;
  const sennoLv = isSennoKisekiIncusedEquipment ? SennoKisekiIncusedEquipment.clampLv(inv?.incusedRingLv ?? 1) : 1;
  const earringLv = isIncusedEarring ? IncusedEarring.clampLv(inv?.incusedRingLv ?? 1) : 1;
  for (const slot of (rec.opSlots || [])) {
    if (slot.slotKind !== 'base') continue;

    if (isYatikanuIncusedArmor && slot.pos === 0) {
      const def = YatikanuIncusedArmor.getDef(rec.id);
      html += `<span class="idp-op is-base">- ${esc(`刻印レベル ${yatikanuLv}`)}</span>`;
      if (def) html += `<span class="idp-op is-base">- ${esc(`刻印属性 [${def.attr}]`)}</span>`;
      continue;
    }
    if (isAncientIncusedRing && slot.pos === 0) {
      html += `<span class="idp-op is-base">- ${esc(`刻印レベル ${ancientLv}`)}</span>`;
      continue;
    }
    if (isChaosIncusedRing) {
      if (slot.pos === 0) html += `<span class="idp-op is-base">- ${esc(`刻印レベル ${chaosLv}`)}</span>`;
      continue;
    }

    if (isTrialIncusedRing) {
      if (slot.pos === 0) html += `<span class="idp-op is-base">- ${esc(`刻印レベル ${trialLv}`)}</span>`;
      continue;
    }
    if (isFateIncusedEquipment) {
      if (slot.pos === 0) html += `<span class="idp-op is-base">- ${esc(`刻印レベル ${fateLv}`)}</span>`;
      continue;
    }
    if (isSennoKisekiIncusedEquipment) {
      if (slot.pos === 0) html += `<span class="idp-op is-base">- ${esc(`刻印レベル ${sennoLv}`)}</span>`;
      continue;
    }
    if (isIncusedEarring) {
      if (slot.pos === 0) html += `<span class="idp-op is-base">- ${esc(`刻印レベル ${earringLv}`)}</span>`;
      continue;
    }

    if (isIncusedRingItem) {
      if (Number(slot.opId) === 773) {
        const line = IncusedRing.getDef(rec.id).variableLine(incusedLv);
        html += `<span class="idp-op is-base">- 刻印レベル ${incusedLv}</span><span class="idp-op is-base">- ${esc(line)}</span>`;
        continue;
      }
      if (slot.pos === 0) {
        
        const tpl = optionTemplateDisplayText(slot.opId, 'item.base');
        if (!tpl) continue;
        const opHtml = formatOpText(tpl, [incusedLv], [0,0,0,0]);
        html += `<span class="idp-op is-base">- ${opHtml}</span>`;
        continue;
      }
      if (slot.pos === 1) {
        const def = IncusedRing.getDef(rec.id);
        if (def && typeof def.variableLine === 'function') {
          html += `<span class="idp-op is-base">- ${esc(def.variableLine(incusedLv))}</span>`;
          continue;
        }
      }
    }

    const tpl = optionTemplateDisplayText(slot.opId, 'item.base');
    if (!tpl) continue;
    let args = slot.vals || [];
    const calc = calcOpValue(slot, inv, 'item.base', LvTemp, character);
    if (inv && Number(rec.id) === 14460 && Number(slot.opId) === 80) args = [calc.displayValue];
    if (calc && (calc.layer === 'lvLinked' || calc.layer === 'consumableLvMax')) {
      args = [calc.displayValue || 0, ...(Array.isArray(args) ? args.slice(1) : [])];
    }
    const opHtml = formatOpText(tpl, args, nativeOptionExtra(slot.opId));
    html += `<span class="idp-op is-base">- ${opHtml}</span>`;
  }

  if (nonstandardBaseLines.length > 0) {
    for (const text of nonstandardBaseLines) {
      html += `<span class="idp-op is-base">- ${esc(text)}</span>`;
    }
  }

  function resolveOpTier(familyId, family, op) {
    if (op && op.rowId != null && family && Array.isArray(family.tiers)) {
      const t = family.tiers.find((tt) => Number(tt.id) === Number(op.rowId));
      if (t) return t;
    }
    return OpPrefix.findTier(familyId, op?.value);
  }

  const unlockedCount = inv && typeof inv.nxUnlockedCount === 'number'
    ? Math.max(0, Math.min(4, inv.nxUnlockedCount))
    : 4;
  if (isYatikanuIncusedArmor) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;ヤティカヌ刻印 Lv ${yatikanuLv}&gt;</div>`;
    for (const line of YatikanuIncusedArmor.describe(rec.id, yatikanuLv, LvTemp)) {
      html += `<span class="idp-op is-base">- ${esc(line)}</span>`;
    }
  }
  if (isAncientIncusedRing) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;古代刻印 Lv ${ancientLv}&gt;</div>`;
    for (const line of AncientIncusedRing.describe(ancientLv)) {
      html += `<span class="idp-op is-base">- ${esc(line)}</span>`;
    }
  }
  if (isChaosIncusedRing) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;混沌の大地 刻印 Lv ${chaosLv}&gt;</div>`;
    for (const line of ChaosIncusedRing.describe(rec.id, chaosLv)) {
      html += `<span class="idp-op is-base">- ${esc(line)}</span>`;
    }
  }
  if (isTrialIncusedRing) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;試練のリング 刻印 Lv ${trialLv}&gt;</div>`;
    for (const line of TrialIncusedRing.describe(rec.id, inv?.incusedRingLv ?? 1)) {
      html += `<span class="idp-op is-base">- ${esc(line)}</span>`;
    }
  }
  if (isFateIncusedEquipment) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;Fate刻印装備 Lv ${fateLv}&gt;</div>`;
    for (const line of FateIncusedEquipment.describe(rec.id, fateLv)) {
      html += `<span class="idp-op is-base">- ${esc(line)}</span>`;
    }
  }
  if (isSennoKisekiIncusedEquipment) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;閃の軌跡刻印装備 Lv ${sennoLv}&gt;</div>`;
    for (const line of SennoKisekiIncusedEquipment.describe(rec.id, sennoLv, LvTemp)) {
      html += `<span class="idp-op is-base">- ${esc(line)}</span>`;
    }
  }
  if (isIncusedEarring) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;火鳥刻印イヤリング Lv ${earringLv}&gt;</div>`;
    for (const line of IncusedEarring.describe(rec.id, earringLv)) {
      html += `<span class="idp-op is-base">- ${esc(line)}</span>`;
    }
  }
  for (const slot of (rec.opSlots || [])) {
    if (slot.slotKind === 'base') continue;
    if (isIncusedRingItem && Number(slot.opId) === 774) continue;
    if (isYatikanuIncusedArmor) continue;
    if (isAncientIncusedRing) continue;
    if (isChaosIncusedRing) continue;
    if (isTrialIncusedRing) continue;
    if (isFateIncusedEquipment) continue;
    if (isSennoKisekiIncusedEquipment) continue;
    if (isIncusedEarring) continue;
    const isNx = slot.slotKind === 'nxop' || slot.slotKind === 'long_nxop';
    if (isNx && isNonstandardItem(rec)) continue;
    const nxPos = (isNx && slot.pos != null) ? Number(slot.pos) : -1;
    if (isNx && inv?.nxAvailableCount != null && nxPos >= inv.nxAvailableCount) continue;
    const observed = isNx && inv?.shopObservedNx?.find(row => row.slot === nxPos);
    if (observed) { html += `<span class="idp-op is-nx${nxPos >= unlockedCount ? ' is-sealed' : ''}">- ${esc(observed.text)} <span class="idp-nx-label">${nxPos < unlockedCount ? '[Nx]' : '[封印中]'}</span></span>`; continue; }
    
    if (isNx && nxPos >= 0 && nxPos < unlockedCount && inv && inv.nxUnlockedOps && inv.nxUnlockedOps[nxPos]) {
      const ovr = inv.nxUnlockedOps[nxPos];
      
      if (ovr.ocName) {
        const v = ovr.value ?? ovr.ocValue;
        const convLabel = ({ replica:'レプリカ', normal:'通常', improved:'改', burning:'灼熱', college:'協会' })[ovr.ocConverter] || ovr.ocConverter || '';
        
        const isLvRed = (ovr.familyId === 736) || /着用.*レベル.*減少|アイテム着用Lv.*減少/.test(ovr.ocName);
        if (isLvRed) {
          html += `<span class="idp-op is-nx">- このアイテムの着用レベル <span style="color:#ffff00">-${esc(v)}</span> <span class="idp-nx-label">[Nx変換 ${esc(convLabel)}]</span></span>`;
          continue;
        }

        const opText = formatOpConvertNameValue(ovr.ocName, v);
        html += `<span class="idp-op is-nx">- ${esc(opText)} <span class="idp-nx-label">[Nx変換 ${esc(convLabel)}]</span></span>`;
        continue;
      }
      
      const def = getBfOption(ovr.bfId);
      if (def) {
        const v = ovr.value;
        const unit = def.unit || '';
        const valTxt = (v != null) ? `+${v}${unit}` : '';
        const gradeLabel = (ovr.bfGrade === 'white') ? '白' : '黒';
        html += `<span class="idp-op is-nx">- ${esc(optionDisplayName(def.name, { source: 'bf', bfId: ovr.bfId }))} <span style="color:#ffff00">${esc(valTxt)}</span> <span class="idp-nx-label">[Nx変換 ${gradeLabel}]</span></span>`;
        continue;
      }
    }
    
    const nativeHtml = renderShopGameNative(slot, inv, loader, rec.id);
    if (nativeHtml != null) { html += nativeHtml; continue; }
    if (slot.familyId == null && slot.opId != null && Array.isArray(slot.vals)) {
      const tpl = optionTemplateDisplayText(slot.opId, isNx ? 'item.nxoption' : 'item.option');
      if (!tpl) continue;
      const opHtml = formatOpText(tpl, slot.vals, nativeOptionExtra(slot.opId));
      const sealed = isNx && nxPos >= unlockedCount;
      const label = isNx ? ` <span class="idp-nx-label">${sealed ? '[封印中]' : '[Nx]'}</span>` : '';
      html += `<span class="idp-op${isNx ? ' is-nx' : ''}${sealed ? ' is-sealed' : ''}">- ${opHtml}${label}</span>`;
      continue;
    }
    if (isNx && nxPos >= unlockedCount) {
      const info0 = resolveOpDisplayInfo(slot.familyId, slot.value);
      html += `<span class="idp-op is-nx is-sealed">- ${esc(info0.name)} <span style="font-size:10.5px">[封印中]</span></span>`;
      continue;
    }
    
    if (isNx && (slot.familyId === 736 || slot.familyId === 175)) {
      const info0 = resolveOpDisplayInfo(slot.familyId, slot.value);
      html += `<span class="idp-op is-nx">- ${esc(info0.name)} <span style="color:#ffff00">${info0.sign}${esc(info0.value)}${esc(info0.unit)}</span> <span class="idp-nx-label">[Nx]</span></span>`;
      continue;
    }
    
    const family = OpPrefix.getFamily(slot.familyId);
    if (!family) continue;
    const isRatio = family.stat?.layer === 'lvLinked';
    const isJobSkill = (slot.familyId === 103);
    let text;
    let extraClass = '';
    let tier = null;
    if (isJobSkill) {
      const targetName = (loader.master?.jobs?.[String(slot.jobIdx)]?.[1]) || '?';
      const matched = (character && character.job === slot.jobIdx);
      text = `${targetName} スキルレベル +<span style="color:#ffff00">${slot.value ?? 0}</span>`;
      if (!matched) extraClass = ' is-job-mismatch';
    } else if (isRatio) {
      const baseEffect = family.firstTierEffect || family.tiers?.[0]?.effect || '';
      text = formatPrefixRatioEffect(baseEffect, slot.addValue ?? 0, slot.divisor ?? 1);
    } else {
      tier = resolveOpTier(slot.familyId, family, slot);
      const effect = optionDisplayEffect((tier && tier.effect) || family.firstTierEffect || '', tier || slot);
      text = formatPrefixEffect(effect, slot.value);
    }
    html += `<span class="idp-op ${isNx ? 'is-nx' : ''}${extraClass}">- ${text}${isNx ? ' <span class="idp-nx-label">[Nx]</span>' : ''}</span>`;
  }
  
  const hasAppliedOps = inv && Array.isArray(inv.ops)
    && inv.ops.some((op) => op && op.familyId != null && op.familyId >= 0);
  if (isNonstandardItem(rec) && hasAppliedOps) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;付与OP&gt;</div>`;
  }
  if (inv && Array.isArray(inv.ops)) {
    for (let i = 0; i < inv.ops.length; i++) {
      const op = inv.ops[i];
      if (!op || op.familyId == null || op.familyId < 0) continue;
      const family = OpPrefix.getFamily(op.familyId);
      if (!family) continue;
      const isRatio = family.stat?.layer === 'lvLinked';
      const isJobSkill = (op.familyId === 103);
      let text;
      let extraClass = '';
      let tier = null;
      const npc = npcEffect(op, loader.optionPrefix);
      if (npc) {
        text = `${esc(npc.name)} ${esc(npc.effect)}`;
      } else if (isJobSkill) {
        const targetName = (loader.master?.jobs?.[String(op.jobIdx)]?.[1]) || '?';
        const matched = (character && character.job === op.jobIdx);
        text = `${targetName} スキルレベル +<span style="color:#ffff00">${op.value ?? 0}</span>`;
        if (!matched) extraClass = ' is-job-mismatch';
      } else if (isRatio) {
        const baseEffect = family.firstTierEffect || family.tiers?.[0]?.effect || '';
        text = formatPrefixRatioEffect(baseEffect, op.addValue ?? 0, op.divisor ?? 1);
      } else {
        tier = resolveOpTier(op.familyId, family, op);
        const effect = optionDisplayEffect((tier && tier.effect) || family.firstTierEffect || '', tier || op);
        text = op.revisions?.[1] && tier?.effect?.includes('ダメージ')
          ? esc(tier.effect.replace(/\[\d+~\d+\]~\[\d+~\d+\]$/, op.value + '~' + op.revisions[1]))
          : formatPrefixEffect(effect, op.value);
      }

      html += `<span class="idp-op is-ui${extraClass}">+ ${text} <span class="idp-ui-label">[OP${i + 1}]</span></span>`;
      
      const setDef = (op.rowId != null) ? getSetOpDef(op.rowId) : null;
      if (setDef) {
        const tierLines = setDef.tiers.map((t) => `[${t.count}] ${esc(t.effects.map((e) => {
          const tgt = (Array.isArray(e.stats) && e.stats.length) ? `${e.stats.length} 属性` : (e.statId || '?');
          const sign = (e.value > 0) ? '+' : '';
          return `${tgt} ${sign}${e.value}${e.displayOnly ? '※' : ''}`;
        }).join(' / '))}`).join('  ');
        html += `<span class="idp-op" style="margin-left:24px; color:#bcd9ff; font-size:11px">${esc(optionDisplayName(setDef.name, { familyId: op.familyId, rowId: op.rowId }))} — ${tierLines}</span>`;
      }
    }
  }

  
  if (inv && inv.seirenStage && inv.seirenStage > 0 && Array.isArray(inv.seirenOps)) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;製錬 Lv ${inv.seirenStage}&gt;</div>`;
    const tierLabel = { lower: '下級', middle: '中級', upper: '上級' };
    for (let i = 0; i < inv.seirenOps.length; i++) {
      const op = inv.seirenOps[i];
      if (!op) continue;
      const observedSeiren = inv.shopObservedSeiren?.find(row => row.index === i);
      if (observedSeiren) { html += `<span class="idp-op is-ui">${esc(observedSeiren.text)} <span class="idp-ui-label">[製錬${i + 1}]</span></span>`; continue; }
      const tierTxt = Object.hasOwn(tierLabel, op.seirenTier) ? `[${tierLabel[op.seirenTier]}] ` : '';
      const nameTxt = optionDisplayName(op.seirenName || op.name || '?', op);
      let v = (op.value != null) ? op.value
            : (op.addValue != null) ? op.addValue
            : null;
      const unit = getSeirenFamilyUnit(op.familyId);
      const valTxt = (v != null) ? `<span style="color:#ffff00">+${v}${unit}</span>` : '';
      if (op.displayOnly || op.familyId == null || op.familyId < 0) {

        html += `<span class="idp-op is-ui" style="border-left:2px solid #cbe79b; padding-left:4px; color:#a89683">+ ${tierTxt}${esc(nameTxt)} ${valTxt} <span class="idp-ui-label">[製錬${i + 1}]</span></span>`;
        continue;
      }
      html += `<span class="idp-op is-ui" style="border-left:2px solid #cbe79b; padding-left:4px">+ ${tierTxt}${esc(nameTxt)} ${valTxt} <span class="idp-ui-label">[製錬${i + 1}]</span></span>`;
    }
  }

  if (rec.nonstandard && Array.isArray(rec.nonstandard.fixedLines)) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;非規格 Nx&gt;</div>`;
    for (let i = 0; i < 4; i++) {
      const slot = inv?.nxUnlockedOps?.[i] || null;
      const line = inv?.shopObservedNx?.find(row => row.slot === i)?.text
        ?? formatNonstandardOpenSlotLine(slot, rec.nonstandard.fixedLines[i]);
      const conv = slot?.ocConverter ? String(slot.ocConverter).replace(/^nonstandard-/, '') : '';
      const convLabel = conv ? (NONSTANDARD_OPEN_CONVERTER_LABELS[conv] || conv) : '';
      const sealed = i >= (inv?.nxUnlockedCount ?? 4);
      const tag = sealed ? '[封印中]' : convLabel ? `[Nx変換 ${esc(convLabel)}]` : '[Nx]';
      html += `<span class="idp-op is-nx${sealed ? ' is-sealed' : ''}">- ${esc(line)} <span class="idp-nx-label">${tag}</span></span>`;
    }
  }
  if (inv && inv.nonstandard && Array.isArray(inv.customBaseOps)) {
    const nsLimits = NONSTANDARD_GRADE_LIMITS[inv.nonstandard.grade] || NONSTANDARD_GRADE_LIMITS.ult;
    const nsCount = Math.max(0, Math.min(5, Number(inv.nonstandard.slotCount) || 0));
    html += `<div class="idp-section-title" style="color:#cdb6e7">&lt;非規格 ${esc(nsLimits.label)} / ${nsCount}&gt;</div>`;
    for (let i = 0; i < nsCount; i++) {
      const slot = inv.customBaseOps[i];
      if (!slot || slot.source !== 'nonstandard.base') continue;
      const label = nonstandardBaseLabel(slot.nsName) || baseOpLabel(slot);
      const tierTxt = (slot.nsTier != null) ? `T${slot.nsTier}` : '';
      const v = (slot.value != null) ? slot.value : (slot.nsMax != null ? slot.nsMax : null);
      const valTxt = (v != null) ? `+${v}` : '';
      html += `<span class="idp-op is-base" style="border-left:2px solid #8f6acf; padding-left:4px">- ${esc(label)} <span style="color:#ffff00">${esc(valTxt)}</span> <span style="color:#a89eb3; font-size:11px">[${esc(tierTxt)}]</span> <span class="idp-ui-label">[NS${i + 1}]</span></span>`;
    }
  }

  if (inv && inv.ultLv != null && Array.isArray(inv.customBaseOps)) {
    html += `<div class="idp-section-title" style="color:#cbe79b">&lt;ULT 深緑 Lv ${inv.ultLv}&gt;</div>`;
    for (let i = 0; i < 3; i++) {
      const slot = inv.customBaseOps[i];
      if (!slot) continue;
      const def = slot.ultKey ? ultGetBaseOpDef(slot.ultKey) : null;
      const label = def?.label || baseOpLabel(slot);
      const v = (slot.value != null) ? slot.value : (Array.isArray(slot.vals) ? slot.vals[0] : null);
      const unit = def && def.unit ? def.unit : '';
      const sign = (v != null && v >= 0) ? '+' : '';
      const valTxt = (v != null) ? `${sign}${v}${unit}` : '?';
      html += `<span class="idp-op is-base" style="border-left:2px solid #5a8f3a; padding-left:4px">- ${esc(label)} <span style="color:#ffff00">${esc(valTxt)}</span> <span class="idp-ui-label">[ベース${i + 1}]</span></span>`;
    }
  }

  if (inv && inv.scroll && inv.scroll.id) {
    const def = scrollById(inv.scroll.id);
    if (def) {
      const stage = Math.max(1, Math.min(5, Number(inv.scroll.stage) || 1));
      const stageEntry = def.stages.find((st) => st.stage === stage) || def.stages[0];
      const stageLabel = stageEntry ? stageEntry.label : `${stage}段`;
      html += `<div class="idp-section-title" style="color:#cbe79b">&lt;魔力注入情報&gt;</div>`;
      html += `<span class="idp-op is-base" style="border-left:2px solid #cbe79b; padding-left:4px">[${esc(def.name)}] ${esc(stageLabel)}</span>`;
    }
  }

  
  if (inv && inv.bfop && inv.bfop.bfId) {
    const def = getBfOption(inv.bfop.bfId);
    if (def) {
      const grade = (inv.bfop.bfGrade === 'white') ? 'white' : 'black';
      const tier  = inv.bfop.bfTier || 'top';
      const gradeLabel = BF_GRADE_LABELS[grade] || grade;
      const tierLabel  = BF_TIER_LABELS[tier] || tier;
      const bfTierColor_min  = BF_TIER_COLORS[tier] || '#ffff00';
      const range = getBfRange(def.id, grade, tier);
      const v = inv.bfop.value;
      const unit = def.unit || '';
      const suppressed = !!inv.bfop._suppressed;
      const dispOnly = !!inv.bfop.isDisplayOnly;
      const heading = inv.shopObservedBf ? '異界強化' : `${gradeLabel}強化`;
      html += `<div class="idp-section-title" style="color:#cbe79b">&lt;${esc(heading)}&gt;</div>`;
      const valTxt = (v != null) ? `+${v}${unit}` : (range ? `+${range.max}${unit}` : '?');
      const tierTag = inv.shopObservedBf ? '' : `<span style="color:${bfTierColor_min}; font-size:11px">[${esc(tierLabel)}]</span>`;

      const tag = suppressed
        ? ` <span class="idp-ui-label" style="color:#d8884c">[BF制限]</span>`
        : '';
      const style = suppressed
        ? 'border-left:2px solid #d8884c; padding-left:4px; color:#a89683'
        : 'border-left:2px solid #cbe79b; padding-left:4px';
      html += `<span class="idp-op is-ui" style="${style}">+ ${esc(optionDisplayName(def.name, { source: 'bf', bfId: def.id }))} <span style="color:#ffff00">${esc(valTxt)}</span> ${tierTag}${tag}</span>`;
    }
  }

  if (inv && inv.arcana && inv.arcana.key) {
    const table = (inv.arcana.table === 'pet') ? 'pet' : 'normal';
    const tierIdx = Math.max(0, Math.min(1, Number(inv.arcana.tier) || 0));
    const heading = `アルカナ補助武器 (${ARCANA_TABLE_LABELS[table] || table})`;
    html += `<div class="idp-section-title" style="color:#cdb6e7">&lt;${esc(heading)}&gt;</div>`;
    const def = arcanaGetDef(table, inv.arcana.key);
    if (def) {
      const valTxt = arcanaFormatValue(def, tierIdx);
      const tierTxt = ARCANA_TIER_LABELS[tierIdx] || '';
      html += `<span class="idp-op is-base" style="border-left:2px solid #8f6acf; padding-left:4px">- ${esc(def.label.replace(/ \+%?$/, ''))} <span style="color:#ffff00">${esc(valTxt)}</span> <span style="color:#a89eb3; font-size:11px">[${esc(tierTxt)}]</span> <span class="idp-ui-label">[ベース1]</span></span>`;
    }
  }

  if (inv && Array.isArray(inv.customBaseOps) && inv.ultLv == null && isAreaBossRing(rec)) {
    const meta = abrGetRingMeta(rec.id);
    const heading = meta ? `${meta.boss}: ${meta.name}` : 'エリアボスリング';
    html += `<div class="idp-section-title" style="color:#e7c89b">&lt;${esc(heading)}&gt;</div>`;
    for (let i = 0; i < 3; i++) {
      const slot = inv.customBaseOps[i];
      if (!slot) continue;
      const def = slot.abrKey ? abrGetBaseOpDef(Number(rec.id), slot.abrKey) : null;
      const label = def?.label || baseOpLabel(slot);
      const tier = (slot.abrTier != null) ? Number(slot.abrTier) : 0;
      const tierTxt = ABR_TIER_LABELS[Math.max(0, Math.min(2, tier))] || '';
      const valTxt = def ? abrFormatValue(def, tier) : ((slot.value != null) ? `+${slot.value}` : '?');
      html += `<span class="idp-op is-base" style="border-left:2px solid #8f6a3a; padding-left:4px">- ${esc(label)} <span style="color:#ffff00">${esc(valTxt)}</span> <span style="color:#a89683; font-size:11px">[${esc(tierTxt)}]</span> <span class="idp-ui-label">[ベース${i + 1}]</span></span>`;
    }
  }

  if (rec.desc) {
    html += `<div class="idp-section-title">&lt;説明&gt;</div>`;
    
    const descHtml = formatOpText(rec.desc, [], [0,0,0,0]).replace(/<br \/>&nbsp;/g, '<br />');
    html += `<div class="idp-desc">${descHtml}</div>`;
  }

  if (rec.req) {
    html += `<div class="idp-section-title">&lt;要求能力値&gt;</div>`;

    const bd = computeRequiredLvBreakdown(rec, inv);
    const reqLv = bd.total;
    const effLv = LvTemp;
    const lvNg = effLv < reqLv;
    const parts = [];
    if (bd.nxRed > 0)   parts.push(`Nx -${bd.nxRed}`);
    if (bd.otherRed > 0) parts.push(`他 -${bd.otherRed}`);
    if (bd.opAdd > 0)   parts.push(`OP +${bd.opAdd}`);
    if (bd.isUM)        parts.push('UM');
    let lvDetail = '';
    if (parts.length > 0) {
      lvDetail = ` <span style="color:#888; font-size:10px">(本来 ${bd.baseLv} / ${parts.join(' / ')})</span>`;
    }
    html += `<span class="idp-row ${lvNg ? 'is-ng-row' : ''}"><span class="idp-key">レベル</span> <span class="idp-val">${reqLv}</span>${lvDetail}</span>`;
    
    if (rec.req.st) {
      const labels = { str:'力', agi:'敏捷', con:'健康', int:'知識', wiz:'知恵', chs:'カリスマ', luc:'運' };
      for (const sid of STAT_KEYS) {
        const req = rec.req.st[sid];
        if (!req) continue;
        const have = (character.stats?.equipped?.[sid]) || (character.stats?.base?.[sid]) || 0;
        const override = inv?.reqStatOverride?.[sid];
        const effective = (override != null) ? override : req;
        const ng = have < effective;
        let label = `<span class="idp-key">${labels[sid] || sid}</span> <span class="idp-val">${effective}</span>` +
                    ` <span style="color:${ng ? '#ff6666' : '#00ff66'}; font-size:10px">(現在 ${have})</span>`;
        if (override != null && override !== req) {
          label += ` <span style="color:#888; font-size:10px">(本来 ${req})</span>`;
        }
        html += `<span class="idp-row ${ng ? 'is-ng-row' : ''}">${label}</span>`;
      }
    }
    
    if (rec.req.jobType === 3 && Array.isArray(rec.req.jobs) && rec.req.jobs.length) {
      const jobNames = rec.req.jobs.map(jid => jobNameById(jid)).join(' ');
      const ng = !rec.req.jobs.includes(character.job);
      html += `<span class="idp-row ${ng ? 'is-ng-row' : ''}"><span class="idp-key">職業</span> <span class="idp-val">${esc(jobNames)}</span></span>`;
    } else if (rec.req.jobType === 1) {
      const ng = character.gender !== 1;
      html += `<span class="idp-row ${ng ? 'is-ng-row' : ''}"><span class="idp-key">性別</span> <span class="idp-val">男性</span></span>`;
    } else if (rec.req.jobType === 2) {
      const ng = character.gender !== 2;
      html += `<span class="idp-row ${ng ? 'is-ng-row' : ''}"><span class="idp-key">性別</span> <span class="idp-val">女性</span></span>`;
    }
  }

  let statusLine = '';
  if (inv) {
    if (inv.equippedSlot) {
      const label = reportEquipmentSlotEntries(character).find(([id]) => id === inv.equippedSlot)?.[1];
      statusLine = label ? `装備中（${label}）` : '装備中';
    }
    else if (!inv.canEquip) statusLine = `装着NG: ${mismatchLabel(inv.mismatchReason) || '条件未達'}`;
    else statusLine = 'インベントリ';
  }
  if (statusLine) {
    html += `<div class="idp-status">${esc(statusLine)}</div>`;
  }
  return html;
}

function baseOpLabel(slot) {
  return slot.familyId != null ? resolveOpDisplayInfo(slot.familyId, slot.value).name : '基本OP';
}

const editState = {
  ops: [{ familyId:-1, value:0 },{ familyId:-1, value:0 },{ familyId:-1, value:0 }],
  opTiers: [2, 2, 2],  
  daybreak: false,
  ultLv: 1,
  ultBaseOps: [null, null, null],
  abrSlots: [null, null, null],
  arcana: { table: 'normal', key: null, tier: 0 },
  scroll: { type: null, id: null, stage: 1 },
  seirenStage: 0,
  seirenOps: [null, null, null, null, null],
  bfop: { grade: 'black', id: null, tier: 'top' },
  nxUnlockedCount: 4,
  nxConverter: '',
  nxUnlockedOps: [null, null, null, null],
  nonstandard: { openConverter: '', openOps: [null, null, null, null] },
  
  incusedRingLv: 1,
};
let editTargetSlotIdx = -1;

async function renderEditInventoryGrid() {
  await bag.render();
}

function bindEditInventoryEvents() {
  const grid = document.getElementById('inv-grid-edit');
  if (!grid) return;
  grid.addEventListener('click', async (e) => {
    const cell = e.target.closest('.inv-cell');
    if (!cell || cell.classList.contains('is-empty')) return;
    const idx = Number(cell.getAttribute('data-slot-index'));
    const inv = inventory.get(idx);
    if (!inv) return;
    if (e.shiftKey) {
      removeLoggedItem(idx);
      if (live.selectedInv?.inv === inv) live.selectedInv = null;
      if (editTargetSlotIdx === idx) {
        editTargetSlotIdx = -1;
        await refreshEditUI();
      }
      await recalcAll();
      return;
    }
    editTargetSlotIdx = idx;
    await loadEditStateFromInv(inv);
    await refreshEditUI();
    await renderEditInventoryGrid();
    if (matchMedia('(max-width:700px)').matches) $('edit-target-info').scrollIntoView({block:'start'});
  });
}

function detectOpTierFromValue(op) {
  if (!op || op.familyId == null) return 2;
  
  if (op.addValue != null || op.divisor != null) return 2;
  if (op.jobIdx != null) return 2;
  const range = extractEffectRange(op.effect || '');
  if (!range) return 2;
  const v = Number(op.value ?? 0);
  if (v === range.max) return 2;
  if (v === range.min) return 0;
  return 1;
}

async function loadEditStateFromInv(inv) {
  if (!live.opSearchIndex.length && inv.ops?.some(op => op?.familyId >= 0)) buildOpSearchIndex();
  $('edit-apply-error').textContent = '';
  
  const rec = await Item.get(inv.itemId);
  
  for (let k = 0; k < 3; k++) {
    const o = (inv.ops && inv.ops[k]) ? inv.ops[k] : null;
    if (o && o.familyId != null && o.familyId >= 0) {

      let effect = o.effect || '';
      if (!effect && o.rowId != null) {
        const ent = live.opSearchIndex.find((e) => e.rowId === Number(o.rowId));
        if (ent) effect = ent.effect || '';
      }
      if (!effect && o.name) {
        const ent = live.opSearchIndex.find((e) =>
          e.familyId === Number(o.familyId) && e.name === o.name);
        if (ent) effect = ent.effect || '';
      }
      editState.ops[k] = {
        ...(o.npcEnhancement != null ? { npcEnhancement: { ...o.npcEnhancement } } : {}),
        rowId:    o.rowId    ?? -1,
        familyId: Number(o.familyId),
        sortid:   o.sortid   ?? 0,
        name:     o.name     ?? '',
        effect,
        value:    o.value    ?? 0,
        addValue: o.addValue,
        divisor:  o.divisor,
        jobIdx:   o.jobIdx,
      };
      editState.opTiers[k] = detectOpTierFromValue(editState.ops[k]);
      if (editState.opTiers[k] === 1 && Number.isFinite(o.value)) editState.ops[k].keepRoll = true;
    } else {
      editState.ops[k] = { rowId:-1, familyId:-1, value:0 };
      editState.opTiers[k] = 2;
    }
  }
  
  editState.ultLv = (inv.ultLv != null) ? Number(inv.ultLv) : 1;
  editState.ultBaseOps = [null, null, null];
  if (isUltDeepGreen(rec) && Array.isArray(inv.customBaseOps)) {
    for (let i = 0; i < 3; i++) {
      const slot = inv.customBaseOps[i];
      if (slot && slot.statId) editState.ultBaseOps[i] = slot.opKey || null;
    }
  }
  
  editState.abrSlots = [null, null, null];
  if (isAreaBossRing(rec) && Array.isArray(inv.customBaseOps)) {
    for (let i = 0; i < 3; i++) {
      const slot = inv.customBaseOps[i];
      if (slot && (slot.abrKey || slot.opKey)) editState.abrSlots[i] = { key: slot.abrKey || slot.opKey, tier: slot.abrTier ?? slot.tier ?? 0 };
    }
  }
  
  if (isArcana(rec) && inv.arcana) {
    editState.arcana = {
      table: inv.arcana.table === 'pet' ? 'pet' : 'normal',
      key:   inv.arcana.key || null,
      tier:  Math.max(0, Math.min(1, Number(inv.arcana.tier) || 0)),
    };
  } else {
    editState.arcana = { table: 'normal', key: null, tier: 0 };
  }
  
  if (isScrollableForItem(rec) && inv.scroll) {
    const def = scrollById(inv.scroll.id);
    if (!def || scrollAllowedForItem(def, rec)) {
      editState.scroll = {
        type:  inv.scroll.type  || null,
        id:    inv.scroll.id    || null,
        stage: Math.max(1, Math.min(5, Number(inv.scroll.stage) || 1)),
      };
    } else {
      editState.scroll = { type: null, id: null, stage: 1 };
    }
  } else {
    editState.scroll = { type: null, id: null, stage: 1 };
  }
  
  editState.shopBfEdited = false;
  editState.shopSeirenEdited = false;
  editState.shopNxEdited = [false,false,false,false];
  editState.seirenStage = Math.max(0, Math.min(15, Number(inv.seirenStage) || 0));
  editState.seirenOps = [null, null, null, null, null];
  if (Array.isArray(inv.seirenOps)) {
    for (let k = 0; k < 5; k++) {
      const o = inv.seirenOps[k];
      if (o) editState.seirenOps[k] = { ...o };
    }
  }
  
  if (isBfTargetForItem(rec) && inv.bfop) {
    editState.bfop = {
      grade: inv.bfop.bfGrade || inv.bfop.grade || 'black',
      id:    inv.bfop.bfId  || inv.bfop.id || null,
      tier:  inv.bfop.bfTier || inv.bfop.tier || 'top',
    };
  } else {
    editState.bfop = { grade: 'black', id: null, tier: 'top' };
  }
  
  if (isNxFormItem(rec)) {
    editState.nxUnlockedCount = (inv.nxUnlockedCount != null)
      ? Math.max(0, Math.min(4, Number(inv.nxUnlockedCount))) : 4;
    editState.nxConverter = inv.nxConverter || '';
    editState.nxUnlockedOps = [null, null, null, null];
    if (Array.isArray(inv.nxUnlockedOps)) {
      for (let k = 0; k < 4; k++) {
        const o = inv.nxUnlockedOps[k];
        if (o && o.ocName) {
          editState.nxUnlockedOps[k] = {
            name: String(o.ocName),
            value: o.ocValue ?? o.value,
            converter: o.ocConverter || editState.nxConverter,
          };
        } else if (o && o.name) {
          editState.nxUnlockedOps[k] = { name: o.name, value: o.value, converter: o.converter || editState.nxConverter };
        }
      }
    }
  } else {
    editState.nxUnlockedCount = 4;
    editState.nxConverter = '';
    editState.nxUnlockedOps = [null, null, null, null];
  }
  
  editState.nonstandard = { openConverter: '', openOps: [null, null, null, null] };
  if (isNonstandardItem(rec)) {
    const invNs = inv.nonstandard || {};
    let converter = invNs.openConverter || '';
    if (!converter && Array.isArray(inv.nxUnlockedOps)) {
      const converted = inv.nxUnlockedOps.find((slot) => slot && String(slot.ocConverter || '').startsWith('nonstandard-'));
      if (converted) converter = String(converted.ocConverter).replace(/^nonstandard-/, '');
    }
    editState.nonstandard.openConverter = converter || '';
    for (let k = 0; k < 4; k++) {
      const saved = Array.isArray(invNs.openOps) ? invNs.openOps[k] : null;
      const slot = Array.isArray(inv.nxUnlockedOps) ? inv.nxUnlockedOps[k] : null;
      editState.nonstandard.openOps[k] = saved?.key || slot?.nsOpenKey || null;
    }
  }
  if (IncusedRing.isIncusedRingId(inv.itemId) || YatikanuIncusedArmor.isTargetId(inv.itemId) || AncientIncusedRing.isTargetId(inv.itemId) || ChaosIncusedRing.isTargetId(inv.itemId) || TrialIncusedRing.isTargetId(inv.itemId) || FateIncusedEquipment.isTargetId(inv.itemId) || SennoKisekiIncusedEquipment.isTargetId(inv.itemId) || IncusedEarring.isTargetId(inv.itemId)) {
    editState.incusedRingLv = TrialIncusedRing.isTargetId(inv.itemId)
      ? TrialIncusedRing.effectiveLv(inv.itemId, inv.incusedRingLv ?? 1)
      : IncusedRing.clampLv(inv.incusedRingLv ?? 1);
  } else {
    editState.incusedRingLv = 1;
  }
}

async function refreshEditUI() {
  const info = document.getElementById('edit-target-info');
  const actions = document.getElementById('edit-target-actions');
  const sections = document.getElementById('edit-sections');
  if (editTargetSlotIdx < 0) {
    if (info) info.textContent = '(インベントリからアイテムを選択)';
    if (actions) actions.style.display = 'none';
    if (sections) sections.style.display = 'none';
    return;
  }
  const inv = inventory.get(editTargetSlotIdx);
  if (!inv) {
    editTargetSlotIdx = -1;
    await refreshEditUI();
    return;
  }
  const rec = await Item.get(inv.itemId);
  if (inv !== inventory.get(editTargetSlotIdx)) return;
  if (info) {
    const equipTag = inv.equippedSlot ? '（装備中）' : '';
    
    const relicTag = Relic.isRelic(rec)
      ? `  <span style="color:#f8f000; font-size:11px">[遺物: OP1=7ステ/比率 / OP2=攻撃防御HP/CP / OP3=命中回避/属性攻撃 のみ付与可]</span>`
      : '';
    info.innerHTML = `<b style="color:#ffe0b0">${esc(rec ? rec.name : '?')}</b>` +
                     `  <span style="color:#9aa68b; font-size:11px">所持枠 ${inv.slotIndex + 1}${equipTag}</span>` +
                     relicTag;
  }
  if (actions) actions.style.display = '';
  if (sections) sections.style.display = '';

  for (let k = 0; k < 3; k++) {
    const label = document.querySelector(`.edit-op-selected-label[data-eop="${k}"]`);
    const tierSel = document.querySelector(`.edit-op-tier[data-eop="${k}"]`);
    const o = editState.ops[k];
    if (label) {
      if (o && o.familyId != null && o.familyId >= 0) {
        const entry = live.opSearchIndex.find((e) => e.rowId === o.rowId);
        const npc = npcEffect(o, loader.optionPrefix);
        const labelText = npc ? `${npc.name} ${npc.effect}` : entry ? opDisplayLabel(entry) : `${optionDisplayName(o.name || '?', o)} ${o.effect || ''}`;
        label.textContent = `OP${k+1}: ${labelText}`;
        label.style.color = '#FFE0B0';
      } else {
        label.textContent = `OP${k+1}: (未選択)`;
        label.style.color = '#9aa68b';
      }
    }
    if (tierSel) { tierSel.value = String(editState.opTiers[k]); tierSel.disabled = !!npcSource(o, loader.optionPrefix); }
    renderNpcopControls(document, o, loader.optionPrefix, k);
  }

  opFilters['edit-'].record = rec;
  if (opFilters['edit-'].active()) refreshEditCurrentOpSearchResults();
  const price = $('ingot-price');
  price.value = inv.ingotPrice ?? '';
  price.onchange = () => {
    if (inv !== inventory.get(editTargetSlotIdx)) return;
    const text = price.value.trim();
    if (!text) delete inv.ingotPrice;
    else {
      const amount = Number(text);
      const normalized = text.replace(/^0+(?=\d)/, '').replace(/^\./, '0.').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(text) || amount > 999999999999 ||
          amount.toLocaleString('en-US', {useGrouping:false, maximumSignificantDigits:17}) !== normalized) {
        price.value = inv.ingotPrice ?? '';
        notify('価格は0～999,999,999,999の範囲で、桁数を確認してください。', 'warning');
        return;
      }
      inv.ingotPrice = amount;
      price.value = normalized;
    }
    renderEquipmentCost();
    scheduleAutosave();
  };

  const ultSec = document.getElementById('edit-ult-section');
  if (ultSec) {
    ultSec.style.display = isUltDeepGreen(rec) ? '' : 'none';
    if (isUltDeepGreen(rec)) await refreshEditUltPanel();
  }
  
  const abrSec = document.getElementById('edit-abr-section');
  if (abrSec) {
    abrSec.style.display = isAreaBossRing(rec) ? '' : 'none';
    if (isAreaBossRing(rec)) refreshEditAbrPanel(rec);
  }
  
  const arcanaSec = document.getElementById('edit-arcana-section');
  if (arcanaSec) {
    arcanaSec.style.display = isArcana(rec) ? '' : 'none';
    if (isArcana(rec)) refreshEditArcanaPanel();
  }
  
  const scrollSec = document.getElementById('edit-scroll-section');
  if (scrollSec) {
    scrollSec.style.display = isScrollableForItem(rec) ? '' : 'none';
    if (isScrollableForItem(rec)) refreshEditScrollPanel(rec);
  }
  
  const nxSec = document.getElementById('edit-nx-section');
  if (nxSec) {
    nxSec.style.display = isNxFormItem(rec) ? '' : 'none';
    if (isNxFormItem(rec)) await refreshEditNxPanel(rec);
  }
  
  const nsOpenSec = document.getElementById('edit-nonstandard-open-section');
  if (nsOpenSec) {
    nsOpenSec.style.display = isNonstandardItem(rec) ? '' : 'none';
    if (isNonstandardItem(rec)) refreshEditNonstandardOpenPanel(rec);
  }
  const seirenSec = document.getElementById('edit-seiren-section');
  if (seirenSec) {
    if (!live.SEIREN_DATA) await loadSeirenData();
    const isTarget = isSeirenTarget(rec);
    seirenSec.style.display = isTarget ? '' : 'none';
    if (isTarget) await refreshEditSeirenPanel(rec);
  }
  
  const bfopSec = document.getElementById('edit-bfop-section');
  if (bfopSec) {
    bfopSec.style.display = isBfTargetForItem(rec) ? '' : 'none';
    if (isBfTargetForItem(rec)) refreshEditBfopPanel();
  }
  
  const irSec = document.getElementById('edit-incused-ring-section');
  if (irSec) {
    const isIR = IncusedRing.isIncusedRingId(inv.itemId) || YatikanuIncusedArmor.isTargetId(inv.itemId) || AncientIncusedRing.isTargetId(inv.itemId) || ChaosIncusedRing.isTargetId(inv.itemId) || TrialIncusedRing.isTargetId(inv.itemId) || FateIncusedEquipment.isTargetId(inv.itemId) || SennoKisekiIncusedEquipment.isTargetId(inv.itemId) || IncusedEarring.isTargetId(inv.itemId);
    irSec.style.display = isIR ? '' : 'none';
    if (isIR) refreshEditIncusedRingPanel(rec);
  }
}

function refreshEditIncusedRingPanel(rec) {
  const lvSel  = document.getElementById('edit-incused-ring-lv');
  const effDiv = document.getElementById('edit-incused-ring-effect');
  if (!lvSel || !effDiv) return;
  if (lvSel.options.length === 0) {
    for (let lv = 1; lv <= 30; lv++) {
      const opt = document.createElement('option');
      opt.value = String(lv); opt.textContent = `Lv ${lv}`;
      lvSel.appendChild(opt);
    }
  }
  lvSel.value = String(IncusedRing.clampLv(editState.incusedRingLv));
  const lv = IncusedRing.clampLv(editState.incusedRingLv);
  const LvTemp = getEffectiveLv(readCharacter());
  const ringDef = IncusedRing.getDef(rec?.id);
  if (ringDef) effDiv.textContent = ringDef.desc(lv);
  else if (YatikanuIncusedArmor.isTargetId(rec?.id)) effDiv.textContent = YatikanuIncusedArmor.desc(rec?.id, lv, LvTemp);
  else if (AncientIncusedRing.isTargetId(rec?.id)) effDiv.textContent = AncientIncusedRing.desc(rec?.id, lv);
  else if (ChaosIncusedRing.isTargetId(rec?.id)) effDiv.textContent = ChaosIncusedRing.desc(rec?.id, lv);
  else if (TrialIncusedRing.isTargetId(rec?.id)) effDiv.textContent = TrialIncusedRing.desc(rec?.id, lv);
  else if (FateIncusedEquipment.isTargetId(rec?.id)) effDiv.textContent = FateIncusedEquipment.desc(rec?.id, lv);
  else if (SennoKisekiIncusedEquipment.isTargetId(rec?.id)) effDiv.textContent = SennoKisekiIncusedEquipment.desc(rec?.id, lv, LvTemp);
  else if (IncusedEarring.isTargetId(rec?.id)) effDiv.textContent = IncusedEarring.desc(rec?.id, lv);
  else effDiv.textContent = '';
}

async function refreshEditIncusedRingPanelForTarget() {
  const inv = editTargetSlotIdx >= 0 ? inventory.get(editTargetSlotIdx) : null;
  if (!inv) return;
  const irSec = document.getElementById('edit-incused-ring-section');
  if (!irSec || irSec.style.display === 'none') return;
  const rec = await Item.get(inv.itemId);
  if (rec) refreshEditIncusedRingPanel(rec);
}

async function refreshEditUltPanel() {
  
  const lvSel = document.getElementById('edit-ult-lv');
  if (lvSel && lvSel.options.length === 0) {
    for (let lv = 1; lv <= 30; lv++) {
      const opt = document.createElement('option');
      opt.value = String(lv); opt.textContent = `Lv ${lv}`;
      lvSel.appendChild(opt);
    }
  }
  if (lvSel) lvSel.value = String(editState.ultLv);
  
  for (let i = 0; i < 3; i++) {
    const sel = document.getElementById(`edit-ult-base-${i}`);
    if (!sel) continue;
    if (sel.options.length === 0) {
      sel.innerHTML = '<option value="">(未選択)</option>' +
        ULT_BASE_OP_DEFS.map((d) => `<option value="${esc(d.key)}">${esc(d.label)}</option>`).join('');
    }
    sel.value = editState.ultBaseOps[i] || '';
  }
}
function refreshEditAbrPanel(rec) {
  const earthRow = document.getElementById('edit-abr-earth-row');
  if (earthRow) earthRow.style.display = Number(rec.id) === 14460 ? '' : 'none';
  const earth = document.getElementById('edit-abr-earth');
  if (earth) earth.value = String(Math.max(1, Math.min(5, Number(inventory.get(editTargetSlotIdx)?.revisions?.[0]) || 1)));
  for (let i = 0; i < 3; i++) {
    const list = abrGetOpsForRing(Number(rec.id), i);
    const opSel = document.getElementById(`edit-abr-base-${i}`);
    const tierSel = document.getElementById(`edit-abr-tier-${i}`);
    if (!opSel || !tierSel) continue;
    const opOpts = ['<option value="">(未選択)</option>'];
    for (const d of list) opOpts.push(`<option value="${esc(d.key)}">${esc(d.label)}</option>`);
    opSel.innerHTML = opOpts.join('');
    tierSel.innerHTML = ABR_TIER_LABELS.map((lbl, t) => `<option value="${t}">${esc(lbl)}</option>`).join('');
    const cur = editState.abrSlots[i];
    if (cur && cur.key && list.some(d => d.key === cur.key)) {
      opSel.value = cur.key;
      tierSel.value = String(Math.max(0, Math.min(2, Number(cur.tier) || 0)));
    } else {
      opSel.value = ''; tierSel.value = '0';
      editState.abrSlots[i] = null;
    }
  }
}
function refreshEditArcanaPanel() {
  const tableSel = document.getElementById('edit-arcana-table');
  const keySel   = document.getElementById('edit-arcana-key');
  const tierSel  = document.getElementById('edit-arcana-tier');
  if (tableSel) tableSel.value = editState.arcana.table;
  const list = arcanaGetDefs(editState.arcana.table);
  if (keySel) {
    keySel.innerHTML = '<option value="">(未選択)</option>' +
      list.map((d) => `<option value="${esc(d.key)}">${esc(d.label)}</option>`).join('');
    keySel.value = editState.arcana.key || '';
  }
  if (tierSel) tierSel.value = String(editState.arcana.tier);
}
function refreshEditScrollPanel(rec = null) {
  const typeSel  = document.getElementById('edit-scroll-type');
  const idSel    = document.getElementById('edit-scroll-id');
  const stageSel = document.getElementById('edit-scroll-stage');
  refreshScrollTypeOptions(typeSel, rec, editState.scroll);
  if (typeSel)  typeSel.value  = editState.scroll.type || '';
  if (stageSel) stageSel.value = String(editState.scroll.stage || 1);
  if (idSel) {
    const list = editState.scroll.type ? scrollsForItem(editState.scroll.type, rec) : [];
    idSel.innerHTML = '<option value="">(図案を選択)</option>' +
      list.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    idSel.value = (editState.scroll.id && list.some((s) => s.id === editState.scroll.id))
      ? editState.scroll.id : '';
    if (!idSel.value) editState.scroll.id = null;
    idSel.disabled = !editState.scroll.type;
  }
}

const _editNxSlotOptionsCache = [new Map(), new Map(), new Map(), new Map()];
const _editNonstandardOpenOptionsCache = [new Map(), new Map(), new Map(), new Map()];

async function refreshEditNxPanel(rec) {
  try { await loadOpConvertData(); } catch (e) {  }
  const countSel = document.getElementById('edit-nx-count');
  if (countSel) { const available = inventory.get(editTargetSlotIdx)?.nxAvailableCount ?? 4; for (const option of countSel.options) option.disabled = Number(option.value) > available; }
  const convSel  = document.getElementById('edit-nx-converter');
  if (countSel) countSel.value = String(editState.nxUnlockedCount);
  if (convSel) { convSel.value = editState.nxConverter || ''; const empty = convSel.querySelector('option[value=""]'); if (empty) empty.textContent = inventory.get(editTargetSlotIdx)?.shopObservedNx?.length && !editState.shopNxEdited?.some(Boolean) ? '(未指定)' : '(変換なし)'; }
  
  const rows = document.querySelectorAll('.edit-nx-slot-row');
  for (const r of rows) {
    const k = Number(r.dataset.enx);
    r.style.display = (k < editState.nxUnlockedCount) ? '' : 'none';
  }

  const _backupConverter = formState.nxConverter;
  formState.nxConverter = editState.nxConverter;
  try {
    for (let k = 0; k < 4; k++) {
      const sel = document.querySelector(`.edit-nx-op-select[data-enx="${k}"]`);
      if (!sel) continue;
      sel.innerHTML = '<option value="">(デフォルト)</option>';
      const list = listConvertOptionsForSlot(rec, k);
      _editNxSlotOptionsCache[k].clear();
      for (const o of list) {
        _editNxSlotOptionsCache[k].set(String(o.name), o);
        const opt = document.createElement('option');
        opt.value = String(o.name); opt.textContent = formatConvertOpForDropdown(o);
        sel.appendChild(opt);
      }
      const cur = editState.nxUnlockedOps[k];
      if (cur && cur.name && [...sel.options].some((opt) => opt.value === cur.name)) {
        sel.value = cur.name;
      } else {
        sel.value = '';
      }
      renderShopNxSelection(inventory.get(editTargetSlotIdx), editState, k, sel, document);
      sel.disabled = !editState.nxConverter;
    }
  } finally {
    formState.nxConverter = _backupConverter;
  }
}

function refreshEditNonstandardOpenPanel(rec) {
  const convSel = document.getElementById('edit-nonstandard-open-converter');
  const info = document.getElementById('edit-nonstandard-open-info');
  const part = getNonstandardOpenPart(rec) || '-';
  if (convSel) convSel.value = editState.nonstandard.openConverter || '';
  if (info) info.textContent = `${part} / 専用テーブル`;
  for (let k = 0; k < 4; k++) {
    const def = document.getElementById(`edit-nonstandard-open-default-${k}`);
    if (def) def.textContent = rec?.nonstandard?.fixedLines?.[k] || '(デフォルト)';
    const sel = document.querySelector(`.edit-nonstandard-open-select[data-ens-open="${k}"]`);
    if (!sel) continue;
    const list = listNonstandardOpenOptionsForSlot(rec, k, editState.nonstandard.openConverter);
    const cache = _editNonstandardOpenOptionsCache[k];
    cache.clear();
    for (const op of list) cache.set(op.key, op);
    const valid = new Set(list.map((op) => op.key));
    if (editState.nonstandard.openOps[k] && !valid.has(editState.nonstandard.openOps[k])) {
      editState.nonstandard.openOps[k] = null;
    }
    sel.innerHTML = '<option value="">(デフォルト)</option>';
    for (const op of list) {
      const opt = document.createElement('option');
      opt.value = op.key;
      opt.textContent = formatNonstandardOpenOptionLabel(op);
      sel.appendChild(opt);
    }
    sel.value = editState.nonstandard.openOps[k] || '';
    sel.disabled = !editState.nonstandard.openConverter;
  }
}
async function refreshEditSeirenPanel(rec) {
  if (!live.SEIREN_DATA) await loadSeirenData();
  const stageSel = document.getElementById('edit-seiren-stage');
  if (stageSel) stageSel.value = String(editState.seirenStage);
  const slot = resolveEquipSlot(rec);
  const partPool = live.SEIREN_DATA && live.SEIREN_DATA.parts && live.SEIREN_DATA.parts[slot];
  const unlocked = seirenUnlockedCount(editState.seirenStage);
  const THRESHOLDS = ['1','5','10','15'];
  const slotRows = document.querySelectorAll('.edit-sop-row');
  for (const r of slotRows) {
    const k = Number(r.dataset.esop);
    r.style.display = (k < unlocked) ? '' : 'none';
  }
  for (let k = 0; k < 4; k++) {
    const sel = document.querySelector(`.edit-sop-select[data-esop="${k}"]`);
    if (!sel) continue;
    const pool = partPool ? partPool[THRESHOLDS[k]] : null;
    sel.innerHTML = buildSeirenOptionList(pool, editState.seirenStage);
    const cur = editState.seirenOps[k];
    if (cur && cur.seirenSel) {
      if ([...sel.options].some((opt) => opt.value === cur.seirenSel)) sel.value = cur.seirenSel;
      else sel.value = '';
    } else {
      sel.value = '';
    }
  }
}
function refreshEditBfopPanel() {
  const gradeSel = document.getElementById('edit-bfop-grade');
  const idSel    = document.getElementById('edit-bfop-id');
  const tierSel  = document.getElementById('edit-bfop-tier');
  if (renderShopBfEditor(inventory.get(editTargetSlotIdx), editState, gradeSel, tierSel, idSel, document)) return;
  if (gradeSel) gradeSel.value = editState.bfop.grade || 'black';
  if (tierSel)  tierSel.value  = editState.bfop.tier  || 'top';
  if (idSel) {
    idSel.innerHTML = '<option value="">(OP を選択)</option>';
    const list = listBfOptionsForGrade(editState.bfop.grade || 'black');
    for (const def of list) {
      const opt = document.createElement('option');
      opt.value = def.id;
      opt.textContent = formatBfOption(def, editState.bfop.grade || 'black', editState.bfop.tier || 'top');
      idSel.appendChild(opt);
    }
    idSel.value = (editState.bfop.id && list.some((o) => o.id === editState.bfop.id))
      ? editState.bfop.id : '';
    if (!idSel.value) editState.bfop.id = null;
  }
}

function renderEditOpResults(idx, query) {
  const sel = document.querySelector(`.edit-op-search-results[data-eop="${idx}"]`);
  if (!sel) return;
  sel.innerHTML = '';
  let results = filteredOpSearch(query, idx, 'edit-');
  if (!results) { sel.style.display = 'none'; return; }

  const inv = (editTargetSlotIdx >= 0) ? inventory.get(editTargetSlotIdx) : null;
  if (inv) {
    const itemId = Number(inv.itemId);
    if (Relic.ITEM_IDS.has(itemId)) {
      const before = results.length;
      results = results.filter((r) => Relic.isFamilyAllowed(idx, r.familyId));
      if (results.length === 0 && before > 0) {
        const o = document.createElement('option');
        o.value = -1; o.textContent = '(遺物 ' + (idx + 1) + 'OP目で付与不可)';
        o.disabled = true;
        sel.appendChild(o); sel.style.display = 'block'; return;
      }
    }
  }
  if (results.length === 0) {
    const o = document.createElement('option');
    o.value = -1; o.textContent = '(該当なし)'; o.disabled = true;
    sel.appendChild(o); sel.style.display = 'block'; return;
  }
  for (const r of results) {
    const o = document.createElement('option');
    o.value = r.rowId;
    o.textContent = opDisplayLabel(r);
    o.title = opDisplayLabel(r);
    sel.appendChild(o);
  }
  sel.style.display = 'block';
}
async function selectEditOp(idx, rowId) {
  const id = Number(rowId);
  if (!Number.isFinite(id) || id < 0) return;
  const entry = live.opSearchIndex.find((e) => e.rowId === id);
  if (!entry) return;
  const requests = editState.opRequests ||= [0, 0, 0];
  const request = ++requests[idx];
  if (isNpcopSlot(editState.ops[idx], loader.optionPrefix) && Number(editState.ops[idx]?.rowId) !== id) { alert('宿命OPは上書きできません。'); return; }
  if (npcAttachment(entry, loader.optionPrefix)) {
    const target = editTargetSlotIdx;
    const inv = inventory.get(target);
    let rec;
    try { rec = inv && await Item.get(inv.itemId); } catch { alert('装備を取得できませんでした。'); return; }
    if (!inv || target !== editTargetSlotIdx || inv !== inventory.get(target) || request !== requests[idx] || requests !== editState.opRequests) return;
    const issue = npcAttachmentIssue(entry, loader.optionPrefix, rec, idx, loader.master);
    if (issue) { alert(issue); return; }
  }
  const family = loader.optionPrefix?.families?.[String(entry.familyId)];
  const isRatio = family?.stat?.layer === 'lvLinked';
  const isJobSkill = (entry.familyId === 103);
  const slotPayload = {
    rowId: entry.rowId, familyId: entry.familyId, sortid: entry.sortid,
    name:  entry.name,  effect:  entry.effect,
  };
  if (isJobSkill) {
    const m = entry.effect.match(/^([^\s]+)\s+スキルレベル/);
    let jobIdx = -1;
    if (m && loader.master?.jobs) {
      const target = m[1];
      for (const k of Object.keys(loader.master.jobs)) {
        const row = loader.master.jobs[k];
        if (Array.isArray(row) && row[1] === target) { jobIdx = Number(k); break; }
      }
    }
    const range = extractEffectRange(entry.effect.replace(/^[^\s]+\s+スキルレベル/, ''));
    slotPayload.value = range ? range.max : 1;
    slotPayload.jobIdx = jobIdx;
  } else if (isRatio) {
    const r = extractRatioRanges(entry.effect);
    slotPayload.addValue = r ? r.addMax : 0;
    slotPayload.divisor  = r ? r.divMin : 1;
  } else {
    const range = extractEffectRange(entry.effect);
    slotPayload.value = range ? range.max : 0;
  }
  editState.ops[idx] = slotPayload;
  renderNpcopControls(document, slotPayload, loader.optionPrefix, idx);
  const tier = document.querySelector(`.edit-op-tier[data-eop="${idx}"]`);
  if (tier) tier.disabled = !!npcSource(slotPayload, loader.optionPrefix);
  const label = document.querySelector(`.edit-op-selected-label[data-eop="${idx}"]`);
  if (label) {
    const text = `OP${idx+1}: ${opDisplayLabel(entry)}`;
    label.textContent = text.length > 110 ? text.slice(0, 110) + '...' : text;
    label.style.color = '#FFE0B0';
  }
}
function tripleEditOp(idx) {
  const inv = inventory.get(editTargetSlotIdx);
  const rec = opFilters['edit-'].record;
  const source = editState.ops[idx];
  if (!inv || !rec || Number(rec.id) !== Number(inv.itemId)) return;
  const entry = source && live.opSearchIndex.find(e => e.rowId === source.rowId && e.familyId === source.familyId);
  if (!entry || entry.rowId < 0) return alert('コピー元の通常OPを選択してください。');
  const kind = optionEquipKind(rec, loader.master);
  if (!kind || !matchesOption(entry, '', kind, '') ||
      ['npc', 'set', 'dimension'].includes(entry.gradeClass) ||
      editState.ops.some(op => isNpcopSlot(op, loader.optionPrefix)) ||
      (Relic.isRelic(rec) && [0, 1, 2].some(k => !Relic.isFamilyAllowed(k, entry.familyId)))) {
    return alert('この装備の3枠すべてに同じ通常OPを設定できません。');
  }
  editState.ops = Array.from({ length: 3 }, () => ({ ...source }));
  editState.opTiers = Array(3).fill(editState.opTiers[idx] ?? 2);
  refreshEditedOpSlots();
}

function clearEditOp(idx) {
  let removed;
  try { removed = removeOptionAt(editState.ops, idx, loader.optionPrefix); }
  catch (error) { alert(error.message); return; }
  const oldTiers = editState.opTiers;
  editState.ops = removed.ops;
  editState.opTiers = removed.from.map(k => k == null ? 2 : oldTiers[k] ?? 2);
  refreshEditedOpSlots();
}

function refreshEditedOpSlots() {
  if (editState.opRequests) editState.opRequests = editState.opRequests.map(n => n + 1);
  for (let k = 0; k < 3; k++) {
    renderNpcopControls(document, editState.ops[k], loader.optionPrefix, k);
    const input = document.querySelector(`.edit-op-search-input[data-eop="${k}"]`);
    if (input) input.value = '';
    const sel = document.querySelector(`.edit-op-search-results[data-eop="${k}"]`);
    if (sel) { sel.innerHTML = ''; sel.style.display = 'none'; }
    const tier = document.querySelector(`.edit-op-tier[data-eop="${k}"]`);
    if (tier) { tier.value = String(editState.opTiers[k]); tier.disabled = !!npcSource(editState.ops[k], loader.optionPrefix); }
  }
  refreshEditSelectedOpLabels();
}

function refreshEditCurrentOpSearchResults() {
  document.querySelectorAll('.edit-op-search-input').forEach((input) => {
    const idx = Number(input.getAttribute('data-eop'));
    renderEditOpResults(idx, input.value || '');
  });
}

function refreshEditSelectedOpLabels() {
  for (let i = 0; i < 3; i++) {
    const label = document.querySelector(`.edit-op-selected-label[data-eop="${i}"]`);
    const op = editState.ops[i];
    if (!label) continue;
    if (!op || op.familyId == null || op.familyId < 0) {
      label.textContent = `OP${i + 1}: (未選択)`;
      label.style.color = '#9aa68b';
      continue;
    }
    const entry = live.opSearchIndex.find((e) => e.rowId === op.rowId);
    const npc = npcEffect(op, loader.optionPrefix);
    const text = npc ? `OP${i + 1}: ${npc.name} ${npc.effect}` : entry ? `OP${i + 1}: ${opDisplayLabel(entry)}` : `OP${i + 1}: ${optionDisplayName(op.name || '?', op)} ${op.effect || ''}`;
    label.textContent = text.length > 110 ? text.slice(0, 110) + '...' : text;
    label.style.color = '#FFE0B0';
  }
}

async function applyEditToInv() {
  $('edit-apply-error').textContent = '';
  if (editTargetSlotIdx < 0) return;
  const inv = inventory.get(editTargetSlotIdx);
  if (!inv) return;
  const rec = await Item.get(inv.itemId);
  if (!rec) return;

  let uiOps;
  try {
    validateNpcAttachments(editState.ops, loader.optionPrefix, rec, loader.master);
    uiOps = editState.ops.map((o, k) => {
    if (o?.npcEnhancement != null) return buildNpcopSlot(o, o.npcEnhancement.stage, o.npcEnhancement.stat, loader.optionPrefix, rec, k, loader.master);
    if (!o || o.familyId == null || o.familyId < 0) return null;
    const out = { familyId: Number(o.familyId) };
    if (o.addValue != null || o.divisor != null) {
      
      out.addValue = Number(o.addValue ?? 0);
      out.divisor  = Number(o.divisor  ?? 1);
    } else if (o.jobIdx != null) {
      
      out.value  = Number(o.value ?? 0);
      out.jobIdx = Number(o.jobIdx);
    } else {
      
      const range = extractEffectRange(o.effect || '');
      const tier  = Math.max(0, Math.min(2, editState.opTiers[k] ?? 2));
      let v = Number(o.value ?? 0);
      if (range && !(o.keepRoll && v >= range.min && v <= range.max)) {
        if (tier === 2) v = range.max;
        else if (tier === 0) v = range.min;
        else v = Math.round((range.min + range.max) / 2);
      }
      out.value = v;
    }
    if (o.rowId != null) out.rowId = Number(o.rowId);
    if (o.name)          out.name  = String(o.name);
    return out;
  }); } catch (error) { alert(error.message); return; }
  const seirenOps = editState.seirenOps.map((o) => {
    if (!o) return null;
    return {
      familyId: o.familyId ?? null, value: o.value ?? null,
      addValue: o.addValue ?? null, divisor: o.divisor ?? null,
      jobIdx: o.jobIdx ?? null, name: o.name ?? null,
      displayOnly: o.displayOnly ?? null, seirenSel: o.seirenSel ?? null,
      seirenName: o.seirenName ?? null, seirenTier: o.seirenTier ?? null,
    };
  });
  const sokominBfopState = (isBfTargetForItem(rec) && editState.bfop.grade && editState.bfop.id)
    ? { id: editState.bfop.id, grade: editState.bfop.grade, tier: editState.bfop.tier || 'top' }
    : null;
  const nxStateForMake = isNxFormItem(rec)
    ? {
        nxUnlockedCount: editState.nxUnlockedCount,
        nxUnlockedOps:   editState.nxUnlockedOps.map((o) => {
          if (!o) return null;
          if (o.name && o.value != null) {
            return { name: o.name, value: o.value, converter: o.converter || editState.nxConverter || 'normal' };
          }
          return null;
        }),
      }
    : {};

  const builtRevisions = [
    Number(rec.id) === 14460 ? Number(document.getElementById('edit-abr-earth')?.value || 1) : (inv.revisions?.[0] ?? null),
    inv.revisions?.[1] ?? null,
    inv.revisions?.[2] ?? null,
  ];
  const built = makeItem({
    itemId:      inv.itemId,
    revisions:   builtRevisions,
    ops:         uiOps,
    daybreak:    inv.daybreak,
    seirenStage: editState.seirenStage,
    seirenOps,
    bfop:        sokominBfopState,
    ...nxStateForMake,
  }, rec);
  if (!built) { $('edit-apply-error').textContent = '強化内容を適用できませんでした。装備とオプションを確認してください。'; return; }
  restoreDamageRange(built, inv);
  
  if (isUltDeepGreen(rec)) {
    built.ultLv = editState.ultLv;
    const slots = ultBuildBaseOpSlots(editState.ultLv, editState.ultBaseOps);
    for (let i = 0; i < 3; i++) built.customBaseOps[i] = slots[i];
  }
  if (isAreaBossRing(rec)) {
    const slots = abrBuildBaseOpSlots(Number(rec.id), editState.abrSlots);
    for (let i = 0; i < 3; i++) built.customBaseOps[i] = slots[i];
  }
  if (isArcana(rec)) {
    const table = (editState.arcana.table === 'pet') ? 'pet' : 'normal';
    const key   = editState.arcana.key || null;
    const tier  = Math.max(0, Math.min(1, Number(editState.arcana.tier) || 0));
    built.arcana = { table, key, tier };
    const slot = arcanaBuildBaseOpSlot(table, key, tier);
    built.customBaseOps[0] = slot;
    built.customBaseOps[1] = null;
    built.customBaseOps[2] = null;
  }
  if (isScrollableForItem(rec)) {
    const sc = editState.scroll;
    const def = sc.id ? scrollById(sc.id) : null;
    if (def && def.type === sc.type && scrollAllowedForItem(def, rec)) {
      const stage = Math.max(1, Math.min(5, Number(sc.stage) || 1));
      built.scroll = { type: def.type, id: def.id, stage };
    } else {
      built.scroll = null;
    }
  }
  
  if (IncusedRing.isIncusedRingId(rec?.id) || YatikanuIncusedArmor.isTargetId(rec?.id) || AncientIncusedRing.isTargetId(rec?.id) || ChaosIncusedRing.isTargetId(rec?.id) || TrialIncusedRing.isTargetId(rec?.id) || FateIncusedEquipment.isTargetId(rec?.id) || SennoKisekiIncusedEquipment.isTargetId(rec?.id) || IncusedEarring.isTargetId(rec?.id)) {
    built.incusedRingLv = TrialIncusedRing.isTargetId(rec?.id)
      ? TrialIncusedRing.effectiveLv(rec?.id, editState.incusedRingLv)
      : IncusedRing.clampLv(editState.incusedRingLv);
  }

  if (isNonstandardItem(rec) && inv.nonstandard) {
    built.nxActive = true;
    built.nxUnlockedCount = inv.nxUnlockedCount;
    const nsOpenConverter = editState.nonstandard.openConverter || '';
    built.nonstandard = {
      grade: inv.nonstandard.grade || 'ult',
      slotCount: Math.max(0, Math.min(5, Number(inv.nonstandard.slotCount) || 0)),
      ops: Array.isArray(inv.nonstandard.ops) ? inv.nonstandard.ops.map((op) => op ? { ...op } : null) : [],
      openConverter: nsOpenConverter,
      openOps: [],
    };
    for (let i = 0; i < 5; i++) {
      const slot = inv.customBaseOps?.[i];
      built.customBaseOps[i] = slot && slot.source === 'nonstandard.base' ? { ...slot } : null;
    }
    for (let i = 0; i < 4; i++) {
      const op = nsOpenConverter ? nonstandardOpenOptionByKey(editState.nonstandard.openOps[i]) : null;
      const slot = buildNonstandardOpenSlot(op, nsOpenConverter);
      built.nxUnlockedOps[i] = slot;
      built.nonstandard.openOps[i] = op ? { key: op.key, name: op.name, value: op.value, stage: op.stage } : null;
    }
  }
  if (inv.ingotPrice !== undefined) built.ingotPrice = inv.ingotPrice;
  built.slotIndex = inv.slotIndex;
  built.equippedSlot = inv.equippedSlot;
  
  restoreShopAvailability(built, inv);
  preserveShopNative(built, inv, rec);
  restoreShopGameCorrections(built, inv);
  if (inv.shopObservedNx) preserveShopNx(built, inv, editState.shopNxEdited);
  if (!editState.shopBfEdited) restoreShopBf(built, inv);
  if (!editState.shopSeirenEdited) restoreShopSeiren(built, inv);
  const { selectedInv } = live;
  inventory._slots[inv.slotIndex] = built;
  if (selectedInv && selectedInv.inv.slotIndex === inv.slotIndex) {
    live.selectedInv = { inv: built, item: rec };
  }
  await recalcAll();
  await refreshEditUI();
  await renderEditInventoryGrid();
  return true;
}

async function changeEditNpcop(idx) {
  const target = editTargetSlotIdx;
  if (target < 0) return;
  const inv = inventory.get(target);
  const rec = inv && await Item.get(inv.itemId);
  if (!rec || target !== editTargetSlotIdx || inv !== inventory.get(target)) return;
  const op = editState.ops[idx];
  const source = npcSource(op, loader.optionPrefix);
  if (!source) return;
  const stage = Number(document.querySelector(`.edit-npcop-stage[data-eop="${idx}"]`).value);
  const stat = stage === 0 ? source.stat : document.querySelector(`.edit-npcop-stat[data-eop="${idx}"]`).value;
  try { editState.ops[idx] = buildNpcopSlot(op, stage, stat, loader.optionPrefix, rec, idx, loader.master); }
  catch (error) { alert(error.message); }
  renderNpcopControls(document, editState.ops[idx], loader.optionPrefix, idx);
  refreshEditSelectedOpLabels();
}

function bindEditTabEvents() {
  document.querySelectorAll('.edit-npcop-stage, .edit-npcop-stat').forEach(select => {
    select.addEventListener('change', () => changeEditNpcop(Number(select.dataset.eop)));
  });
  
  document.querySelectorAll('.edit-op-search-input').forEach((el) => {
    el.addEventListener('input', () => {
      const idx = Number(el.dataset.eop);
      renderEditOpResults(idx, el.value);
    });
  });
  document.querySelectorAll('.edit-op-search-results').forEach((sel) => {
    sel.addEventListener('change', () => {
      const idx = Number(sel.dataset.eop);
      selectEditOp(idx, sel.value);
      sel.style.display = 'none';
      const input = document.querySelector(`.edit-op-search-input[data-eop="${idx}"]`);
      if (input) input.value = '';
    });
  });
  document.querySelectorAll('.edit-op-triple').forEach(btn => {
    btn.addEventListener('click', () => tripleEditOp(Number(btn.dataset.eop)));
  });
  document.querySelectorAll('.edit-op-clear').forEach((btn) => {
    btn.addEventListener('click', () => clearEditOp(Number(btn.dataset.eop)));
  });
  
  document.querySelectorAll('.edit-op-tier').forEach((sel) => {
    sel.addEventListener('change', () => {
      const idx = Number(sel.dataset.eop);
      editState.opTiers[idx] = sel.value === '0' ? 0 : sel.value === '1' ? 1 : 2;
      if (editState.ops[idx]) delete editState.ops[idx].keepRoll;
    });
  });

  const incusedLv = document.getElementById('edit-incused-ring-lv');
  if (incusedLv) incusedLv.addEventListener('change', async () => {
    editState.incusedRingLv = IncusedRing.clampLv(incusedLv.value);
    
    if (editTargetSlotIdx >= 0) {
      const inv = inventory.get(editTargetSlotIdx);
      if (inv) {
        const rec = await Item.get(inv.itemId);
        if (IncusedRing.isIncusedRingId(rec?.id) || YatikanuIncusedArmor.isTargetId(rec?.id) || AncientIncusedRing.isTargetId(rec?.id) || ChaosIncusedRing.isTargetId(rec?.id) || TrialIncusedRing.isTargetId(rec?.id) || FateIncusedEquipment.isTargetId(rec?.id) || SennoKisekiIncusedEquipment.isTargetId(rec?.id) || IncusedEarring.isTargetId(rec?.id)) {
          if (TrialIncusedRing.isTargetId(rec?.id)) editState.incusedRingLv = TrialIncusedRing.effectiveLv(rec.id, editState.incusedRingLv);
          inv.incusedRingLv = editState.incusedRingLv;
          if (live.selectedInv && live.selectedInv.inv.slotIndex === inv.slotIndex) live.selectedInv.inv.incusedRingLv = editState.incusedRingLv;
          scheduleAutosave();
          await recalcAll();
          await renderEditInventoryGrid();
        }
        refreshEditIncusedRingPanel(rec);
      }
    }
  });

  const ultLv = document.getElementById('edit-ult-lv');
  if (ultLv) ultLv.addEventListener('change', () => { editState.ultLv = Math.max(1, Math.min(30, Number(ultLv.value) || 1)); });
  for (let i = 0; i < 3; i++) {
    const sel = document.getElementById(`edit-ult-base-${i}`);
    if (sel) sel.addEventListener('change', () => { editState.ultBaseOps[i] = sel.value || null; });
  }
  
  for (let i = 0; i < 3; i++) {
    const opSel = document.getElementById(`edit-abr-base-${i}`);
    const tierSel = document.getElementById(`edit-abr-tier-${i}`);
    if (opSel) opSel.addEventListener('change', () => {
      if (!opSel.value) { editState.abrSlots[i] = null; return; }
      editState.abrSlots[i] = { key: opSel.value, tier: editState.abrSlots[i]?.tier ?? 0 };
    });
    if (tierSel) tierSel.addEventListener('change', () => {
      if (editState.abrSlots[i]) editState.abrSlots[i].tier = Math.max(0, Math.min(2, Number(tierSel.value) || 0));
    });
  }
  
  const arcanaTable = document.getElementById('edit-arcana-table');
  const arcanaKey   = document.getElementById('edit-arcana-key');
  const arcanaTier  = document.getElementById('edit-arcana-tier');
  if (arcanaTable) arcanaTable.addEventListener('change', () => {
    editState.arcana.table = (arcanaTable.value === 'pet') ? 'pet' : 'normal';
    editState.arcana.key = null;
    refreshEditArcanaPanel();
  });
  if (arcanaKey) arcanaKey.addEventListener('change', () => { editState.arcana.key = arcanaKey.value || null; });
  if (arcanaTier) arcanaTier.addEventListener('change', () => { editState.arcana.tier = Math.max(0, Math.min(1, Number(arcanaTier.value) || 0)); });
  
  const scrollType  = document.getElementById('edit-scroll-type');
  const scrollId    = document.getElementById('edit-scroll-id');
  const scrollStage = document.getElementById('edit-scroll-stage');
  if (scrollType) scrollType.addEventListener('change', async () => {
    editState.scroll.type = scrollType.value || null;
    editState.scroll.id = null;
    const inv = editTargetSlotIdx >= 0 ? inventory.get(editTargetSlotIdx) : null;
    const rec = inv ? await Item.get(inv.itemId) : null;
    refreshEditScrollPanel(rec);
  });
  if (scrollId)    scrollId.addEventListener('change',    () => { editState.scroll.id    = scrollId.value || null; });
  if (scrollStage) scrollStage.addEventListener('change', () => { editState.scroll.stage = Math.max(1, Math.min(5, Number(scrollStage.value) || 1)); });
  
  const nxCount = document.getElementById('edit-nx-count');
  const nxConv  = document.getElementById('edit-nx-converter');
  if (nxCount) nxCount.addEventListener('change', async () => {
    editState.nxUnlockedCount = Math.max(0, Math.min(4, Number(nxCount.value) || 0));
    if (editTargetSlotIdx >= 0) {
      const inv = inventory.get(editTargetSlotIdx);
      const rec = inv ? await Item.get(inv.itemId) : null;
      if (rec) await refreshEditNxPanel(rec);
    }
  });
  if (nxConv)  nxConv.addEventListener('change', async () => {
    editState.shopNxEdited = [true,true,true,true];
    editState.nxConverter = nxConv.value || '';
    if (!editState.nxConverter) editState.nxUnlockedOps = [null, null, null, null];
    if (editTargetSlotIdx >= 0) {
      const inv = inventory.get(editTargetSlotIdx);
      const rec = inv ? await Item.get(inv.itemId) : null;
      if (rec) await refreshEditNxPanel(rec);
    }
  });
  document.querySelectorAll('.edit-nx-op-select').forEach((sel) => {
    sel.addEventListener('change', () => {
      const k = Number(sel.dataset.enx);
      (editState.shopNxEdited ||= [false,false,false,false])[k] = true;
      const name = sel.value;
      if (!name) { editState.nxUnlockedOps[k] = null; return; }
      
      const info = _editNxSlotOptionsCache[k].get(name);
      if (!info) { editState.nxUnlockedOps[k] = null; return; }
      editState.nxUnlockedOps[k] = {
        name: info.name,
        value: info.value ?? 0,
        converter: editState.nxConverter || 'normal',
      };
    });
  });
  const nsOpenConv = document.getElementById('edit-nonstandard-open-converter');
  if (nsOpenConv) nsOpenConv.addEventListener('change', async () => {
    editState.nonstandard.openConverter = nsOpenConv.value || '';
    editState.nonstandard.openOps = [null, null, null, null];
    if (editTargetSlotIdx >= 0) {
      const inv = inventory.get(editTargetSlotIdx);
      const rec = inv ? await Item.get(inv.itemId) : null;
      if (rec) refreshEditNonstandardOpenPanel(rec);
    }
  });
  document.querySelectorAll('.edit-nonstandard-open-select').forEach((sel) => {
    sel.addEventListener('change', () => {
      const k = Number(sel.dataset.ensOpen);
      const key = sel.value || '';
      editState.nonstandard.openOps[k] = key || null;
    });
  });
  
  document.getElementById('edit-seiren-section')?.addEventListener('change', () => { editState.shopSeirenEdited = true; });
  const seirenStage = document.getElementById('edit-seiren-stage');
  if (seirenStage) seirenStage.addEventListener('change', async () => {
    editState.seirenStage = Math.max(0, Math.min(15, Number(seirenStage.value) || 0));
    if (editTargetSlotIdx >= 0) {
      const inv = inventory.get(editTargetSlotIdx);
      const rec = inv ? await Item.get(inv.itemId) : null;
      if (rec) {
        
        const partKey = resolveEquipSlot(rec);
        if (partKey) {
          const _bStage = formState.seirenStage;
          const _bOps   = formState.seirenOps;
          formState.seirenStage = editState.seirenStage;
          formState.seirenOps   = [null, null, null, null, null];
          try {
            for (let k = 0; k < 5; k++) {
              const cur = editState.seirenOps[k];
              if (cur && cur.seirenSel) {
                applySeirenSelection(k, cur.seirenSel, partKey);
                editState.seirenOps[k] = formState.seirenOps[k] || null;
              }
            }
          } finally {
            formState.seirenStage = _bStage;
            formState.seirenOps   = _bOps;
          }
        }
        await refreshEditSeirenPanel(rec);
      }
    }
  });
  document.querySelectorAll('.edit-sop-select').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const k = Number(sel.dataset.esop);
      const val = sel.value;
      if (!val) { editState.seirenOps[k] = null; return; }

      const inv = (editTargetSlotIdx >= 0) ? inventory.get(editTargetSlotIdx) : null;
      const rec = inv ? await Item.get(inv.itemId) : null;
      const partKey = rec ? resolveEquipSlot(rec) : null;
      if (!partKey) { editState.seirenOps[k] = { seirenSel: val }; return; }
      const _bStage = formState.seirenStage;
      const _bOps   = formState.seirenOps;
      formState.seirenStage = editState.seirenStage;
      formState.seirenOps   = [null, null, null, null, null];
      try {
        applySeirenSelection(k, val, partKey);
        editState.seirenOps[k] = formState.seirenOps[k];
      } finally {
        formState.seirenStage = _bStage;
        formState.seirenOps   = _bOps;
      }
    });
  });
  
  const bfGrade = document.getElementById('edit-bfop-grade');
  const bfId    = document.getElementById('edit-bfop-id');
  const bfTier  = document.getElementById('edit-bfop-tier');
  for (const control of [bfGrade, bfId, bfTier]) control?.addEventListener('change', () => { editState.shopBfEdited = true; });
  if (bfGrade) bfGrade.addEventListener('change', () => {
    editState.bfop.grade = bfGrade.value || 'black';
    editState.bfop.id = null;
    refreshEditBfopPanel();
  });
  if (bfId)   bfId.addEventListener('change',   () => { editState.bfop.id   = bfId.value   || null; });
  if (bfTier) bfTier.addEventListener('change', () => { editState.bfop.tier = bfTier.value || 'top'; });

  const btnApply  = document.getElementById('edit-btn-apply');
  $('edit-btn-delete').addEventListener('click', async () => {
    const idx = editTargetSlotIdx;
    const inv = inventory.get(idx);
    if (!inv) return;
    const item = await Item.get(inv.itemId);
    if (!item || idx !== editTargetSlotIdx || inv !== inventory.get(idx)) return;
    const name = reportEquippedDisplayName(inv, item);
    if (!confirm('所持枠 ' + (idx + 1) + '「' + name + '」' + (inv.equippedSlot ? '（装備中）' : '') + 'を削除しますか？')) return;
    removeLoggedItem(idx);
    if (live.selectedInv?.inv === inv) live.selectedInv = null;
    editTargetSlotIdx = -1;
    await refreshEditUI();
    await recalcAll();
    await renderEditInventoryGrid();
  });
  const btnReload = document.getElementById('edit-btn-reload');
  if (btnApply) btnApply.addEventListener('click', async () => {
    try {
      if (!await applyEditToInv()) return;
      logWork('所持枠' + (editTargetSlotIdx + 1) + 'のアイテムに強化内容を適用しました');
      btnApply.value = '適用しました';
      clearTimeout(btnApply.feedbackTimer);
      btnApply.feedbackTimer = setTimeout(() => { btnApply.value = '適用 (再計算)'; }, 1800);
    } catch (e) { console.error(e); $('edit-apply-error').textContent = '装備の更新に失敗しました。「現在値を再読込」で内容を確認してください。'; }
  });
  if (btnReload) btnReload.addEventListener('click', async () => {
    if (editTargetSlotIdx < 0) return;
    const inv = inventory.get(editTargetSlotIdx);
    if (!inv) return;
    if (inv.ingotPrice !== undefined) {
      delete inv.ingotPrice;
      renderEquipmentCost();
      scheduleAutosave();
    }
    await loadEditStateFromInv(inv);
    if (inv !== inventory.get(editTargetSlotIdx)) return;
    refreshEditedOpSlots();
    opFilters['edit-'].clear();
    await refreshEditUI();
  });
}

function initEnhanceTab() {
  bindEditTabEvents();
  bindEditInventoryEvents();

  renderEditInventoryGrid().catch(() => {  });
}

  return {
    buildItemDetailHtml, editState, renderEditInventoryGrid, loadEditStateFromInv, refreshEditUI,
    refreshEditIncusedRingPanelForTarget, renderEditOpResults, refreshEditCurrentOpSearchResults,
    refreshEditSelectedOpLabels, initEnhanceTab,
    get target() { return editTargetSlotIdx; },
    set target(index) { editTargetSlotIdx = index; },
  };
}
