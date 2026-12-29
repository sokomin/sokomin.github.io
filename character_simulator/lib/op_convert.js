

const DATA_BASE = './lib/data/op_convert';
const SOURCES = {
  replica:  DATA_BASE + '/replica.json',
  normal:   DATA_BASE + '/normal.json',
  improved: DATA_BASE + '/normal.json',
  burning:  DATA_BASE + '/burning.json',
  college:  DATA_BASE + '/college.json',
};
const NAME_MAP_URL = DATA_BASE + '/op_name_mapping.json';

export const CONVERTER_LABELS = {
  replica:  'レプリカ',
  normal:   '通常',
  improved: '改',
  burning:  '灼熱',
  college:  '協会',
};

export const PROB_KEY = {
  replica:  'prob',
  normal:   'prob_normal',
  improved: 'prob_improved',
  burning:  'prob',
  college:  'prob',
};

export const CONVERTER_GRADE_REQUIRED = {
  replica:  true,
  normal:   true,
  improved: true,
  burning:  false,   
  college:  false,
};

let _data = null;     
let _nameMap = null;  
let _nameMapLoad = null;
let normalLoad = null;

export async function loadNormalConverter() {
  if (!_data?.normal && !normalLoad) {
    normalLoad = fetch(SOURCES.normal).then(async response => {
      if (!response.ok) throw Error('normal.json');
      const normal = await response.json();
      if (!Array.isArray(normal?.tables) || !normal.tables.length) throw Error('normal.json');
      _data = {..._data, normal};
    }).finally(() => { normalLoad = null; });
  }
  await Promise.all([normalLoad, loadOpConvertNameMap()]);
  return _data.normal;
}

const _KIND_TO_COLLEGE_CATEGORY = {
  4: 'college_weapon', 18: 'college_weapon', 20: 'college_weapon', 21: 'college_weapon',
  22: 'college_weapon', 23: 'college_weapon', 25: 'college_weapon', 26: 'college_weapon',
  28: 'college_weapon', 32: 'college_weapon', 58: 'college_weapon', 82: 'college_weapon',
  29: 'college_weapon_pet',
  16: 'college_armor',
  17: 'college_armor',
  10: 'college_ear_cape',
  11: 'college_ear_cape',
  0:  'college_helmet',
  1:  'college_crown',
  6:  'college_belt',
  2:  'college_glove_bracelet',
  5:  'college_glove_bracelet',
  7:  'college_boots',
  8:  'college_necklace',
};

export async function loadOpConvertNameMap() {
  if (_nameMap) return _nameMap;
  if (!_nameMapLoad) {
    _nameMapLoad = (async () => {
      const response = await fetch(NAME_MAP_URL);
      if (!response.ok) throw new Error('解放OP変換データを取得できません');
      const nameMap = await response.json();
      if (!nameMap?.mapping || typeof nameMap.mapping !== 'object' || Array.isArray(nameMap.mapping)) {
        throw new Error('解放OP変換データの形式が正しくありません');
      }
      _nameMap = nameMap;
      return nameMap;
    })().finally(() => { _nameMapLoad = null; });
  }
  return _nameMapLoad;
}

export async function loadOpConvertData() {
  if (_data?.replica && _nameMap) return { ..._data, nameMap: _nameMap };
  const [replica, normal, burning, college, nameMap] = await Promise.all([
    fetch(SOURCES.replica).then((r) => r.ok ? r.json() : Promise.reject(new Error('replica.json'))),
    loadNormalConverter(),
    fetch(SOURCES.burning).then((r) => r.ok ? r.json() : Promise.reject(new Error('burning.json'))),
    fetch(SOURCES.college).then((r) => r.ok ? r.json() : Promise.reject(new Error('college.json'))),
    loadOpConvertNameMap(),
  ]);
  _data = { replica, normal, burning, college };
  return { ..._data, nameMap };
}

const _KIND_TO_NORMAL_CATEGORY = {
  
  4: '1', 18: '1', 20: '1', 21: '1', 22: '1', 23: '1', 25: '1',
  26: '1', 28: '1', 32: '1', 58: '1', 82: '1',
  29: '100',  
  
  17: '700',  
  16: '7',    
  8:  '2',    
  0:  '3',    
  1:  '300',  
  10: '4',    
  11: '4',    
  6:  '5',    
  2:  '6',    
  5:  '6',    
  7:  '8',    
};

