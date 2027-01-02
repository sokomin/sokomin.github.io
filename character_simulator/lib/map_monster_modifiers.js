

export const IDENTITY_MODIFIER = Object.freeze({
  hpMul:   1.0,
  atkMul:  1.0,
  defMul:  1.0,
  statMul: 1.0,
  damageCutPct: 0,
  resAdd:  Object.freeze({ fire: 0, water: 0, wind: 0, earth: 0, light: 0, dark: 0 }),
  extraNotes: '',
});

export const MAP_MONSTER_MOD_TABLE = {
  
};

const MODIFIER_CSV_URL = './lib/data/map_monster_modifiers.csv?v=39ed9d4f9034';
const SECRET_MODIFIER_CSV_URL = './lib/data/secret_map_monster_modifiers.csv';
let csvModifierTable = {};
let secretCsvModifierTable = {};
let csvLoadPromise = null;

export async function loadMapMonsterModifiers(url = MODIFIER_CSV_URL) {
  if (csvLoadPromise) return csvLoadPromise;
  csvLoadPromise = (async () => {
    const [res, secretRes] = await Promise.all([fetch(url), fetch(SECRET_MODIFIER_CSV_URL)]);
    if (!res.ok) throw new Error('fetch failed: ' + url + ' status=' + res.status);
    if (!secretRes.ok) throw new Error('fetch failed: ' + SECRET_MODIFIER_CSV_URL + ' status=' + secretRes.status);
    csvModifierTable = parseModifierCsv(await res.text());
    secretCsvModifierTable = parseSecretModifierCsv(await secretRes.text());
    return csvModifierTable;
  })().catch(error => {
    csvLoadPromise = null;
    throw error;
  });
  return csvLoadPromise;
}

export function getSecretMapMonsterModifier(secretKey) {
  const override = secretCsvModifierTable[String(secretKey || '')];
  return mergeWithIdentity(override);
}

function byLevel(low, hpLow, high, hpHigh) {
  return level => Math.round(hpLow + (hpHigh - hpLow) *
    (Math.max(low, Math.min(high, level)) - low) / (high - low));
}

function field(hp, factor) {
  return { hp, factor };
}

