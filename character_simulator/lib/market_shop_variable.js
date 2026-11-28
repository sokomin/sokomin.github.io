import { isAreaBossRing, getOpsForRing } from './area_boss_ring.js';
import { isArcana, getDefs } from './arcana.js';
import { shopNativeTemplate } from './market_shop_effects.js';
import { shopPlain } from './market_shop_native.js';
import { formatOpText } from './op_text_formatter.js';

export const SHOP_VARIABLE_GROUP = '変更可能なオプション';
export const SHOP_VARIABLE_GROUP_LEGACY = '変更可能オプション';

const ELEMENTS = {
  fire_dmg: 195, water_dmg: 196, wind_dmg: 197, earth_dmg: 198, light_dmg: 199, dark_dmg: 200,
  fire_weak: 188, water_weak: 189, wind_weak: 190, earth_weak: 191, light_weak: 192, dark_weak: 193,
};
const COMMON = { ...ELEMENTS, def_pct: 351, hp_pct: 352, magic_dmg: 201, atk_min: 721, atk_max: 722,
  phys_crit_chance: 70, phys_crit_dmg: 463 };
const RING_EFFECTS = {
  ...COMMON, cp_pct: 353, magic_weak: 194, atkspd: 74, eva: 110, hit: 72, mvspd: 302, all_resist: 86,
  str_flat: 63, wiz_flat: 64, int_flat: 65, con_flat: 66, agi_flat: 67, chs_flat: 68, luc_flat: 69,
  str_lv: 796, agi_lv: 797, con_lv: 798, wiz_lv: 799, int_lv: 800, chs_lv: 801, luc_lv: 802,
  denrin_kanden: 975, denrin_pvp_dmg: 472, denrin_enemy_pcr: 623, enma_self: 977, enma_pvp_def: 473, enma_dmg_red: 657,
  daten_curse: 976, daten_mstr_dmg: 754, daten_mcrit_dmg: 752, daten_mstr_rate: 723, magic_crit_chance: 461,
  neppu_shield: 1005, neppu_final: 724, neppu_double_crit: 464,
  scorpion_limit_phys_pct: 704, scorpion_limit_magic_pct: 706, scorpion_limit_phys_flat: 703,
  scorpion_limit_magic_flat: 705, scorpion_final_def_ignore: 756, scorpion_magic_cap: 733,
  scorpion_strong_damage: 755, scorpion_strong_rate: 462, scorpion_attack: 460,
};
const ARCANA_EFFECTS = {
  ...COMMON, phys_dmg: 460, double_crit_dmg: 464, enemy_crit_resist: 623, all_skill_lv: 109, def_flat: 0, hp_flat: 725,
  pet_magic_dmg: 717, pet_phys_dmg: 683, pet_phys_crit_chance: 685, pet_phys_crit_dmg: 687,
  pet_double_crit_dmg: 688, pet_enemy_crit_resist: 745,
};
const FIRST_RING_SLOT = new Set([975, 472, 623, 977, 473, 657, 976, 754, 752, 1005, 724, 464]);
const HIDDEN_RING_SCALE = { 975: 1, 976: 10, 977: 1000 };
const variableCache = new WeakMap();

function optionsByText(itemId, loader) {
  let cache = variableCache.get(loader);
  if (!cache) variableCache.set(loader, cache = new Map());
  if (cache.has(itemId)) return cache.get(itemId);
  const arcana = isArcana(itemId);
  const table = itemId === 13354 ? 'pet' : 'normal';

  const definitions = arcana ? getDefs(table) : getOpsForRing(itemId);
  const byText = new Map();
  for (const def of definitions) {
    const opId = (arcana ? ARCANA_EFFECTS : RING_EFFECTS)[def.key];
    const template = shopNativeTemplate(loader, { slotKind: 'base', opId });
    if (!template) continue;
    const values = def.divisors || def.values;
    values.forEach((value, tier) => {
      const args = def.divisors ? [value, def.addValue] : [value];
      const key = shopPlain(formatOpText(template, args));
      const slots = arcana || FIRST_RING_SLOT.has(opId) || opId === 723 && tier === 0 ? [0] : def.slots || [0, 1, 2];
      const entry = arcana ? { arcanaKey: def.key, arcanaTier: tier, arcanaTable: table } : { abrKey: def.key, abrTier: tier };
      if (!byText.has(key)) byText.set(key, []);
      const scale = HIDDEN_RING_SCALE[opId];
      byText.get(key).push({ slots, entry, value: scale == null ? undefined : Math.round(value * scale) });
    });
  }
  cache.set(itemId, byText);
  return byText;
}

export function shopVariableOptions(groups, itemId, loader) {
  const current = groups.get(SHOP_VARIABLE_GROUP);
  const legacy = groups.get(SHOP_VARIABLE_GROUP_LEGACY);
  const arcana = isArcana(itemId);
  if (!current && !legacy && itemId !== 14460) return {};
  if ((current && legacy) || (!arcana && !isAreaBossRing(itemId))) throw Error('変更可能なオプションの形式が不正です');
  const lines = current || legacy;
  const slots = [null, null, null];
  const metadata = line => legacy && line.label == null && /^残りの変換回数\d+回$/.test(shopPlain(line.text));
  const effects = lines?.filter(line => !metadata(line));
  if (!effects?.length || effects.length > (arcana ? 1 : 3) || lines.length - effects.length > 1) {
    throw Error('変更可能なオプションの枠が不正です');
  }
  const candidates = optionsByText(itemId, loader);
  for (const line of effects) {
    const label = shopPlain(line.label);
    const match = (legacy ? /^\[([1-3])次\]$/ : /^([1-3])次$/).exec(label);
    const index = match ? Number(match[1]) - 1 : -1;
    if (index < 0 || (arcana && index !== 0) || slots[index] || (line.slot != null && line.slot !== index + 1)) {
      throw Error('変更可能なオプションの枠が不正です');
    }
    const matches = candidates.get(shopPlain(line.text))?.filter(row => row.slots.includes(index) && row.value === line.value) || [];
    if (matches.length !== 1) throw Error('変更可能なオプションの効果または値を復元できません: ' + line.text);
    slots[index] = { ...matches[0].entry };
  }
  const result = { customBaseOps: slots };
  if (arcana) result.arcana = { table: slots[0].arcanaTable, key: slots[0].arcanaKey, tier: slots[0].arcanaTier };
  return result;
}