const _KIND_TO_BURNING_CATEGORY = {
  
  4: 'rg1', 18: 'rg1', 20: 'rg1', 21: 'rg1', 22: 'rg1', 23: 'rg1', 25: 'rg1',
  26: 'rg1', 28: 'rg1', 29: 'rg1', 32: 'rg1', 58: 'rg1', 82: 'rg1',
  
  17: 'rg3', 
  16: 'rg2', 
  8:  'rg10', 
  0:  'rg5', 
  1:  'rg6', 
  10: 'rg4', 
  11: 'rg4', 
  6:  'rg7', 
  2:  'rg8', 
  5:  'rg8', 
  7:  'rg9', 
};

export function resolveItemCategory(itemRec, converter) {
  if (!itemRec) return null;
  const kind = Number(itemRec.kind);
  if (converter === 'burning') return _KIND_TO_BURNING_CATEGORY[kind] || null;
  if (converter === 'college') return _KIND_TO_COLLEGE_CATEGORY[kind] || null;
  return _KIND_TO_NORMAL_CATEGORY[kind] || null;
}

export function resolveItemGradeForConvert(itemRec) {
  if (!itemRec) return null;
  const g = Number(itemRec.grade);
  if (g === 9 || (itemRec.nxAvailable && g === 6)) return 'ULT';
  if (g === 8 || (itemRec.nxAvailable && g === 5)) return 'DXU';
  if (g === 7) return 'normalU';
  
  const name = String(itemRec.name || '');
  if (/ULT|UMU|ウポス/.test(name)) return 'ULT';
  if (/DX/.test(name)) return 'DXU';
  if (itemRec.nxAvailable) return 'normalU';
  return null;
}

function _findTable(data, category_id, grade, slot) {
  if (!data || !Array.isArray(data.tables)) return null;
  return data.tables.find((t) =>
    String(t.category_id) === String(category_id) &&
    (t.grade || null) === (grade || null) &&
    Number(t.slot) === Number(slot)
  ) || null;
}

export function listOptionsForSlot(converter, categoryId, grade, slot) {
  if (!_data) return [];
  const src = (converter === 'improved') ? _data.normal : _data[converter];
  if (!src) return [];
  
  const gradeForLookup = (converter === 'burning' || converter === 'college') ? null : grade;
  const tbl = _findTable(src, categoryId, gradeForLookup, slot);
  if (!tbl) return [];
  const probKey = PROB_KEY[converter];

  

  return tbl.options.map((o) => ({
    name:  o.name,
    value: o.value,
    prob:  Number(o[probKey] || 0),
  }));
}




const convertedStats = new Map(Object.entries({
  魔法致命打確率増加: 'magicCritRate',
  魔法強打発動確率: 'magicStrongRate',
  ダブルクリティカルダメージ減少: 'damageReduceFromDoubleCrit',
  物理クリティカルに対する抵抗増加: 'physCritResist',
  物理クリティカルに対する耐性増加: 'physCritResist',
  基本物理攻撃力増加: 'physDamagePercent',
  基本物理ダメージ増加: 'physDamagePercent',
  PVP状態時の防御力増加: 'pvpDefense',
  PVP状態時防御力増加: 'pvpDefense',
  PVP防御力増加: 'pvpDefense',
  ターゲット即死確率増加: 'instantKillAtk',
  ターゲット即時確率: 'instantKillAtk',
  敵に与えた魔法ダメージの一部を体力に吸収: 'magicHpDrainPercent',
  'n%の確率で魔法ダメージのnを体力で吸収': 'magicHpDrainPercent',
  'n%の確率で魔法ダメージのn%を体力': 'magicHpDrainPercent',
  'アンデッド・悪魔型キャラに魔法ダメージ増加%': ['vsUndeadMagic','vsDemonMagic'],
  '動物・神獣型キャラに魔法ダメージ増加%': ['vsAnimalMagic','vsDeityMagic'],
  'アンデッド・悪魔型キャラに物理ダメージ増加%': ['vsUndeadPhys','vsDemonPhys'],
  '動物・神獣型キャラに物理ダメージ増加%': ['vsAnimalPhys','vsDeityPhys'],
}));
const convertedAliases = new Map(Object.entries({
  sumAllStats: ['str','agi','con','int','wiz','chs','luc'],
  attrEnhanceAll: ['attrFire','attrWater','attrWind','attrEarth','attrLight','attrDark'],
  allStatusResist: ['statusResist','statDownResist','curseResist'],
  allStatusResistFinal: 'finalStatusResist',
  atkFinal: 'finalAttackPercent',
}));
const elementNames = { 火:'Fire', 水:'Water', 風:'Wind', 大地:'Earth', 光:'Light', 闇:'Dark' };