const north = {
  2059: 111837230, 2061: 105000000, 2064: 111837230,
  2067: 105000000, 2068: 105000000, 2073: 106511650,
};
const swamp = {
  2063: 124866260, 2065: 110250000, 2066: 110250000,
  2070: 113514790, 2071: 111825000, 2074: 113514790,
};
const south = {
  ...swamp, 2059: 111837230, 2062: 123020950, 2064: 111837230, 2073: 106511650,
};
const mire = {
  ...swamp, 2118: 111903750, 2121: 115217510, 2122: 113502370,
  2123: 126739250, 2124: 111903750, 2125: 115217510,
};
function halfDamage(hps) {
  return Object.fromEntries(Object.entries(hps).map(([id,hp]) => [id, field(hp, 0.5)]));
}
const phaseHp = field(1_000_000_000);
const passEnemies = {2211: phaseHp, 2216: phaseHp, 2246: phaseHp, 2242: phaseHp};
const ruinEnemies = {2212: phaseHp, 2214: phaseHp};
const mizuna = Object.fromEntries([2209,2213,2240,2244].map(id => [id, field(800_000_000)]));
const hanob = Object.fromEntries([2211,2216,2246,2242].map(id => [id, field(1_333_333_333)]));
const enemyStats = {
  605: {2210: phaseHp, 2215: phaseHp, 2241: phaseHp, 2245: phaseHp},
  607: passEnemies,
  608: passEnemies,
  609: hanob,
  610: hanob,
  721: mizuna,
  722: mizuna,
  723: ruinEnemies,
  724: ruinEnemies,
  796: {
    1154: field(byLevel(1052,5501513,1073,5611649), 1),
    1560: field(byLevel(1051,5415121,1074,5533681), 1),
    958: field(byLevel(1063,6314498,1075,6384002), 1),
    1561: field(byLevel(1050,5223601,1075,5348161), 1),
    1562: field(byLevel(1060,5812014,1072,5876852), 1),
  },
  824: {
    583: field(byLevel(975,3969645,1000,4071135), 1),
    1125: field(byLevel(980,4090263,999,4168743), 1),
    574: field(byLevel(976,4307922,988,4360722), 1),
    831: field(byLevel(981,4188041,988,4216438), 1),
  },
  825: {
    643: field(byLevel(1001,4831871,1025,4947672), 1),
    605: field(byLevel(1001,4767253,1024,4877457), 1),
    689: field(byLevel(1000,4970210,1025,5094242), 1),
  },
  826: {
    614: field(byLevel(1027,5200764,1050,5317286), 1),
    652: field(byLevel(1025,4977005,1049,5093069), 1),
    941: field(byLevel(1026,4941819,1048,5047389), 1),
    880: field(byLevel(1025,4873059,1050,4991634), 1),
  },
  828: {
    865: field(byLevel(900,1939603,925,1993459), 1),
    850: field(byLevel(903,1957304,925,2004614), 1),
    598: field(byLevel(903,1966869,925,2015002), 1),
  },
  829: {
    607: field(byLevel(925,2840075,950,2916588), 1),
    825: field(byLevel(926,2420419,950,2483469), 1),
    578: field(byLevel(925,2223734,950,2283593), 1),
  },
  830: {
    1152: field(byLevel(953,3913794,974,3999862), 1),
    573: field(byLevel(954,3837988,975,3922281), 1),
    1091: field(byLevel(965,4049901,971,4075681), 1),
  },
  874: {
    1613: field(byLevel(1100,5651641,1125,5779621), 1),
    1618: field(byLevel(1100,5507101,1125,5632201), 1),
  },
  875: {
    1620: field(byLevel(1128,6245833,1149,6361657), 1),
    1619: field(byLevel(1125,6176401,1148,6302161), 1),
    1621: field(byLevel(1125,6374281,1150,6515521), 1),
  },
  881: {
    1644: field(byLevel(1201,7600563,1250,7910043), 1),
    1645: field(byLevel(1200,7731363,1250,8052963), 1),
    1647: field(byLevel(1200,7260289,1250,7561633), 1),
    1648: field(byLevel(1201,7731751,1249,8040079), 1),
    1658: field(byLevel(1201,7340462,1247,7619762), 1),
  },
  1015: {
    1926: field(byLevel(1150,6128705,1199,6390659), 1),
    1928: field(byLevel(1150,5558080,1198,5788480), 1),
    1929: field(byLevel(1150,5756422,1200,6005272), 1),
    1930: field(byLevel(1154,5574427,1199,5789777), 1),
    1927: field(byLevel(1150,6613810,1199,6895764), 1),
  },
  1016: {
    1932: field(byLevel(1201,6917402,1247,7182002), 1),
    1935: field(byLevel(1229,6492752,1237,6534752), 1),
  },
  1024: {
    1959: field(byLevel(1290,8047780,1296,8085268), 1),
    1957: field(byLevel(1260,6449041,1298,6642809), 1),
    563: field(byLevel(1251,7354957,1291,7589565), 1),
    568: field(byLevel(1251,7450323,1294,7706614), 1),
    1793: field(byLevel(1250,7649860,1298,7943159), 1),
  },
  1007: {
    1883: field(150000000, 5), 1884: field(24000000, 10), 1885: field(40000000, 8),
    1886: field(58800000, 8), 1889: field(byLevel(1252,24902810,1283,25519410)),
    1891: field(byLevel(1260,52176012,1285,53212812)),
  },
  1008: {
    1882: field(byLevel(1307,60202508,1349,62130008)), 1883: field(150000000),
    1884: field(40000000, 5), 1885: field(56000000, 4.5), 1886: field(60000000, 4),
    1888: field(byLevel(1300,51343380,1350,53315460)),
    1889: field(byLevel(1303,38876115,1350,40276815), 5),
    1890: field(byLevel(1310,126625100,1350,130475100)),
    1891: field(byLevel(1300,44856010,1350,46576010), 4),
  },
  1009: {
    1882: field(byLevel(1355,65747758,1398,67825458)),
    1884: field(77600000, 2), 1886: field(116400000, 1),
    1887: field(byLevel(1350,74623850,1397,77222402), 2),
    1888: field(byLevel(1356,91635236,1397,94401692), 1),
    1889: field(byLevel(1353,71044010,1391,73038794)),
    1891: field(byLevel(1350,81973778,1397,84817938)),
  },
  1025: {
    1882: field(byLevel(1401,70877259,1449,73304009), 2),
    1884: field(82400000, 2), 1885: field(90400000, 1.5), 1886: field(128400000, 1),
    1889: field(byLevel(1404,82674138,1450,85380402), 2),
    1891: field(byLevel(1409,102712342,1450,105684502), 1),
    1964: field(byLevel(1405,181550579,1442,186331271), 1),
    1965: field(byLevel(1421,83815287,1447,85348849), 2),
  },
  1026: {
    1882: field(byLevel(1451,64770008,1500,66937508), 2),
    1884: field(86400000, 2), 1885: field(93600000, 1.5), 1886: field(132000000, 1),
    1887: field(byLevel(1455,83190553,1498,85646578), 2),
    1888: field(byLevel(1452,102491892,1494,105454548), 1),
    1960: field(byLevel(1451,78866460,1498,81421200), 2),
    1961: field(byLevel(1451,186683546,1479,190286145)),
    1965: field(byLevel(1453,86872797,1497,89503326), 2),
  },
  1027: {
    1884: field(90400000, 2), 1885: field(97600000, 1.5), 1886: field(135600000, 1),
    1960: field(byLevel(1504,89316265,1549,91988670), 2),
    1965: field(byLevel(1505,90890700,1536,92762700), 2),
  },
  1083: halfDamage(north), 1084: halfDamage(north),
  1085: halfDamage(south), 1086: halfDamage(south),
  1093: halfDamage({...mire, 2131: byLevel(1676,113880290,1725,113890890)}),
  1094: halfDamage({...mire, 2131: byLevel(1676,113880290,1725,113890890)}),
  1095: {
    ...halfDamage({...mire, 2136: byLevel(1726,115593810,1754,115599910)}),
    ...Object.fromEntries([2066,2074,2121,2122,2123,2124].map(id => [id, {hp: mire[id] * 10, damageCutPct: 74}])),
  },
  1096: halfDamage({...mire, 2136: byLevel(1726,115593810,1754,115599910)}),
  1097: halfDamage({2161:120856050, 2163:122582560, 2164:122668880, 2165:122668880, 2166:124434910, 2167:124434910}),
  1098: halfDamage({2161:130524534, 2162:134389700, 2163:132389165, 2164:132482390, 2165:132482390}),
  1099: halfDamage({2166:139367099, 2167:139367099, 2169:140431340, 2170:140131340}),
};

