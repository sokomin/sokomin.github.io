import { getMonsterById, getMonstersForMap } from './map_monster.js';
import { getSecretMapMonsterModifier } from './map_monster_modifiers.js';

const SECRET_MAP_DATA_URL = './lib/data/secret_maps.json';

const phaseBosses = new Map([
  ['GateofSun|000', [
    { monsterId: 2208, lvMin: 1250, hpMul: 102171.05836189653, damageCutPct: 99.5 },
  ]],
  ['Starcasket_of_Quiet|000', [
    { monsterId: 2251, lvMin: 1250, hp: 2002e9, damageCutPct: 99.5 },
    { monsterId: 2254, name: '深淵の中の星、エルシュカ', lvMin: 1250, hp: 2002e9, damageCutPct: 99.75 },
  ]],
  ['Larica|000', [
    { monsterId: 2391, lvMin: 1250, hp: 202e9, damageCutPct: 99.5, allowHunt: true },
  ]],
  ['Tomb_of_Klippe|000', [
    { monsterId: 2347, name: '大海をかき回すヌケロン', lvMin: 1250, hpMul: 2554276.4590474134, damageCutPct: 99.5 },
  ]],
]);

const subjugation = new Map([
  ['ArenaBoss4|000', { monsterId: 1940, name: 'アスタロト（デイリー）', lvMin: 800, hp: 800000000, factor: 50 }],
  ['ArenaBoss1|000', { monsterId: 1941, name: 'シュラグ（デイリー）', lvMin: 900, hp: 600000000, factor: 40 }],
  ['ArenaBoss7|000', { monsterId: 1942, name: 'ファルコン（デイリー）', lvMin: 1000, hp: 800000000, factor: 40 }],
  ['ArenaBoss3|000', { monsterId: 1943, name: 'ゲリオ（デイリー）', lvMin: 1100, hp: 1000000000, factor: 30 }],
]);

function target(monsterId, damageCutPct, name, lvMin, hp, lvMax = lvMin) {
  return { monsterId, damageCutPct, name, lvMin, lvMax, hp };
}

const encounterTargets = new Map([
  ['Selkepia|000', [target(2384, 55, 'セルケピア（デイリー）', 1250, 850000000)]],
  ['Selkepia2|000', [target(2388, 30, 'セルケピア（週間）', 1250, 2000000000)]],
  ['ArenaBoss1|000', [target(1874, 0, 'シュラグ（週間）', 1200, 1665911500)]],
  ['ArenaBoss3|000', [
    target(1846, 99.75, 'ゲリオ（週間・第1段階）', 1000, 1774876500),
    target(1837, 99.8, 'ゲリオ（週間・第2段階）', 1000, 1784989500),
  ]],
  ['ArenaBoss7|000', [target(2101, 20, 'ファルコン（週間）', 1200, 1589319600)]],
  ['EliteArenaBoss1|000', [
    target(1968, 90, 'タビアクート（初級・第1形態）', 1500, 1280802000),
    target(1969, 90, 'タビアクート（初級・第2形態）', 1500, 1421690220),
  ]],
  ['EliteArenaBoss2|000', [target(2116, 95.5, 'スザルアンキール（初級）', 1500, 1514602000)]],
  ['Venom_lab_deep|000', [target(2239, 80)]],
  ['Uposmires|000', [
    target(2075, 91, 'オナクシヌ', 1675, 1680000000),
    target(2066, 93.69, '汚染スライム', 1500, 1102500000),
    target(2071, 93.69, '精鋭狂信徒', 1500, 1118250000),
    target(2065, 93.69, '沼地コブラ', 1500, 1102500000),
    target(2074, 93.69, '汚染エイ', 1500, 1135147900),
    target(2070, 93.69, '沼地クロコダイル', 1500, 1135147900),
    target(2063, 93.69, 'ダークライダー', 1500, 1248662600),
  ]],
  ['Ring_of_the_Primitiveness|000', [
    target(2130, 91.69, 'ボルターティテカ', 1700, 1862645000),
    target(2123, 94.01, 'デスライダー', 1680, 1267392500, 1690),
    target(2131, 93.69, 'ライフスプレダ', 1680, undefined, 1690),
  ]],
  ['Dimension_01|000', [
    target(865, 30, '装甲ボーンキメラ1 Zin', 950, 54755500),
    target(606, 30, 'レイスZin', 950, 97034200),
  ]],
  ['Dimension_04|000', [
    target(1644, 50, '腐乱死体', 1250, 193177670),
    target(1647, 50, '休めぬ兵士', 1250, 204981035),
    target(1658, 40, '生命の看視者', 1250, 178320040),
  ]],
  ['Dimension_05|000', [
    target(1787, 65, '森の生霊Zin', 1350, 200040050),
    target(1884, 50, 'ジャガー', 1350, 200000000),
    target(1888, 60, '純白のスミロドン', 1350, 216015100),
  ]],
  ['Dimension_06|000', [
    target(1884, 91, 'ジャガー', 1450, 920000000),
    target(1885, 91, '調教ジャガー', 1450, 1000000000),
    target(1886, 91, 'エルダージャガー', 1450, 1428000000),
    target(1889, 91, 'イニグ族の狩人', 1450, 969975930),
    target(1891, 91, 'イニグ族の守護者', 1450, 848160150),
    target(1965, 91, '夜の生霊', 1450, 951986750),
    target(1882, 91, '彷徨いの妖精', 1450, 980685093),
  ]],
]);

