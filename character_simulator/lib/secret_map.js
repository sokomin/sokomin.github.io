import { getMonsterById, getMonstersForMap } from './map_monster.js';
import { getSecretMapMonsterModifier } from './map_monster_modifiers.js';

const SECRET_MAP_DATA_URL = './lib/data/secret_maps.json';

const phaseBosses = new Map([
  ['GateofSun|000', [
    { monsterId: 2208, lvMin: 1250, hpMul: 102171.05836189653, damageCutPct: 99.5 },
  ]],
  ['Starcasket_of_Quiet|000', [
    { monsterId: 2251, lvMin: 1250, hpMul: 2554276.4590474134, damageCutPct: 99.5 },
    { monsterId: 2254, name: '深淵の中の星、エルシュカ', lvMin: 1250, damageCutPct: 99.5 },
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
  ['Selkepia|000', { monsterId: 2384, name: 'セルケピア（デイリー）', lvMin: 1250, hp: 850000000, factor: 30 }],
  ['Selkepia2|000', { monsterId: 2388, name: 'セルケピア（週間）', lvMin: 1250, hp: 2000000000, factor: 0.1 }],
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
    result.push({
      mapMobName: trial?.monsterId === row.monsterId ? trial.name : row.name || monster.name,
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