function effectiveCut(profile, fallback) {
  if (profile?.damageCutPct != null) return profile.damageCutPct;
  return profile?.factor == null ? fallback ?? 0 : 100 - profile.factor * 100;
}

export function getMapMonsterModifier(mapId, monsterId) {
  const id = Number(mapId);
  const override = resolveModifier(id);
  if (!override) return IDENTITY_MODIFIER;
  const profile = override.enemies?.[monsterId];
  return {
    ...(override.enemies ? { enemies: override.enemies } : {}),
    hpMul:   override.hpMul   ?? 1.0,
    atkMul:  override.atkMul  ?? 1.0,
    defMul:  override.defMul  ?? 1.0,
    statMul: override.statMul ?? 1.0,
    damageCutPct: effectiveCut(profile, override.damageCutPct),
    resAdd: {
      fire:  override.resAdd?.fire  ?? 0,
      water: override.resAdd?.water ?? 0,
      wind:  override.resAdd?.wind  ?? 0,
      earth: override.resAdd?.earth ?? 0,
      light: override.resAdd?.light ?? 0,
      dark:  override.resAdd?.dark  ?? 0,
    },
    extraNotes: override.extraNotes || '',
  };
}

const monsterResistAdd = {
  "180": [20, 20, 0, 0, 20, 0],
  "232": [15, 5, 10, 10, 5, 15],
  "233": [16, 6, 11, 11, 6, 17],
  "234": [17, 6, 11, 11, 11, 18],
  "235": [18, 8, 12, 12, 12, 19],
  "236": [18, 9, 12, 12, 12, 20],
  "237": [18, 10, 13, 12, 13, 21],
  "238": [18, 11, 13, 13, 13, 21],
  "239": [18, 11, 13, 13, 13, 21],
  "240": [18, 12, 14, 14, 14, 21],
  "241": [17, 14, 15, 15, 15, 20],
  "242": [17, 15, 15, 14, 14, 22],
  "243": [17, 16, 16, 15, 15, 21],
  "244": [17, 17, 16, 16, 16, 22],
  "245": [18, 18, 16, 16, 16, 22],
  "246": [19, 19, 15, 17, 17, 23],
  "247": [19, 19, 16, 17, 17, 23],
  "248": [19, 19, 17, 17, 17, 23],
  "249": [19, 19, 18, 18, 18, 23],
  "250": [19, 19, 19, 19, 19, 24],
  "429": [30, 30, 50, 30, 0, 50],
  "493": [25, 25, 36, 31, -42, 46],
  "494": [11, 36, 42, 32, 0, 80],
  "497": [15, 15, 0, 0, 60, 0],
  "498": [15, 15, 0, 0, 60, 0],
  "516": [0, 30, 0, 0, 0, 0],
  "538": [50, 50, 80, 50, 0, 90],
  "539": [50, 50, 80, 50, 0, 90],
  "693": [11, 36, 42, 32, 0, 80],
  "694": [11, 36, 42, 32, 0, 80],
  "711": [17, 15, 15, 14, 14, 22],
  "712": [17, 15, 15, 14, 14, 22],
  "729": [30, 30, 50, 30, 0, 50],
  "730": [30, 30, 50, 30, 0, 50],
  "746": [30, 30, 50, 30, 0, 50],
  "747": [30, 30, 50, 30, 0, 50],
  "748": [30, 30, 50, 30, 0, 50],
  "ArenaBoss1|000": [40, 40, 30, 40, 40, 40],
  "ArenaBoss3|000": [50, 40, 40, 40, 40, 50],
  "ArenaBoss7|000": [30, 40, 40, 40, 40, 0],
  "Eript_Secretroute|000": [0, 0, 60, 60, 60, 60],
  "gigastemple|000": [50, 50, 50, 50, 50, 50],
  "gigastemple|001": [50, 50, 50, 50, 50, 50],
  "GPB|000": [10, 10, 10, 10, 10, 10],
  "GPB|001": [20, 20, 20, 20, 20, 20],
  "GPB|002": [30, 30, 30, 30, 30, 30],
  "GPB|003": [40, 40, 40, 40, 40, 40],
  "oger_jail|000": [0, 0, 0, 0, 5, 0],
  "Selkepia2|000": [30, 40, 40, 40, 40, 0],
  "spacetime|000": [50, 50, 50, 50, 50, 50],
  "supernatural|000": [50, 50, 50, 50, 50, 50],
  "tantillessB4|000": [50, 70, 50, 50, 50, 50],
  "tantillessB5|000": [70, 70, 90, 90, 90, 90],
  "tantillessB6|000": [70, 70, 60, 60, 60, 60],
  "tantillessB7|000": [60, 60, 40, 40, 40, 40],
  "tantillessB8|000": [50, 50, 50, 50, 50, 50],
  "tantillessB9|000": [40, 40, 40, 40, 40, 40],
  "vampirekingdom|000": [50, 50, 50, 50, 50, 50],
  "vampirekingdom|001": [50, 50, 50, 50, 50, 50],
  "vampirekingdom|002": [20, 90, 40, 40, 30, 40],
  "water_dragon|000": [0, 100, 0, 0, 0, 0],
};