export function resolveOpName(name) {
  if (!_nameMap || !_nameMap.mapping) return null;
  if (!name) return null;
  const label = String(name).normalize('NFKC').trim().replace(/L[vV]\d+$/, '');
  const element = /^(火|水|風|大地|光|闇)(属性抵抗力増加|耐性)$/.exec(label);
  if (element) return {statId: 'attr' + elementNames[element[1]] + 'Resist'};
  const target = convertedStats.get(label);
  if (target) return Array.isArray(target) ? {stats:target} : {statId:target};
  if (/^(ペット召喚獣防御者の属性吸収値を無視|\(召喚獣、ペット\)防御者の属性吸収値を無視|ペット・召喚獣敵属性吸収無視)$/.test(label)) {
    return {statId:'petAbsorbIgnore'};
  }
  
  let v = _nameMap.mapping[name];
  if (v == null) {

    
    const normalized = String(name)
      .replace(/LV(\d)/g, 'Lv$1')
      .replace(/　/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    v = _nameMap.mapping[normalized];
  }
  if (v == null) return null;
  if (typeof v === 'number') return { familyId: v };
  if (typeof v === 'string') {
    
    if (v.startsWith('STAT:')) {
      const stat = convertedAliases.get(v.slice(5)) ?? v.slice(5);
      return Array.isArray(stat) ? {stats:stat} : {statId:stat};
    }
    
    if (v.startsWith('OPID:'))  return { opId: Number(v.slice(5)) };
  }
  return null;
}

function parseOpConvertValue(raw) {
  if (raw == null) return { value: 0 };
  if (typeof raw === 'number') return { value: raw };
  const s = String(raw).normalize('NFKC').trim().replace(/,/g, '');
  
  const ratioMatch = s.match(/^\+?(\d+)\s*\/\s*(\d+)/);
  if (ratioMatch) {
    return { addValue: Number(ratioMatch[1]) || 0, divisor: Number(ratioMatch[2]) || 1 };
  }
  
  const numMatch = s.match(/^([+\-]?\d+(?:\.\d+)?)/);
  if (numMatch) return { value: Number(numMatch[1]) || 0 };
  return { value: 0 };
}

export function buildOpConvertSlot(opEntry, converter) {
  if (!opEntry || !opEntry.name) return null;
  const resolved = resolveOpName(opEntry.name);
  const parsed = parseOpConvertValue(opEntry.value);
  const base = {
    source:        'nx.unlocked',
    _nxConverted:  true,
    ocConverter:   converter,
    ocName:        opEntry.name,
    ocValue:       opEntry.value,    
  };
  const raw = String(opEntry.value).normalize('NFKC').replace(/[,\s]/g, '');
  
  const pool = /^最大(HP|CP|体力)増加(%?)(?:Lv\d+)?$/i.exec(opEntry.name.normalize('NFKC').replace(/\s/g, ''));
  if (pool && (pool[2] || raw.endsWith('%'))) {
    return {...base,statId:pool[1].toUpperCase() === 'CP' ? 'cpPercent' : 'hpPercent',value:parsed.value};
  }
  const limit = /^(\d+)\/(\d+(?:\.\d+)?)%$/.exec(raw);
  if (limit && /限界ダメージ/.test(opEntry.name)) {
    const types = opEntry.name.includes('魔法') ? ['Phys','Magic'] : ['Phys'];
    return {...base,statAxes:types.flatMap(type => [
      {statId:'limitBreak'+type+'Flat',value:Number(limit[1])},
      {statId:'limitBreak'+type+'Percent',value:Number(limit[2])},
    ])};
  }
  if (resolved?.stats) return {...base,stats:[...resolved.stats],value:parsed.value};
  if (resolved?.statId === 'petAbsorbIgnore') return {...base,statId:resolved.statId,value:1};
  const drain = /^(\d+(?:\.\d+)?)%\/(\d+(?:\.\d+)?)%$/.exec(raw);
  if (drain && resolved?.statId === 'magicHpDrainPercent') {
    return {...base,statId:resolved.statId,value:Number(drain[1])*Number(drain[2])/100};
  }
  if (!resolved) {
    
    return {
      ...base,
      familyId:       -1,
      value:          parsed.value || 0,
      isDisplayOnly:  true,
    };
  }
  
  if (parsed.addValue != null && resolved.familyId != null) {
    return {
      ...base,
      familyId: resolved.familyId,
      addValue: parsed.addValue,
      divisor:  parsed.divisor,
    };
  }
  
  if (resolved.familyId != null) {
    return { ...base, familyId: resolved.familyId, value: parsed.value || 0 };
  }
  if (resolved.statId) {
    return { ...base, statId: resolved.statId, value: parsed.value || 0 };
  }

  if (resolved.opId != null) {
    return {
      ...base,
      opId:          resolved.opId,
      value:         parsed.value || 0,
      isDisplayOnly: true,
    };
  }
  return { ...base, familyId: -1, value: parsed.value || 0, isDisplayOnly: true };
}