const klippeMap = {
  id: 'secret:Tomb_of_Klippe|000', key: 'Tomb_of_Klippe|000', secretId: 10203,
  name: 'クリペの墓', rmdIndex: '000', levelMin: 1250, levelMax: 1250, monsters: [],
};

let loadPromise = null;
let secretMaps = [];
let secretMapById = new Map();

export async function loadSecretMapIndex(url = SECRET_MAP_DATA_URL) {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('fetch failed: ' + url + ' status=' + response.status);
    const data = await response.json();
    if (!data || !Array.isArray(data.maps)) throw new Error('invalid secret map data');
    const maps = data.maps.filter((map) => map && typeof map.id === 'string' && Array.isArray(map.monsters));
    if (!maps.some((map) => map.id === klippeMap.id)) maps.push(klippeMap);
    if (!maps.some(map => map.key === 'Dimension_04|000')) maps.push({
      id: 'secret:Dimension_04|000', key: 'Dimension_04|000', name: '第4区域 - 亡霊の谷',
      rmdIndex: '000', levelMin: 1200, levelMax: 1299, monsters: [],
    });
    for (const map of maps) {
      if (map.key === 'Dimension_06|000') map.name = '第6区域 - 捕食の輪廻';
      for (const item of encounterTargets.get(map.key) ?? []) {
        if (item.name && !map.monsters.some(row => row.monsterId === item.monsterId)) map.monsters.push(item);
      }
    }
    secretMaps = maps;
    secretMapById = new Map(secretMaps.map((map) => [map.id, map]));
    return secretMaps;
  })().catch(error => {
    loadPromise = null;
    throw error;
  });
  return loadPromise;
}

export function getSecretMapList() {
  return secretMaps.map((map) => ({
    id: map.id,
    name: map.name,
    rmdIndex: map.rmdIndex,
    levelMin: Number(map.levelMin) || 0,
    levelMax: Number(map.levelMax) || 0,
  }));
}

export function searchSecretMaps(query) {
  const needle = normalizeQuery(query);
  if (!needle) return getSecretMapList();
  return getSecretMapList().filter((map) => normalizeQuery(map.name).includes(needle));
}

export function getSecretMapMeta(id) {
  return secretMapById.get(String(id)) || null;
}

export function getSecretMonsterModifier(secretKey, monsterId, level) {
  const base = getSecretMapMonsterModifier(secretKey);
  const item = encounterTargets.get(secretKey)?.find(row => row.monsterId === monsterId);
  if (item) return { ...base, enemies: { ...base.enemies, [monsterId]: item }, damageCutPct: item.damageCutPct };
  const trial = subjugation.get(secretKey);
  if (trial && trial.monsterId === monsterId && (level == null || level === trial.lvMin)) {
    return { ...base, enemies: { [monsterId]: trial }, damageCutPct: 100 - 100 * trial.factor };
  }
  const boss = phaseBosses.get(secretKey)?.find((row) => row.monsterId === monsterId);
  if (!boss) return base;
  if (boss.hp && (level == null || level === boss.lvMin)) return { ...base, enemies: { ...base.enemies, [monsterId]: boss }, damageCutPct: boss.damageCutPct };
  return { ...base, hpMul: boss.hpMul ?? base.hpMul, damageCutPct: boss.damageCutPct };
}

export function getMonstersForSecretMap(id) {
  const map = getSecretMapMeta(id);
  if (!map) return [];
  if (map.key === 'Festival_of_Glory|000') return getMonstersForMap(1143);
  const result = [];
  const trial = subjugation.get(map.key);
  const bosses = trial ? [trial] : phaseBosses.get(map.key) ?? [];
  const missingBosses = bosses.filter((boss) => !map.monsters.some((row) => row.monsterId === boss.monsterId));
  for (const row of [...map.monsters, ...missingBosses]) {
    const monster = getMonsterById(row.monsterId);
    if (!monster) continue;
    const boss = phaseBosses.get(map.key)?.find((item) => item.monsterId === row.monsterId);
    const item = encounterTargets.get(map.key)?.find(entry => entry.monsterId === row.monsterId);
    result.push({
      mapMobName: trial?.monsterId === row.monsterId ? trial.name : (item?.name || row.name || monster.name),
      ...(item?.name ? { encounterName: true } : {}),
      ...(trial?.monsterId === row.monsterId ? { subjugationTrial: true } : {}),
      ...(boss ? { bossEstimate: true, allowHunt: !!boss.allowHunt } : {}),
      lvMin: Number(row.lvMin) || Number(map.levelMin) || 1,
      lvMax: Number(row.lvMax) || Number(row.lvMin) || Number(map.levelMin) || 1,
      width: 0,
      height: 0,
      monster,
    });
  }
  return result;
}

function normalizeQuery(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}