export function applyMapSubInfoToMonster(leveled, subInfo, raw, mapKey) {
  if (!leveled || !raw) return leveled;
  const factor = raw.statusFactor;
  const base = factor === 0 ? raw.intl : raw.wis;
  const down = Number(subInfo?.st_down ?? (mapKey === 'Tomb_of_Klippe|000' ? 30 : 0));
  const level = leveled.lvApplied || 1;
  const scaled = base * (100000 + factor * (level - 1)) * (100 - down);
  const bonus = Math.min(500, Math.floor(scaled / 200000000));
  const add = monsterResistAdd[mapKey];
  const result = { ...leveled };
  for (const [i, attr] of ['fire','water','wind','earth','light','dark'].entries()) {
    result[attr + 'Res'] = raw[attr + 'Res'] + bonus + (add?.[i] ?? 0);
  }
  if (mapKey >= 1119 && mapKey <= 1142) result.resistFloor = 30;
  return result;
}

export function applyMapMonsterModifier(rawMonster, modifier) {
  if (!rawMonster) return null;
  const m = modifier || IDENTITY_MODIFIER;
  const profile = m.enemies?.[rawMonster.id];
  const hp = typeof profile?.hp === 'function'
    ? (Number.isFinite(rawMonster.lvApplied) ? profile.hp(rawMonster.lvApplied) : null)
    : profile?.hp;
  return {
    ...rawMonster,
    defaultHp: hp ?? Math.round(rawMonster.defaultHp * m.hpMul),
    atcMin:    Math.round(rawMonster.atcMin    * m.atkMul),
    atcMax:    Math.round(rawMonster.atcMax    * m.atkMul),
    def:       Math.round(rawMonster.def       * m.defMul),
    str:       Math.round(rawMonster.str * m.statMul),
    agi:       Math.round(rawMonster.agi * m.statMul),
    con:       Math.round(rawMonster.con * m.statMul),
    intl:      Math.round(rawMonster.intl * m.statMul),
    wis:       Math.round(rawMonster.wis * m.statMul),
    chs:       Math.round(rawMonster.chs * m.statMul),
    luc:       Math.round(rawMonster.luc * m.statMul),
    fireRes:   rawMonster.fireRes  + m.resAdd.fire,
    waterRes:  rawMonster.waterRes + m.resAdd.water,
    windRes:   rawMonster.windRes  + m.resAdd.wind,
    earthRes:  rawMonster.earthRes + m.resAdd.earth,
    lightRes:  rawMonster.lightRes + m.resAdd.light,
    darkRes:   rawMonster.darkRes  + m.resAdd.dark,
    damageCutPct: effectiveCut(profile, m.damageCutPct),
  };
}

function resolveModifier(mapId, seen = new Set()) {
  if (!Number.isFinite(mapId) || seen.has(mapId)) return null;
  seen.add(mapId);
  const tableModifier = MAP_MONSTER_MOD_TABLE[mapId];
  const csvModifier = csvModifierTable[mapId];
  const inherited = Number.isFinite(csvModifier?.inheritMapId)
    ? resolveModifier(csvModifier.inheritMapId, seen)
    : null;
  const result = mergeModifier(inherited, mergeModifier(tableModifier, csvModifier));
  const enemies = enemyStats[mapId] ?? inherited?.enemies;
  return result && enemies ? { ...result, enemies } : result;
}

function mergeModifier(base, csv) {
  if (!base) return csv || null;
  if (!csv) return base;
  return {
    hpMul: csv.hpMul ?? base.hpMul,
    atkMul: csv.atkMul ?? base.atkMul,
    defMul: csv.defMul ?? base.defMul,
    statMul: csv.statMul ?? base.statMul,
    damageCutPct: csv.damageCutPct ?? base.damageCutPct,
    inheritMapId: csv.inheritMapId ?? base.inheritMapId,
    resAdd: {
      fire: csv.resAdd?.fire ?? base.resAdd?.fire,
      water: csv.resAdd?.water ?? base.resAdd?.water,
      wind: csv.resAdd?.wind ?? base.resAdd?.wind,
      earth: csv.resAdd?.earth ?? base.resAdd?.earth,
      light: csv.resAdd?.light ?? base.resAdd?.light,
      dark: csv.resAdd?.dark ?? base.resAdd?.dark,
    },
    extraNotes: csv.extraNotes || base.extraNotes || '',
  };
}

function parseModifierCsv(text) {
  const out = {};
  if (text == null) return out;
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length <= 1) return out;
  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const row = {};
    for (let j = 0; j < headers.length; j++) row[headers[j]] = cells[j] != null ? cells[j].trim() : '';
    const mapId = Number(row.mapId);
    if (!Number.isFinite(mapId)) continue;
    out[mapId] = {
      hpMul: readOptionalNumber(row.hpMul),
      atkMul: readOptionalNumber(row.atkMul),
      defMul: readOptionalNumber(row.defMul),
      statMul: readOptionalNumber(row.statMul),
      inheritMapId: readOptionalNumber(row.inheritMapId),
      damageCutPct: readOptionalNumber(row.damageCutPct),
      resAdd: {
        fire: readOptionalNumber(row.fireResAdd),
        water: readOptionalNumber(row.waterResAdd),
        wind: readOptionalNumber(row.windResAdd),
        earth: readOptionalNumber(row.earthResAdd),
        light: readOptionalNumber(row.lightResAdd),
        dark: readOptionalNumber(row.darkResAdd),
      },
      extraNotes: row.extraNotes || '',
    };
  }
  return out;
}

function parseSecretModifierCsv(text) {
  const out = {};
  if (text == null) return out;
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length <= 1) return out;
  const headers = splitCsvLine(lines[0]).map((header) => header.trim());
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const row = {};
    for (let j = 0; j < headers.length; j++) row[headers[j]] = cells[j] != null ? cells[j].trim() : '';
    if (!row.secretKey) continue;
    out[row.secretKey] = rowToModifier(row);
  }
  return out;
}

function rowToModifier(row) {
  return {
    hpMul: readOptionalNumber(row.hpMul),
    atkMul: readOptionalNumber(row.atkMul),
    defMul: readOptionalNumber(row.defMul),
    statMul: readOptionalNumber(row.statMul),
    damageCutPct: readOptionalNumber(row.damageCutPct),
    resAdd: {
      fire: readOptionalNumber(row.fireResAdd),
      water: readOptionalNumber(row.waterResAdd),
      wind: readOptionalNumber(row.windResAdd),
      earth: readOptionalNumber(row.earthResAdd),
      light: readOptionalNumber(row.lightResAdd),
      dark: readOptionalNumber(row.darkResAdd),
    },
    extraNotes: row.extraNotes || '',
  };
}

function mergeWithIdentity(override) {
  if (!override) return IDENTITY_MODIFIER;
  return {
    hpMul: override.hpMul ?? 1.0,
    atkMul: override.atkMul ?? 1.0,
    defMul: override.defMul ?? 1.0,
    statMul: override.statMul ?? 1.0,
    damageCutPct: override.damageCutPct ?? 0,
    resAdd: {
      fire: override.resAdd?.fire ?? 0,
      water: override.resAdd?.water ?? 0,
      wind: override.resAdd?.wind ?? 0,
      earth: override.resAdd?.earth ?? 0,
      light: override.resAdd?.light ?? 0,
      dark: override.resAdd?.dark ?? 0,
    },
    extraNotes: override.extraNotes || '',
  };
}

function readOptionalNumber(v) {
  if (v == null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuote = !inQuote;
      }
    } else if (ch === ',' && !inQuote) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}
