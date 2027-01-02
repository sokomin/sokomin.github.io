import { skillDamageIssue, effectiveSkillAttackCount } from './ui_state_safety.js';
import { magicHitChancePercent, thirstMagicBonusPercent } from './set_op_bonus.js';
import { combineSkills, waterAwakening } from './skill_links.js';
import { renderDamageUnits } from './hunt95.js';

export function splitWeakening(stats, element) {
  const magic = Math.max(0, Math.floor(Number(stats?.attrMagicWeaken) || 0));
  const combined = Math.floor(Number(stats?.['attr' + element + 'Weaken']) || 0);
  const specific = Math.max(0, combined - magic);
  const flag = Math.floor(Number(stats?.guildFlagAttrWeaken) || 0);
  const total = Math.min(120, magic) + Math.min(120, specific) + flag;
  return {magic, specific, flag, total};
}

const displayPhysical = {
  403:[-150,350], 404:[-100,500],
  425:[0,150], 426:[120,200], 427:[0,300], 428:[0,150], 429:[120,200],
  430:[0,0], 431:[20,200], 432:[50,300], 433:[200,350], 434:[110,350],
  436:[-71,310], 437:[-60,400], 438:[-83,330],
  1852:[1000,200], 1853:[1448,310], 1855:[1534,330], 1856:[0,0],
  1858:[1900,400], 1859:[1825,350], 1860:[1520,300],
  150:[0,250], 152:[0,200], 153:[500,250], 154:[0,600], 158:[200,20],
  167:[500,400], 172:[150,200], 173:[350,500], 174:[50,1000],
  1826:[2930,600], 1827:[980,200], 1828:[1725,250], 1833:[2460,400], 1834:[4950,1000],
  175:[0,200], 177:[1000,300], 178:[200,350], 179:[200,200], 180:[30,350],
  182:[0,350], 183:[0,300], 184:[0,300], 185:[200,500], 186:[0,500],
  188:[150,300], 189:[0,0], 193:[0,350], 196:[2000,300], 199:[5000,1000],
  1839:[2015,350], 1840:[1180,200], 1841:[1915,350], 1842:[2250,500],
  1843:[0,300], 1844:[1470,300], 1845:[84000,1000], 1846:[16700,300],
  300:[0,200], 301:[100,300], 302:[0,300], 303:[300,400], 304:[50,1000],
  310:[0,300], 311:[50,400], 312:[-100,400], 313:[300,800], 314:[400,800],
  316:[0,0], 322:[0,0], 323:[0,0], 1205:[0,0], 1197:[2260,400], 1198:[4950,1000],
  325:[0,250], 326:[100,200], 328:[300,400], 329:[500,600],
  1209:[10800,200], 1210:[22600,400], 1211:[32000,600],
  0:[0,200], 1:[0,200], 2:[100,400], 3:[100,300], 4:[0,400], 6:[0,300],
  12:[500,350], 16:[1000,1000], 20:[150,400], 21:[250,300], 22:[330,200],
  23:[-500,600], 24:[1000,1200], 1161:[2110,400], 1162:[2215,350],
  1167:[1960,400], 1168:[2440,600],
  25:[0,250], 26:[5000,100], 28:[0,300], 29:[360,600], 31:[0,230],
  34:[0,250], 40:[0,300], 44:[1100,350],
  56:[0,200], 74:[0,250], 1229:[1225,250],
  75:[0,200], 76:[100,400], 78:[0,400], 79:[0,350], 80:[0,150], 81:[0,150],
  82:[100,200], 83:[150,200], 85:[200,400], 86:[0,200], 88:[500,400], 89:[0,500],
  1233:[17150,350], 1235:[7350,150], 1241:[24600,400],
  101:[50,400], 1245:[2955,600], 1246:[1965,400],
  200:[0,250], 204:[0,300], 205:[0,400], 206:[0,0], 208:[0,250], 210:[0,0], 212:[10,200], 213:[0,800],
  215:[100,200], 216:[0,200], 217:[0,400], 218:[0,300], 220:[0,100],
  1876:[490,100], 1877:[1000,0], 1878:[980,200], 1882:[1960,400], 1883:[1470,300], 1884:[1080,200],
  225:[0,200], 226:[0,0], 227:[50,400], 228:[500,800], 229:[1000,800], 230:[0,400],
  233:[0,400], 236:[0,100], 237:[100,200], 239:[750,200], 240:[75,700], 245:[0,800], 246:[0,1200],
  1888:[2010,400], 1889:[3920,800], 1890:[1225,250], 1894:[4180,700], 1895:[1730,200], 1896:[1960,400],
  250:[0,400], 255:[0,250], 257:[0,500], 1930:[2450,500],
  350:[0,200], 1903:[2750,500], 375:[0,250], 376:[0,100], 378:[0,800],
  379:[0,600], 391:[0,200], 401:[1000,600], 402:[1000,300], 422:[40,200],
  1173:[3300,600], 1175:[14700,300], 1176:[1225,250], 1179:[14700,300], 1180:[18250,350],
  32:[2500,300], 37:[0,180], 38:[2000,300], 42:[0,350], 43:[0,300], 45:[0,200],
  100:[0,200], 102:[150,600], 103:[3000,800], 121:[0,250],
  125:[0,0], 126:[0,250], 127:[100,400], 128:[0,300], 1259:[1470,300], 1260:[1970,400],
  400:[0,300], 406:[20,0], 1178:[14700,300],
  1292:[2020,400], 1293:[2000,400], 1294:[3300,600], 1296:[1960,400],

  1300:[0,250], 1301:[0,200], 1302:[0,200], 1303:[0,150], 1305:[0,50],
  1307:[0,500], 1308:[0,400], 1309:[3600,400], 1310:[100,250], 1311:[0,250],
  1317:[400,400], 1319:[530,700], 887:[1320,300], 889:[1220,300], 893:[2330,700],
  895:[3880,1500],
  460:[0,250], 462:[600,500], 463:[0,300], 464:[0,1000], 465:[600,600],
  1191:[4900,1000], 1192:[2940,600],
  475:[0,200], 476:[0,250], 477:[110,400], 478:[150,400], 479:[0,600],
  485:[80,150], 489:[0,0], 491:[0,200], 492:[0,180], 493:[1000,100], 496:[0,0],
  854:[2940,600], 855:[2150,400], 860:[4900,100], 862:[2070,400],
  1800:[0,200], 1801:[500,600], 1803:[100,400], 1805:[0,200], 1806:[500,800],
  1809:[750,700], 1810:[500,300], 1811:[-200,700], 1812:[50,250], 1814:[0,750],
  780:[3675,750], 781:[4420,800], 782:[1275,250], 783:[3230,700], 784:[980,200],
  785:[3000,1000],
  1353:[0,250], 1354:[130,200], 1355:[33,200], 1356:[360,600], 1357:[0,200],
  1358:[0,400], 1359:[40,400], 1360:[60,400], 1361:[0,200], 1363:[40,300],
  1371:[100,200], 1372:[100,300], 1373:[100,400],
  1864:[23500,500], 1865:[15700,300], 1866:[3940,600], 1869:[17000,350],
  2048:[0,200], 2049:[0,200], 2050:[10,400], 2051:[10,300],
  2053:[0,300], 2076:[1470,300],
  2055:[1000,200], 2056:[1000,400], 2057:[1000,1000], 2063:[0,200],
  2082:[5900,1000], 2083:[1980,200], 2084:[2960,400],
};

const incendiaryPct = level => 1 + 5 * level;
const chainHitPct = 150;
const isVenom = id => id === 430 || id === 1856;
function venomParts(id, level) {
  const awake = id === 1856;
  return {
    percent: (awake ? 187 : 40) + level * 3,
    hits: Math.min(15, Math.floor(((awake ? 99 : 50) + level) / 10)),
    extra: Math.min(100, Math.floor(((awake ? 167 : 20) + level * 3) / 2)),
  };
}


function spell(attr, center, growth, spread = 0) {
  return { attr, pure:true, range:n => {
    const base = 10 * (center + growth*n);
    return [(base-spread)/100, (base+spread)/100];
  }};
}


function maidSpell(center, growth, spread, onHit = false) {
  return { ...spell('fire',center,growth,spread), singlePrecision:true, onHit };
}

function sorceressSpell(center, growth, spread = 0) {
  return { ...spell('dark',center,growth,spread), singlePrecision:true, purification:true };
}


function lightSpell(passive, center, growth, spread = 0, pure = true) {
  return { attr:'light', passive, pure,
    range:n => [(center-spread)/10, (center+spread+2*growth*n)/10] };
}

function knightWind(center, growth, spread, spreadGrowth) {
  return { attr:'wind', pure:true, range:n => {
    const base = 10 * (center + growth*n);
    const delta = spread + spreadGrowth*n;
    return [(base-delta)/100, (base+delta)/100];
  }};
}


const skillFlat = {125:[200,80], 206:[0,40], 210:[0,40], 226:[0,20], 316:[0,100], 322:[0,300], 323:[0,400], 1205:[19600,400]};


const fistAttack = [
  [1,2.5,3], [3,3,3.6], [6,4,4.8], [11,5,6], [16,6,7.2],
  [21,7,8.4], [26,8,9.6], [31,9,10.8], [36,10,12], [41,12,14.4],
  [46,13,15.6], [51,14,16.8], [56,15,18], [61,16,19.2], [66,17,20.4],
  [71,19,22.8], [76,20,24], [81,21,25.2], [86,22,26.4], [91,23,27.6],
  [96,24,28.8], [101,24.5,29.4], [111,25,30], [121,25.5,30.6], [131,26,31.2],
  [141,26.7,32], [151,27,32.4], [161,27.5,33], [171,28,33.6], [181,29,34.8],
  [191,30,36], [201,30.5,36.6], [216,31,37.2], [231,31.5,37.8], [246,32,38.4],
  [261,32.5,39], [276,33,39.6], [291,34,40.8], [306,34.5,41.4], [321,35,42],
  [336,35.5,42.6], [351,36,43.2], [366,36.5,43.8], [381,37,44.4], [396,37.5,45],
  [411,38,45.6], [426,38.5,46.2], [441,39,46.8], [456,39.5,47.4], [471,40,48],
  [486,40.5,48.6], [501,41,49.2], [521,41.3,49.6], [541,41.6,49.9], [561,41.9,50.3],
  [581,42.2,50.6], [601,42.5,51], [621,42.8,51.4], [641,43.1,51.7], [661,43.4,52.1],
  [681,43.7,52.4], [701,44,52.8], [731,44.2,53], [761,44.4,53.3], [791,44.6,53.5],
  [821,44.8,53.8], [851,45,54], [881,45.2,54.2], [911,45.4,54.5], [941,45.6,54.7],
  [971,45.8,55],
];

function pairedSpell(first, second) {
  return { ...first, second:second.attr, secondRange:second.range };
}

const displayMagic = {
  402:{ ...spell('wind',200,25,300), pure:false },
  420:spell('fire',10,50,400), 421:spell('fire',200,60,1000), 424:spell('fire',570,100,1000),
  1870:spell('fire',5570,100,1000), 1871:spell('fire',2410,100,400), 1872:spell('fire',5000,100,5000),
  160:spell('fire',50,30), 162:spell('fire',100,10,500), 163:spell('fire',300,50,1500),
  1829:spell('fire',560,40,500), 1830:spell('fire',3250,50,1500),
  1842:{ ...spell('fire',1800,50,2500), pure:false, singlePrecision:true },
  1843:{ ...spell('fire',3000,40,2000), pure:false, singlePrecision:true },
  302:{ ...spell('fire',300,100,500), pure:false, singlePrecision:true },
  305:{ bottle:true, pure:true, singlePrecision:true, range:n => [2*n,3*n] },
  309:{ ...spell('fire',50,50,200), bottle:true, singlePrecision:true },
  1200:{ bottle:true, pure:true, singlePrecision:true, range:n => [93+7*n,142+8*n] },
  1201:{ ...spell('fire',2500,50,200), bottle:true, singlePrecision:true },
  339:lightSpell(null,10,50), 341:lightSpell(null,10,20),
  345:spell('light',30,30,200), 347:lightSpell(null,150,25), 348:lightSpell(null,450,40),
  1213:spell('light',4700,50,2500), 1216:spell('light',2405,25,2300),
  1217:spell('light',3790,60,6500),
  14:knightWind(400,45,0,50), 19:knightWind(750,70,0,100),
  24:{ attr:'fire', range:n => [5+4*n,35+4*n] },
  1163:knightWind(2305,45,2450,50), 1164:knightWind(2605,45,2450,50),
  1166:knightWind(4180,70,4900,100),
  1802:maidSpell(20,20,100), 1804:maidSpell(150,70,500), 767:maidSpell(3580,70,500),
  1816:maidSpell(310,15,200,true), 769:maidSpell(3400,80,5000,true),
  1701:sorceressSpell(40,10,80), 1702:sorceressSpell(50,13,100),
  1703:sorceressSpell(59,15,120), 1704:sorceressSpell(30,10),
  1705:sorceressSpell(100,40,200), 1706:sorceressSpell(108,27,220),
  1707:sorceressSpell(300,70,400), 1708:sorceressSpell(207,52,410),
  1709:sorceressSpell(226,57,450), 1710:sorceressSpell(250,130,500),
  1714:sorceressSpell(136,34,270), 1715:sorceressSpell(160,50,320),
  1719:sorceressSpell(150,30), 1722:{attr:'dark', granted:true, range:n => [4+2*n, 4+2*n]},
  791:sorceressSpell(2060,40,200), 792:sorceressSpell(520,10),
  793:sorceressSpell(6620,130,500), 794:sorceressSpell(3730,70,400),
  795:sorceressSpell(1600,30), 796:sorceressSpell(2610,50,320), 797:sorceressSpell(1802,34,270),
  450:lightSpell(471,60,10), 451:lightSpell(471,50,22), 452:lightSpell(471,80,75,70),
  453:lightSpell(471,550,45), 454:lightSpell(471,650,65), 456:lightSpell(471,100,25),
  468:lightSpell(471,50,20), 1185:lightSpell(471,1128,22,1078),
  1186:lightSpell(471,3755,75,3745), 1187:lightSpell(471,2755,45,2205),
  480:lightSpell(498,80,10), 481:lightSpell(498,20,18), 482:lightSpell(498,60,20,20),
  483:lightSpell(498,150,30), 484:lightSpell(498,100,50), 486:lightSpell(498,30,23),
  492:lightSpell(498,20,16,0,false), 494:lightSpell(498,80,35),
  857:lightSpell(498,2550,50,2450), 858:lightSpell(498,1620,30,1470), 859:lightSpell(498,1648,32,1568),
  457: { attr:'light', granted:true, range:n => [2+n, 2+n] },
  1188: { attr:'light', granted:true, range:n => [50+2*n, 50+2*n] },
  50:spell('fire',50,10,300), 51:spell('fire',100,10,600),
  53:spell('fire',250,80,1200), 54:spell('fire',750,100,3000),
  65:spell('earth',30,3),
  1221:spell('fire',4170,70,3000), 1222:spell('fire',1150,50,600),
  1223:spell('fire',4170,80,1200), 1227:spell('water',2550,50,250),
  1225:{attr:'water', pure:true, singlePrecision:true, range:n => [344+5.7*n,344+6.3*n]},
  1226:{attr:'water', second:'earth', pure:true, range:n => [186+3*n,284+5*n]},
  1230:{attr:'wind', pure:true, range:n => [59+n,157+3*n]},
  1231:{attr:'wind', pure:true, range:n => [186+3*n,284+5*n]},
  87:spell('fire',300,50,2000), 94:spell('fire',1000,60,3000),
  1237:spell('fire',4060,50,2000), 1239:spell('fire',3940,60,3000),
  201:spell('fire',40,10,200), 202:spell('water',40,10,200),
  203:pairedSpell(spell('fire',30,20,300), spell('water',40,10,100)),
  211:spell('light',0,30), 214:spell('water',50,40,300), 219:spell('fire',65,10,50),
  221:spell('fire',300,50,1000), 222:spell('water',400,50,2000),
  1879:spell('fire',555,10,50),
  1881:pairedSpell(spell('fire',1010,20,300), spell('water',530,10,100)),
  241:{ attr:'earth', pure:true, range:n => [10+1.6*n,10+2.4*n] },
  242:pairedSpell(knightWind(100,50,0,200), lightSpell(null,10,20)),
  243:pairedSpell(spell('fire',360,50,2400), spell('water',80,30,400)),
  244:pairedSpell(knightWind(200,24,0,200), lightSpell(null,10,42)),
  1891:pairedSpell(knightWind(2550,50,9800,200), lightSpell(null,990,20,980)),
  1892:pairedSpell(spell('fire',2810,50,2400), spell('water',1550,30,400)),
  256:spell('wind',25,10,150), 259:spell('wind',110,65,200), 1927:spell('wind',4410,80,900),
  285:spell('water',168,32,700), 289:spell('wind',675,15,4000), 291:spell('earth',530,30,300),
  281:{ ...spell('fire',720,84,2500), summon:'ケルビー', singlePrecision:true },
  1940:{ ...spell('fire',4920,84,2500), summon:'ケルビー', singlePrecision:true },
  1941:{ ...knightWind(3840,55,5000,50), summon:'ウィンディ', singlePrecision:true },
  1942:spell('wind',1410,15,4000),
  1943:{ ...spell('water',4428,81,1000), summon:'スウェルファー', singlePrecision:true },
  1944:spell('water',1736,32,700),
  1945:{ ...spell('earth',4742,88,1500), summon:'ヘッジャー', singlePrecision:true },
  357:spell('dark',65,50,150), 365:spell('dark',25,20,50), 366:spell('dark',125,60,250),
  368:spell('dark',30,20,100), 369:spell('dark',325,70,250),
  1904:spell('dark',1005,20,50), 1905:spell('dark',3065,60,250),
  1906:spell('dark',3755,70,250), 1909:spell('dark',2515,50,150),
  382:spell('dark',100,20), 384:spell('dark',350,30), 385:spell('earth',150,50),
  389:spell('earth',695,70,150), 1919:spell('earth',4125,70,150),
  1920:spell('earth',2600,50),
  1914:{attr:'fire', pure:true, range:n => [49+n,49+2*n]},
  1916:spell('dark',4420,80),
  102:  { attr:'light', range:n => [18+4*n, 20+4*n] },
  1245: { attr:'light', range:n => [214+4*n, 216+4*n] },
  105:lightSpell(null,10,30),
  120:spell('light',700,100,3000), 1249:spell('light',1950,50,10000),
  103:  { attr:'light', range:n => [13+6*n, 37+6*n] },
  121:  { attr:'light', range:n => [2*n, 2*n+2] },
  1254: { attr:'light', range:n => [292+8*n, 352+8*n], pure:true },
  128:  { attr:'light', range:n => [1+0.3*n, 3+0.3*n] },
  1259: { attr:'light', range:n => [15.7+0.3*n, 17.7+0.3*n] },
  129:  { attr:'light', pure:true, range:n => [20+2*n, 20+5*n] },
  130:lightSpell(null,130,17), 141:lightSpell(null,10,7),
  144:lightSpell(null,10,60), 145:lightSpell(null,10,70),
  1262: { attr:'light', pure:true, range:n => [n, 240+5*n] },
  1864: { attr:'wind', range:n => [180+3*n, 220+3*n] },
  1865: { attr:'wind', range:n => [139.5+2.5*n, 145.5+2.5*n] },
  28:   { attr:'wind', permille:n => 800+2*n },
  32:   { attr:'wind', permille:n => 500+2*n },
  34:   { attr:'dark', permille:n => 500+2*n },
  35:   { attr:'water', permille:n => 1400+4*n },
  36:   { attr:'water', permille:n => 300+10*n },
  43:   { attr:'wind', permille:n => 399+n },
  1175: { attr:'wind', permille:n => 598+2*n },
  1176: { attr:'dark', permille:n => 598+2*n },
  1179: { attr:'wind', permille:n => 449+n },
  1177: { attr:'water', permille:n => 790+10*n },
  1306: { attr:'fire', permille:n => 900+2*n },
  1318: { attr:'fire', permille:n => 547+3*n },
  890:  { attr:'fire', permille:n => 997+3*n },
  892:  { attr:'fire', permille:n => 1197+3*n },
  1325:spell('fire',40,10,80), 1328:spell('fire',270,80,1000),
  1327:{...spell('fire',11,2), ember:true}, 878:{...spell('fire',110,8), ember:true},
  1326:{...spell('fire',40,18,100), explosions:() => 2},
  1329:{...spell('fire',108,27,220), explosions:n => Math.min(10, Math.round((21+n)/10))},
  879:{...spell('fire',1700,60,200), explosions:n => Math.min(10, Math.round((70+n)/10))},
  880:spell('fire',4270,80,1000), 884:spell('water',2100,60,1000),
  885:spell('water',1750,15,1000), 886:spell('water',2500,30,2000),
  1297:spell('water',1830,50,300), 1298:spell('water',1550,30,500),
  1299:spell('water',3950,80,500),
  2079:pairedSpell({attr:'fire', pure:true, range:n => [54+n,103+2*n]}, lightSpell(null,790,15,780)),
  2080:pairedSpell({attr:'fire', pure:true, range:n => [113+2*n,162+3*n]}, lightSpell(null,1330,25,1320)),
};

export function skillDisplayDamage(id, { level, min, max, strength, physical, knowledge, enhance, secondEnhance, weaponBonus = 0, meleeMin = 0, meleeMax = 0, characterLevel, lightPassiveLevel = 0, purificationLevel = 0 }, intBonus) {
  const coeff = displayPhysical[id];
  const magic = displayMagic[id];
  if ((!coeff && !magic) || !Number.isInteger(level) || level < 1) return null;
  const result = {};
  const weapon = min >= 0 && max >= min && max > 0 && Number.isFinite(physical)
    ? [min+1, max+1] : null;
  if (coeff) {
    result.percent = Math.floor((10*coeff[0] + level*coeff[1])/100);
    if (weapon && strength >= 0 && (![21,1309].includes(id) || characterLevel >= 1)) {
      const basePercent = ({183:50, 186:80, 226:50, 1843:197})[id] ?? 100;
      const physicalRange = percent => weapon.map((w,index) => {
        const minBonus = id === 1826 && index === 0 ? 30 : 0;
        const melee = index === 0 ? meleeMin : meleeMax;
        const additive = skillFlat[id];
        const flat = additive ? additive[0] + additive[1]*level :
          id === 21 ? characterLevel * 200 :
          id === 1309 ? characterLevel * 150 :
          id === 489 ? 1500 + (index === 0 ? 140 : 340)*level : 0;
        return Math.floor(((w+weaponBonus) * (basePercent+physical+percent+minBonus) + flat + 100*melee) * (200+strength) / 200) / 100;
      });
      result.physical = physicalRange(result.percent);
      if (id === 2050) result.incendiary = physicalRange(incendiaryPct(level));
    }
  }
  if (magic?.granted) enhance = 0;
  if (magic && knowledge >= 0 && Number.isFinite(enhance) && (!magic.permille || weapon)) {

    const base = magic.permille
      ? weapon.map(w => Math.floor(w * (100+physical) * magic.permille(level) / 1000))
      : magic.range(level).map(value => Math.round(value * 100));

    const wizard = (id >= 50 && id <= 74) || (id >= 1221 && id <= 1231);
    const alchemist = (id >= 1325 && id <= 1349) || (id >= 878 && id <= 886);
    const musket = (id >= 1300 && id <= 1324) || (id >= 887 && id <= 895);
    const witch = (id >= 325 && id <= 349) || (id >= 1209 && id <= 1217);
    const bowOrSpear = (id >= 200 && id <= 249) || (id >= 1876 && id <= 1896);
    const divine = (id >= 100 && id <= 149) || (id >= 1245 && id <= 1268);
    const tooltipBonus = (bowOrSpear || wizard || alchemist || witch || magic.bottle) && knowledge > 7126
      ? Math.min(160, 150 + 2*Math.ceil((knowledge-7126)/400))
      : Math.round(intBonus * 100);
    const bonus = magic.pure ? tooltipBonus : 100;
    if (magic.ember) {
      result.perSecond = Math.floor(base[0] * (20000+knowledge*bonus) * (100+enhance) / 200000000);
      return result;
    }
    if (magic.explosions) {
      result.explosion = base.map(value => {
        const cents = Math.floor(value * (20000+knowledge*bonus) / 20000);
        return (cents + Math.floor(Math.floor(cents/100) * enhance)) / 100;
      });
      result.hits = magic.explosions(level);
      return result;
    }
    if (id === 1916) {
      result.magic = base.map(value => Math.floor(value * (20000+knowledge*bonus) * (100+enhance) / 2000000) * 5 / 100);
      return result;
    }
    if (id === 424) result.burnPerSecond = Math.floor((52+5*level) * (20000+knowledge*bonus) / 20000);
    const scale = value => {
      if (divine || bowOrSpear || witch || magic.permille || musket || alchemist || magic.passive || magic.singlePrecision) {
        const gain = Math.fround(Math.fround(value * knowledge) * Math.fround(bonus / 20000));
        return Math.floor(Math.fround(value + gain));
      }
      return Math.floor(value * (20000+knowledge*bonus) / 20000);
    };
    const scaled = base.map(scale);
    if (divine || witch || magic.passive) {
      
      if (magic.passive && lightPassiveLevel > 0) {
        const perMille = magic.passive === 471 ? 200 + 4*lightPassiveLevel : 150 + 5*lightPassiveLevel;
        scaled[0] = Math.max(scaled[0], Math.floor(scaled[1] * Math.min(800, perMille) / 1000));
      }
      result.magic = applyLight(scaled, enhance);
      return result;
    }
    function applyLight(values, pct) {
      return values.map(value => (value + Math.floor(Math.fround(Math.fround(value * pct) / 100))) / 100);
    }
    const apply = (pct, values = scaled) => values.map(value => Math.floor(value * (100+pct) / 100) / 100);
    if (magic.purification && purificationLevel > 0) {
      const bonusTenths = Math.min(500, 100 + 8*purificationLevel);
      result.magic = scaled.map(value => Math.floor(value * (1000 + 10*enhance + bonusTenths) / 1000) / 100);
    } else result.magic = apply(enhance);
    if (magic.second && Number.isFinite(secondEnhance)) {
      const second = magic.secondRange
        ? magic.secondRange(level).map(value => scale(Math.round(value * 100))) : scaled;
      result.secondMagic = magic.second === 'light' ? applyLight(second, secondEnhance) : apply(secondEnhance, second);
    }
  }
  return result;
}

export function createDamageCalculator({
  getPurificationLevel,
  getLightPassiveLevel,
  $, document, fetch, esc, Titles, TransSkill, IncomingDamageCalc,
  getCurrentMapDamageCutPct, getCurrentMapSubInfo, getHuntEnemy, clearHuntEnemy,
  queueHuntReview, refreshDuel, updatePvpCalculator, scheduleAutosave, recalcAll, showCorrection,
}) {
  let supplies, support;

  const JOB_SKILL_DB = {
    0:  'knight',         1:  'warrior',
    2:  'archer',         3:  'lancer',
    4:  'wizard',         5:  'wolf',
    6:  'bishop',         7:  'angel',
    8:  'beasttamer',     9:  'summoner',
    10: 'thief',          11: 'budou',
    12: 'princess',       13: 'witch',
    14: 'necro',          15: 'devil',
    16: 'soulbringer',    17: 'champion',
    18: 'opticalist',     19: 'maid',
    20: 'demonsorceress', 21: 'musket',
    22: 'alchemist',      23: 'captain',
    24: 'beastman',       25: 'canonner',
  };
  const SKILL_DATA_BASE = './data/skills/';
  const MUSKET_WEAPON_MAGIC_SPECS = {
    'n_1306': {
      attr: 'fire', baseRate: 90, ratePerLv: 0.2,
      mainHits: 1, extraHits: 0, extraScalePct: 100, bulletCount: 1, dpsMode: 'action'
    },
    'n_1318': {
      attr: 'fire',
      baseRate: 54.7,
      ratePerLv: 0.3,
      mainHits: 1,
      extraHits: 50,
      extraScalePct: 100,
      bulletCount: 3,
      dpsMode: 'reload'
    },
    'a_890': {
      attr: 'fire',
      baseRate: 99.7,
      ratePerLv: 0.3,
      mainHits: 1,
      extraHits: 10,
      extraScalePct: 66.7,
      bulletCount: 1,
      dpsMode: 'action'
    },
    'a_892': {
      attr: 'fire',
      baseRate: 119.7,
      ratePerLv: 0.3,
      mainHits: 4,
      extraHits: 8,
      extraScalePct: 66.7,
      bulletCount: 1,
      dpsMode: 'action'
    }
  };

  function musketSpecForKey(key) {
    return MUSKET_WEAPON_MAGIC_SPECS[key] || null;
  }

  function musketSpecForSkill(skill) {
    return skill ? musketSpecForKey(skill.__damageSelectKey || '') : null;
  }

  function calcIntBonus(intParam) {
    if (!intParam || intParam <= 99) return 1.00;
    if (intParam <= 131)  return 1.02;
    if (intParam <= 173)  return 1.04;
    if (intParam <= 229)  return 1.06;
    if (intParam <= 303)  return 1.08;
    if (intParam <= 401)  return 1.10;
    if (intParam <= 530)  return 1.12;
    if (intParam <= 701)  return 1.14;
    if (intParam <= 927)  return 1.16;
    if (intParam <= 1226) return 1.18;
    if (intParam <= 1576) return 1.20;
    if (intParam <= 1926) return 1.22;
    if (intParam <= 2276) return 1.24;
    if (intParam <= 2676) return 1.26;
    if (intParam <= 2976) return 1.28;
    if (intParam <= 3326) return 1.30;
    if (intParam <= 3676) return 1.32;
    if (intParam <= 4026) return 1.34;
    if (intParam <= 4376) return 1.36;
    if (intParam <= 4726) return 1.38;
    if (intParam <= 5126) return 1.40;
    if (intParam <= 5526) return 1.42;
    if (intParam <= 5926) return 1.44;
    if (intParam <= 6326) return 1.46;
    if (intParam <= 6726) return 1.48;
    if (intParam <= 7126) return 1.50;
    return 1.50 + 0.02 * Math.floor((intParam - 7126) / 400);
  }

  const debuffSkills = [
    [339,'リトルウィッチ','ウルトラノヴァ',339,1,50,l=>({def:Math.min(20,10+l),all:l,chance:25+l*.5})],
    [1213,'リトルウィッチ','ウルトラスーパーノヴァ',339,0,50,l=>({def:25,all:Math.min(90,50+l),chance:50+l*.5})],
    [1211,'リトルウィッチ','ギャラクシーシャワー',329,0,50,l=>({def:Math.min(50,30+l*.5)})],
    [308,'プリンセス','特薬処方（ボトル）',790,1,191,l=>({all:(9+l)/10})],
    [361,'ネクロマンサー','悪口',361,1,50,l=>({all:5+l*.5})],
    [362,'ネクロマンサー','悪態',362,1,100,l=>({def:10+l*.2})],
    [164,'シーフ','有毒ガス',164,1,50,l=>({all:5+l*.2})],
    [1831,'シーフ','ポイズンミスト',164,0,50,l=>({all:15+l*.2})],
    [431,'闘士','鷹の目拳',431,1,50,l=>({def:10+l*.1,all:10+l*.1})],
    [1852,'闘士','覇鷹拳',431,0,50,l=>({def:15+l*.1,all:15+l*.1})],
    [1308,'マスケッティア','ヘフティ・オプレス',631,1,50,l=>({def:10+l*.2})],
    [1318,'マスケッティア','インセンディアリーシェル',616,1,125,l=>({fire:10+l*.2})],
    [1327,'アルケミスト','フライングエンバー',683,1,50,l=>({fire:5+l*.3})],
    [2080,'キャノニア','ダスクネパーム',917,1,7,()=>({fire:50,light:50})],
    [1362,'キャプテン','レインフォッグ',829,1,90,l=>({water:5+l*.5})],
    [1298,'キャプテン','スチームフォッグ',829,0,40,l=>({water:30+l*.5})],
    [386,'悪魔','ポイズンガス',386,1,150,l=>({earth:10+l*.2})],
    [399,'悪魔','裏切りの契約（契約中・PvE）',399,1,110,l=>({def:5+l*.5,dark:5+l*.5})],
    [1914,'悪魔','ダイナマイトボディ',376,0,50,()=>({fire:40})],
    [1711,'黒魔術師','魔力フィールド：疫病',592,1,90,l=>({dark:5+l*.5})],
    [1185,'光奏師','バウンドライト',451,0,50,()=>({light:30})],
    [1870,'霊術師','ソウルバーン',424,0,50,()=>({fire:20})],
    [494,'獣人','ユニコーンズロア',576,1,50,l=>({light:10+l*.6})],
    [859,'獣人','ユニコーンズクライング',576,0,25,l=>({light:40+l*.6})],
    [126,'追放天使','ブレスドハンマー',126,1,50,l=>({light:5+l*.2})],
    [142,'追放天使','デストロイングアンホーリー（不死・悪魔）',142,1,50,l=>({light:5+l*.5})],
    [1263,'追放天使','サブミッションアンホーリー（不死・悪魔）',142,0,50,l=>({light:30+l*.5})],
    [46,'戦士','アーマークラッシャー（被弾時）',46,1,50,l=>({def:10+l*.1})],
    [1165,'剣士','メトルデュエリング',17,0,50,()=>({def:30})],
  ].map(([id,job,name,icon,min,max,effect])=>({id,job,name,icon,min,max,effect}));
  const debuffById = new Map(debuffSkills.map(s=>[s.id,s]));
  const debuffLevel = (s,lv) => Math.min(s.max,Math.max(s.min,Math.trunc(Number(lv) || 0)));
  const debuffText = effects => Object.entries(effects).map(([k,v]) =>
    ({def:'防御',all:'全属性抵抗',fire:'火抵抗',water:'水抵抗',earth:'大地抵抗',light:'光抵抗',dark:'闇抵抗',chance:'発動率'}[k])
    + (k==='chance'?' ':' −') + Number(v.toFixed(2)) + '%').join(' ／ ');

  return createEngine(id => $(id), document);

  function createEngine($, document, seed) {
  let target = null;
  let applyingTarget = false;
  let manualDef = false;
  let manualResist = false;
  let skillDb = seed?.skillDb ?? null;
  let debuffs = seed?.debuffs ?? {auto:false, rate:100, levels:{}};
  let currentJobId = seed?.currentJobId ?? null;
  let lastResult = null;
  let initialized = false;
  let isSyncing = false;  
  let currentMode = 'phys'; 
  
  let scrollSelfMaxHp = null;
  let lastSkillBonus = 0;        
  let lastEquipped = null;       
  let activeScrollEffects = new Map();
  const scrollInputRows = {
    'dmg-in-scrollHpPct': 'damage-scroll-hp-ratio',
    'dmg-in-scrollEnemyHp': 'damage-scroll-enemy-hp',
    'dmg-in-scrollAttack': 'damage-scroll-attack',
    'dmg-in-scrollAngerPct': 'damage-scroll-anger-rate',
  };
  const supportedScrollEffects = new Set(['yuumou', 'sen', 'ikari', 'junsui', 'rei', 'yuuki', 'junkan',
    'oga_no_soudou','ikkakujuu_no_shippo','honnou','yokubou','familia_no_houon','hanten','sora',
    'sorcerer_no_higi','college_yuuga','college_mouretsu']);

  function equipmentSkillBonus(skill) {
    if (manualIce(skill) && $('dmg-in-mIceSkill')?.value) return Number($('dmg-in-mIceSkill').value);
    const difficulty = Number(skill?.difficulty);
    let bonus = Number(lastSkillBonus) || 0;
    if (difficulty >= 1 && difficulty <= 5) {
      for (let limit = Math.ceil(difficulty); limit <= 5; limit++) {
        bonus += Number(lastEquipped?.['skillLvDifficulty'+limit]) || 0;
      }
    }
    return bonus;
  }

  function skillCpCost(cp) {
    if (!(cp > 0) || !$('damage-auto-sync')?.checked) return cp;
    const reduction = Number(lastEquipped?.skillCpReduction) || 0;
    return reduction ? cp * Math.max(0,100-reduction) / 100 : cp;
  }


  async function fetchSkillDb(jobId) {
    const prefix = JOB_SKILL_DB[Number(jobId)];
    if (!prefix) return null;
    const fetchJson = async (key) => {
      try {
        const res = await fetch(SKILL_DATA_BASE + key + '.json', { cache: 'no-cache' });
        if (!res.ok) return null;
        return await res.json();
      } catch (e) { return null; }
    };
    const [normal, awake] = await Promise.all([
      fetchJson(prefix),
      fetchJson(prefix + '_awake'),
    ]);
    if (!normal && !awake) return null;

    if (prefix === 'musket' && normal?.skills && !normal.skills.some(s => s.id === 1319)) {
      const next = normal.skills.findIndex(s => s.id > 1319);
      normal.skills.splice(next < 0 ? normal.skills.length : next, 0, {
        id:1319, name:'パーティータイム', difficulty:5, powerup:'威力',
        icon:'https://sokomin.github.io/skill/design/image/skill/iconSkill_0618.png',
        prerequisites:'ソーサラーズリロード[24] エンジュアー[18] ホロウポイント[12] インセンディオリーシェル[6]',
      });
    }
    if (normal?.skills) for (const skill of normal.skills) skill.isAwake = false;
    if (awake?.skills) for (const skill of awake.skills) skill.isAwake = true;
    return { jobId: Number(jobId), prefix, normal, awake };
  }

  function installSkillDb(jobId, db) {
    currentJobId = Number(jobId);
    skillDb = db;
    if (!db) {
      populateSkillSelectEmpty(JOB_SKILL_DB[currentJobId] ? 'スキルDBの読込に失敗しました。' : '—');
      renderSpecial(null);
      renderSkillInfo(null, null);
      applyModeUI('phys');
      renderResults(null);
      return;
    }
    
    populateSkillSelect();
    onSkillChange();
  }

  async function loadForJob(jobId) {
    const revision = ++sokominSkillLoadRevision;
    currentJobId = Number(jobId);
    skillDb = null;
    renderSpecial(null);
    const db = await fetchSkillDb(jobId);
    if (revision === sokominSkillLoadRevision) installSkillDb(jobId, db);
  }

  const specialFields = {
    34: ['直前のダメージに対する闇属性分', '直前のダメージ'],
    209: ['追撃の発動と矢数', '補正後の矢1本のダメージ'],
    490: ['移動距離の判定', '移動したい距離（m）'],
    895: ['発射時の弾数とCP', '発射前の装填数'],
    84: ['体力比例（推定）と回復', '自分の最大HP', '回復対象のダメージ'],
    105: ['シールドフラッシュの感電', '感電中の対象ダメージ'],
    1328: ['スパートフレアの段階補正', '比較用の炎ダメージ（補正前）'],
    880: ['インフロードフレアーの段階補正', '比較用の炎ダメージ（補正前）'],
    281: ['インシナレイトの継続ダメージ'],
    1940: ['エクスペンションインシナレイトの継続ダメージ'],
    798: ['永劫の苦痛の残り火'],
    1845: ['烈風激波の感電', '直撃の物理（1段）', '付加魔法（1段）'],
    1846: ['無双拳の感電', '直撃の物理（1段）', '付加魔法（1段）'],
    430: ['バイパーハルシネーションの分身', '現在の攻撃力'],
    1856: ['テュポンスヴェノムの分身', '現在の攻撃力'],
    1858: ['ラストダンスの追加ダメージ'],
    886: ['クリーピートリートメントの爆発'],
    884: ['水属性疾病ダメージ', '付与後の段階（0～10）', '最終付与からの秒数'],
    885: ['水属性疾病ダメージ（単体）', '使用直前の段階（0～10）'],
    130: ['初撃による反動', '初撃の光実ダメ（1打分）', '自分の最大HP'],
    321: ['武器変身中の属性攻撃力（PvE）'],
    496: ['スパイラルホーン発動時（推定）', '敵の最大HP'],
    856: ['ヘリカルホーン発動時（推定）', '敵の最大HP'],
    893: ['同じ敵に当たった弾の合計', '1弾のダメージ', '命中弾数（0～6）'],
    1176: ['闇ダメージと出血', '直前のダメージ', '出血の基準攻撃力'],
    1204: ['特殊武器変身中の属性攻撃力（PvE）'],
    1205: ['体力比例ダメージ（推定）', '自分の最大HP'],
    1916: ['契約中の倍率比較', '倍率を掛ける前の闇ダメージ'],
  };
  const usesDistanceStage = id => id === 1328 || id === 880;
  const specialOnly = id => [209, 321, 490, 496, 856].includes(id);
  const resistanceLabels = ['火', '水', '風', '大地', '光', '闇'];
  const grindingPierce = lv => Math.min(60, 10 + lv * 5);
  const usesEnemyHp = id => id === 496 || id === 856;
  const usesMaxHp = id => id === 84 || id === 1205 || usesEnemyHp(id);
  const kelbyFire = id => id === 281 || id === 1940;
  const emberBase = level => (756 + 35 * level) / 10;
  const usesDisease = id => id === 884 || id === 885;
  const diseaseRate = bonus => 205 + 5 * bonus;

  function diseaseFactor(raw) {
    const intel = Number(raw);
    if (raw.trim() && Number.isFinite(intel) && intel >= 0) return 1 + calcIntBonus(intel) * (intel / 200);
  }

  function diseaseBaseFromStage() {
    const raw = ['int', 'bonus', 'low', 'high'].map(key => $('disease-ref-' + key).value.trim());
    const [intel, bonus, low, high] = raw.map(Number);
    if (raw.includes('') || !Number.isSafeInteger(intel) || intel < 0 ||
        !Number.isSafeInteger(bonus) || bonus < 0 || !Number.isFinite(low) ||
        !Number.isFinite(high) || low < 0 || low > high || high > Number.MAX_SAFE_INTEGER) return ['', ''];
    const factor = diseaseFactor(raw[0]) * diseaseRate(bonus) / 100;
    return [low / factor, high / factor];
  }

  function specialValues(id, lv, inputs, boss, origin, knowledgeFactor) {
    const value = i => {
      const raw = String(inputs[i] ?? '').trim();
      const n = Number(raw);
      if (i === 0 && usesMaxHp(id) && (!Number.isSafeInteger(n) || n < 1)) return null;
      return raw && Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER ? n : null;
    };
    const scale = (i, factor) => value(i) == null ? null : value(i) * factor;
    const pct = (i, rate) => value(i) == null ? null : value(i) * rate / 100;
    switch (id) {
      case 34: {
        const rate = Math.min(100, (250 + lv) / 5);
        return [['闇比例率', rate + '%'], ['闇の基礎値', pct(0, rate)]];
      }
      case 209: {
        const eligible = origin === 'hit';
        const arrows = eligible ? Math.min(5, Math.ceil(lv / 10)) : 0;
        const chance = eligible ? Math.min(100, 50 + lv) : 0;
        const total = eligible ? scale(0, arrows) : 0;
        return [['攻撃力補正', (300 + lv) / 10 + '%'], ['発動確率', chance + '%'],
          ['発動時の矢数', arrows + '本'], ['全矢命中時', total],
          ['起点1回の期待値（全矢命中）', total == null ? null : total * chance / 100]];
      }
      case 490: {
        const pvp = origin === 'pvp';
        const max = pvp ? 6 : 15;
        const distance = value(0);
        const rows = [['移動範囲', '1～' + max + 'm'],
          ['距離判定', distance == null ? null : distance >= 1 && distance <= max ? '範囲内' : '範囲外'],
          ['消費CP', (150 + 8 * lv) / 10], ['獲得CP', 11 * lv / 10]];
        if (pvp) rows.push(['クールタイム', '5秒']);
        return rows;
      }
      case 895: {
        const peace = origin === 'peace';
        const max = peace ? 5 : 3;
        const ammo = value(0);
        const valid = Number.isInteger(ammo) && ammo <= max;
        return [['最大装填数', max + '発'], ['全弾消費数', valid ? ammo + '発' : null],
          ['満充填まで', valid ? max - ammo + '発' : null],
          ['物理表記（弾補正前）', (388 + 15 * lv) + '%'],
          ['消費CP', 200 + 3 * lv], ['獲得CP', 53 + lv]];
      }
      case 105:
        return [['感電時間', origin === 'block' ? '10秒' : '発動なし'], ['追加分（10%）', origin === 'block' ? pct(0, 10) : 0]];
      case 1328:
      case 880:
        return [['下限（85%）', pct(0, 85)], ['上限（125%）', pct(0, 125)]];
      case 884:
      case 885: {
        const stacks = value(0);
        const valid = Number.isInteger(stacks) && stacks <= 10;
        const doubled = id === 885;
        const seconds = doubled ? 0 : value(1);
        const count = !valid || seconds == null ? null : doubled
          ? Math.min(10, Math.max(1, stacks * 2)) : Math.max(0, stacks - Math.floor(seconds / 5));
        const rate = diseaseRate(lv);
        const total = count == null ? null : count * rate;
        const low = value(doubled ? 1 : 2);
        const high = value(doubled ? 2 : 3);
        const ready = total != null && low != null && high != null && low <= high && Number.isFinite(knowledgeFactor);
        return [[doubled ? '倍化後（上限10）' : '残り段階', count],
          ['1段階の倍率', rate + '%'], ['合計倍率', total == null ? null : total + '%'],
          ['疾病ダメージ最小', ready ? low * knowledgeFactor * total / 100 : null],
          ['疾病ダメージ最大', ready ? high * knowledgeFactor * total / 100 : null]];
      }
      case 496:
      case 856: {
        const rate = boss ? 5 : id === 856 ? 10 : Math.min(10, (50 + lv) / 10);
        const chance = id === 856 && ['854', '855'].includes(origin) ? 6 : 3;
        return [['発動確率', chance + '%'], ['体力比例率', rate + '%'], ['発動時の基礎値', pct(0, rate)]];
      }
      case 84: {
        const rate = Math.min(500, 130 + 4 * lv);
        return [['体力比例率', rate + '%'], ['比例分（1回）', pct(0, rate)], ['回復量（上限適用前）', pct(1, 10 + lv / 2)]];
      }
      case 1205: {
        const rate = Math.min(850, 400 + 3 * lv);
        return [['体力比例率', rate + '%'], ['比例分（1回）', pct(0, rate)], ['同じHPで3回分', pct(0, rate * 3)]];
      }
      case 130: {
        const first = value(0);
        const cost = first == null ? null : first / 500;
        const recoil = first == null ? null : Math.floor(first / 5) / 100;
        const cap = value(1) >= 1 ? pct(1, 2) : null;
        return [['初撃の0.2%（端数処理前）', cost], ['最大HPの2%', cap],
          ['反動の被ダメ（目安）', recoil == null || cap == null ? null : Math.min(recoil, cap)]];
      }
      case 1176: {
        const rate = Math.min(100, (300 + lv) / 5);
        return [['闇比例率', rate + '%'], ['闇の基礎値', pct(0, rate)], ['出血（1秒分）', pct(1, 50)], ['出血（3秒分）', pct(1, 150)]];
      }
      case 321:
      case 1204: {
        const rows = resistanceLabels.map((label, i) => [label + '属性攻撃力', scale(i, 5)]);
        if (id === 321) rows.unshift(['物理ダメ増加', Math.min(250, 20 + lv * 4) + '%'], ['魔法ダメ増加', Math.min(100, 10 + lv) + '%']);
        return rows;
      }
      case 893: {
        const hits = value(1);
        return [['貫通確率（最大1回）', Number.isInteger(lv) && lv >= 1 ? grindingPierce(lv) + '%' : null],
          ['命中分の合計', Number.isInteger(hits) && hits <= 6 ? scale(0, hits) : null]];
      }
      case 1916:
        return [['基本（5倍）', scale(0, 5)], ['上限（20倍）', scale(0, 20)]];
      default: return [];
    }
  }

  const specialNumber = new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 6 });
  function renderFlareComparison(result) {
    const box = $('flare-comparison');
    if (!box) return;
    if (!usesDistanceStage(result?.skillId) || result.inputs.flareRate == null) {
      box.innerHTML = '';
      return;
    }
    const selected = result.inputs.flareRate;
    const rates = [...new Set([85, 100, 125, selected])].sort((a, b) => a - b);
    const skills = [skillDb.normal?.skills?.find(s => s.id === 1328), skillDb.awake?.skills?.find(s => s.id === 880)];
    const columns = skills.map(skill => {
      if (!skill) return null;
      const level = result.baseLv + equipmentSkillBonus(skill);
      const row = interpolateAtLv(skill, level);
      if (!Number.isFinite(row?.magicDmgMin) || !Number.isFinite(row?.magicDmgMax)) return null;
      return { level, row };
    });
    const heading = columns.map((column, i) =>
      `<th scope="col">${i ? 'インフロード<wbr>フレアー' : 'スパートフレア'}<br>SLv${column?.level ?? '—'}</th>`).join('');
    const rows = rates.map(rate => {
      const inputs = { ...result.inputs, flareRate: rate };
      const predict = base => specialNumber.format(magicDamageFor('normal', inputs, base, 1));
      const cells = columns.map(column => column
        ? `<td>${predict(column.row.magicDmgMin)}～<br>${predict(column.row.magicDmgMax)}</td>`
        : '<td>—</td>').join('');
      return `<tr${rate === selected ? ' aria-current="true"' : ''}><th scope="row">${rate}%</th>${cells}</tr>`;
    }).join('');
    box.innerHTML = `<table><caption>通常ヒットの予測ダメージ（1発）</caption><thead><tr><th scope="col">倍率</th>${heading}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  function complicationPct() {
    const value = Number($('disease-weaken')?.value);
    return Number.isInteger(value) && value >= 0 && value <= 50 ? value : 0;
  }

  function danceBonus() {
    const id = Number($('dance-venom')?.value);
    const level = Number($('dance-venom-lv')?.value);
    if (!isVenom(id)) return 0;
    return Number.isSafeInteger(level) && level >= 1 && level <= 999 ? venomParts(id, level).extra : null;
  }

  function combatRows(id, lv, result, values, rows) {
    if (id === 798) {
      const tick = result ? Math.floor(result.normal) : null;
      return [['基礎ダメージ（1秒）', emberBase(lv)], ['毎秒の与ダメ（通常）', tick],
        ['5秒の合計（通常）', tick == null ? null : tick * 5]];
    }
    if (kelbyFire(id)) {
      if (!result) return [['通常命中（1回）', null]];
      const input = result.inputs;
      const rate = 1 / result.interval;
      const tick = Math.floor(result.normal);
      const totals = [['打撃周期', result.interval + '秒'], ['通常命中（1回）', tick],
        [id === 1940 ? '覚醒DPS（通常命中）' : '通常版DPS（通常命中）', tick * rate]];
      if (input.normalLevel) {
        const range = displayMagic[281].range(input.normalLevel);
        const value = input.dmgMode === 'min' ? range[0] : input.dmgMode === 'avg' ? (range[0]+range[1])/2 : range[1];
        const normal = Math.floor(magicDamageFor('normal', input, value, 1));
        totals.push(['通常版DPS（通常命中）', normal], ['合計DPS（通常命中）', normal + tick * rate]);
      }
      return totals;
    }
    const physical = result?.physical || result;
    const perHit = physical?.normal / (physical?.attackCount || 1);
    const manual = (i, fallback) => {
      const field = $('special-value-' + i);
      field.placeholder = Number.isFinite(fallback) ? '自動 ' + fmtInt(fallback) : '入力';
      if (field.validity?.badInput) return null;
      if (values[i] === '') return Number.isFinite(fallback) ? fallback : null;
      const n = Number(values[i]);
      return Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER ? n : null;
    };
    if (id === 1845 || id === 1846) {
      const p = manual(0, Math.floor(perHit));
      const m = manual(1, 0);
      const rate = Number($('shock-origin').value) * (id === 1846 ? 2 : 1);
      const ready = p != null && m != null;
      const shock = ready ? Math.floor(p * rate / 100) + Math.floor(m * rate / 100) : null;
      const passive = ready ? (rate && $('shock-passive').value === 'on' ? Math.floor(p * 2) : 0) : null;
      return [['感電倍率', rate + '%'], ['感電1回', shock], ['全身全霊（物理）', passive],
        ['直撃・感電・追加の合計', ready ? p + m + shock + passive : null]];
    }
    if (isVenom(id)) {
      const part = venomParts(id, lv);
      const attack = manual(0, physicalAttackBase(readPhysInputs(), 0));
      const single = attack == null ? null : attack * part.percent / 100;
      return [['分身の攻撃倍率', part.percent + '%'], ['分身の回数（1秒間隔）', part.hits + '回'],
        ['分身1回（防御適用前）', single], ['分身の合計（防御適用前）', single == null ? null : single * part.hits],
        ['ラストダンスへの追加', '＋' + part.extra + '%']];
    }
    if (id === 1858) {
      const extra = danceBonus();
      return [['物理追加倍率', extra == null ? 'SLvを1～999で入力' : '＋' + extra + '%'],
        ['追加分（通常命中・全段）', physical?.danceExtra ?? null],
        ['物理合計（通常命中）', physical?.normal ?? null]];
    }
    if (id === 886) {
      const n = Number($('disease-explosion').value);
      return [['爆発前の倍率', (100 + 250 * n) + '%'], ['通常命中（1段）', result ? result.normal / 4 : null],
        ['通常命中（4段）', result?.normal ?? null], ['爆発後の疾病', n ? '0段階' : '—']];
    }
    if (!usesDisease(id)) return rows;
    const total = rows[0][1] == null ? null : rows[0][1] * diseaseRate(lv);
    const tick = base => {
      if (!result || !Number.isFinite(total) || base === '' || !Number.isFinite(Number(base))) return null;
      const inputs = { ...result.inputs, enemyWeaken: result.inputs.enemyWeaken + complicationPct() };
      return magicDamageFor('normal', inputs, Number(base) * total / 100, 1);
    };
    const valid = rows[3][1] != null && rows[4][1] != null;
    return [...rows, ['毎秒の与ダメ最小', valid ? tick(values.at(-2)) : null],
      ['毎秒の与ダメ最大', valid ? tick(values.at(-1)) : null]];
  }

  let refreshCombatRows;
  function renderSpecial(skill, lv, contractDisplay) {
    const panel = $('damage-special');
    if (!panel) return;
    const id = skill?.id;
    refreshCombatRows = null;
    const combat = [281,1940,798,1845,1846,430,1856,1858,884,885,886].includes(id);
    const fields = specialFields[id];
    panel.hidden = !fields;
    if (!fields) {
      if (panel.dataset.skill) {
        panel.dataset.skill = '';
        panel.oninput = null;
        panel.innerHTML = '';
      }
      return;
    }
    const labels = id === 321 || id === 1204 ? resistanceLabels.map(x => '姫の' + x + '抵抗（%）') : fields.slice(1);
    if (usesDisease(id)) labels.push('基礎最小（知識補正前）', '基礎最大（知識補正前）');
    if (panel.dataset.skill !== String(id)) {
      panel.dataset.skill = String(id);
      const inputs = labels.map((label, i) => {
        const max = id === 893 && i === 1 ? 6 : (id === 884 || id === 885) && i === 0 ? 10 : null;
        const hp = i === 0 && usesMaxHp(id);
        const limit = max ? `max="${max}" step="1"` : hp ? 'step="1"' : 'step="any"';
        const min = hp || (id === 130 && i === 1) ? 1 : 0;
        const initial = usesDisease(id) && i === 0 ? 'value="' + (id === 884 ? 1 : 0) + '"' :
          id === 884 && i === 1 ? 'value="0"' : '';
        return `<label>${label}<input id="special-value-${i}" type="number" min="${min}" ${limit} ${initial} placeholder="入力"></label>`;
      });
      if (kelbyFire(id)) {
        inputs.push(
          '<label>ケルビーの知識<input type="number" id="kelby-int" min="1" step="1" placeholder="入力"></label>',
          '<label>ケルビーの炎強化%<input type="number" id="kelby-fire" min="0" step="any" placeholder="装備から取得"></label>',
          '<label>火弱化の合計%<input type="number" id="kelby-weaken" min="0" step="any" placeholder="通常欄の値"></label>',
          '<label>突撃命令の実効SLv<input type="number" id="kelby-command" min="0" step="1" value="0"></label>',
          '<label>ライディングドック<select id="kelby-ride"><option value="off">非騎乗</option><option value="ride">騎乗</option><option value="festival">騎乗＋火と風の祭</option></select></label>'
        );
        if (id === 1940) inputs.push('<label>残っている通常版のSLv<input type="number" id="kelby-normal" min="0" step="1" value="0"></label>');
      }
      if (id === 798) inputs.push('<label>魔力フィールド：疫病の低下%<input type="number" id="pain-field" min="0" max="50" step="1" value="0"></label>');
      if (id === 1845 || id === 1846) inputs.push(
        '<label>感電の起点<select id="shock-origin"><option value="50">烈風激波（50%）</option><option value="10">通常の感電（10%）</option><option value="0">感電なし</option></select></label>',
        '<label>全身全霊<select id="shock-passive"><option value="on">発動（物理200%）</option><option value="off">なし</option></select></label>'
      );
      if (id === 1858) inputs.push(
        '<label>分身の効果<select id="dance-venom"><option value="0">なし</option><option value="1856">テュポンスヴェノム</option><option value="430">バイパーハルシネーション</option></select></label>',
        '<label>分身の実効SLv<input id="dance-venom-lv" type="number" min="1" max="999" step="1" disabled></label>'
      );
      if (id === 886) inputs.push('<label>爆発直前の疾病<select id="disease-explosion"><option value="0">基礎倍率で比較</option>' +
        Array.from({length:10}, (_, i) => '<option value="' + (i+1) + '">' + (i+1) + '段階</option>').join('') + '</select></label>');
      if (usesDisease(id) || id === 886) inputs.push(
        '<label>合併症の水抵抗低下<select id="disease-weaken">' +
        Array.from({length:11}, (_, i) => '<option value="' + i*5 + '">' + i*5 + '%</option>').join('') + '</select></label>'
      );
      if (usesDistanceStage(id)) inputs.unshift(
        '<label>着弾地点から敵までの距離に応じた段階<select id="flare-stage"><option value="100">補正なし（100%）</option><option value="85">下限（85%）</option><option value="125">上限（125%）</option><option value="custom">倍率を指定</option></select></label>',
        '<label>指定倍率（%）<input id="flare-rate" type="number" min="85" max="125" step="any" placeholder="85～125" disabled></label>',
        '<div id="flare-comparison" aria-live="polite"></div>'
      );
      if (id === 885) inputs.splice(1, 0,
        '<label>疾病の基礎値<select id="disease-method"><option value="manual">手入力</option><option value="stage">1段分から逆算</option></select></label>',
        '<div id="disease-reference" hidden>' +
        '<label>基準の知識<input id="disease-ref-int" type="number" min="0" step="1"></label>' +
        '<label>基準の補正Lv<input id="disease-ref-bonus" type="number" min="0" step="1"></label>' +
        '<label>1段分の最小<input id="disease-ref-low" type="number" min="0" step="any"></label>' +
        '<label>1段分の最大<input id="disease-ref-high" type="number" min="0" step="any"></label></div>'
      );
      if (id === 1916) inputs.unshift(
        '<label>計算方法<select id="special-origin"><option value="display">表記ダメと連動</option><option value="manual">倍率前の値を手入力</option><option value="none">契約なし</option></select></label>',
        '<small>表記ダメは基本の5倍を含みます。20倍は上限の比較値です。攻撃回数（4回）は掛けません。</small>'
      );
      if (usesMaxHp(id)) inputs.splice(1, 0, '<small>空欄時は' + (usesEnemyHp(id) ? '選択した敵' : 'キャラクター') + 'の最大HPを使います。</small>');
      if (id === 209) inputs.push('<label>起点となる攻撃<select id="special-origin"><option value="hit">他の単発技が命中</option><option value="miss">単発技がミス</option><option value="multi">多段技</option></select></label>');
      if (id === 490) inputs.push('<label>戦闘形式<select id="special-origin"><option value="pve">PvE</option><option value="pvp">PvP</option></select></label>');
      if (id === 895) inputs.push('<label>リロード最大時の条件<select id="special-origin"><option value="peace">ピースメーカーあり（常時特殊弾）</option><option value="normal">ピースメーカーなし</option></select></label>');
      if (id === 105) inputs.push('<label>発動条件<select id="special-origin"><option value="block">ON・盾ブロック成功</option><option value="miss">ON・ブロック失敗</option><option value="off">OFF</option></select></label>');
      if (id === 496 || id === 856) inputs.push('<label>敵の等級<select id="special-grade"><option value="normal">セミボス未満</option><option value="boss">セミボス以上</option></select></label>');
      if (id === 856) inputs.push('<label>起点スキル<select id="special-origin"><option value="">通常</option><option value="854">トレースアクロス</option><option value="855">ファイナライジングプレッシャー</option></select></label>');
      const note = kelbyFire(id) ? '魔法強化は通常欄から取得。炎強化と火弱化は入力すると通常欄の値を置き換えます。' +
        (id === 1940 ? '通常版が残っているときだけSLvを入力。合算はこの欄のみです。' : '') :
        id === 798 ? '闇弱化に含めた低下分は重ねて入力しないでください。残り火は同じ相手に1つまでです。' :
        id === 886 || id === 1858 ? '選択した補正は予測ダメージに反映されます。' :
        usesDisease(id) ? '疾病は直撃と別集計。基礎値は両方空欄で100。' :
        isVenom(id) ? 'ラストダンスの追加分は別集計です。' :
        id === 1845 || id === 1846 ? '感電1回の比較。直撃の予測値とは別集計です。' : '';
      panel.innerHTML = `<h4>${fields[0]}</h4>${inputs.join('')}<div id="special-results" aria-live="polite"></div><small>${note || (id === 490 ? '移動スキル' : id === 895 ? '装填数は打撃数と別です。' : usesDistanceStage(id) ? '比較用の入力値は予測ダメージに加算されません。' : '予測ダメージとは別集計（小数第6位まで）。')}</small>`;
    }
    let cast;
    const update = () => {
      const values = labels.map((_, i) => $('special-value-' + i).value);
      if (usesMaxHp(id)) {
        const field = $('special-value-0');
        const hp = usesEnemyHp(id) ? getHuntEnemy?.()?.hp : scrollSelfMaxHp;
        const available = Number.isSafeInteger(hp) && hp > 0;
        field.placeholder = available ? '自動 ' + specialNumber.format(hp) : '最大HPを入力';
        if (values[0] === '' && available && !field.validity?.badInput) values[0] = hp;
      }
      const origin = $('special-origin')?.value;
      if (id === 1916) {
        const input = $('special-value-0');
        const manual = origin === 'manual';
        if (manual && input.disabled) input.value = input.dataset.manual ?? '';
        if (!manual) {
          if (!input.disabled) input.dataset.manual = input.value;
          const cents = Math.round(contractDisplay * 100);
          input.value = origin !== 'none' && Number.isSafeInteger(cents) ? String(cents / 500) : '';
        }
        input.disabled = !manual;
        values[0] = input.value;
      }
      if (id === 895) {
        $('special-value-0').step = '1';
        $('special-value-0').max = origin === 'peace' ? '5' : '3';
      }
      let knowledgeFactor;
      if (usesDisease(id)) {
        knowledgeFactor = diseaseFactor($('dmg-in-mInt').value);
        if (id === 885) {
          const auto = $('disease-method').value === 'stage';
          $('disease-reference').hidden = !auto;
          const base = auto ? diseaseBaseFromStage() : null;
          for (const i of [1, 2]) {
            const field = $('special-value-' + i);
            if (auto) {
              if (!field.readOnly) field.dataset.manual = field.value;
              values[i] = base[i - 1];
              field.value = values[i] === '' ? '' : String(Number(values[i].toPrecision(12)));
            } else if (field.readOnly) {
              field.value = field.dataset.manual ?? '';
              values[i] = field.value;
            }
            field.readOnly = auto;
          }
        }
        const baseIndex = labels.length - 2;
        const fields = [baseIndex, baseIndex+1].map(i => $('special-value-' + i));
        const automatic = fields.every((field,i) => !field.readOnly && !field.validity?.badInput && values[baseIndex+i] === '');
        for (const field of fields) field.placeholder = automatic ? '自動 100' : '入力';
        if (automatic) values.splice(baseIndex, 2, 100, 100);
        fields[1].min = values.at(-2) || '0';
      }
      const rows = specialValues(id, lv, values, $('special-grade')?.value === 'boss', origin, knowledgeFactor);
      const output = combat ? combatRows(id, lv, cast, values, rows) : rows;
      $('special-results').innerHTML = output.map(([key, n]) => {
        const result = n == null ? '—' : typeof n === 'number' ? specialNumber.format(n) : n;
        return `<div><span>${key}</span><strong>${result}</strong></div>`;
      }).join('');
    };
    if (combat) refreshCombatRows = result => { cast = result; update(); };
    panel.oninput = event => {
      if (id === 1858 || id === 886 || kelbyFire(id) || id === 798) {
        if (id === 1858 && event.target.id === 'dance-venom') {
          const source = Number(event.target.value);
          const level = $('dance-venom-lv');
          level.disabled = !isVenom(source);
          level.value = source === 1856 ? lv : source === 430 ? 50 + equipmentSkillBonus(skill) : '';
        }
        recalc();
      } else if (usesDistanceStage(id) && ['flare-stage', 'flare-rate'].includes(event.target.id)) {
        $('flare-rate').disabled = $('flare-stage').value !== 'custom';
        recalc();
      } else {
        update();
      }
    };
    update();
  }

  function standaloneRate(skill) {
    if (!skill || skill.hasPhysDmgPct || skill.hasMagicDmgRange) return null;
    const label = skill.id === 189 ? '最大HP比例の追加ダメージ(%)'
      : skill.id === 1204 ? '物理ダメ増加' : skill.id === 1212 ? '魔法攻撃力' : null;
    const formula = label && skill.damageRows?.find(row => row.label === label)?.formula?.value;
    if (!formula || ![formula.intercept, formula.perLevel, formula.maxValue].every(Number.isFinite)) return null;
    return { label, formula };
  }

  async function prepareState(jobId, state) {
    const db = await fetchSkillDb(jobId);
    const [group, id] = state.skill.split('_');
    const skills = (group === 'a' ? db?.awake : db?.normal)?.skills;
    const skill = skills?.find((entry) => String(entry.id) === id);
    if (!skill || !(skill.hasPhysDmgPct || skill.hasMagicDmgRange || skill.id === 430 || standaloneRate(skill) || specialOnly(skill.id) || musketSpecForKey(state.skill))) {
      throw Error('ダメージ計算のスキルを取得できません');
    }
    return db;
  }

  function populateSkillSelectEmpty(msg) {
    const sel = $('damage-skill-select');
    if (!sel) return;
    sel.innerHTML = `<option value="">${esc(msg || '—')}</option>`;
  }

  function populateSkillSelect() {
    const sel = $('damage-skill-select');
    if (!sel || !skillDb) return;
    const parts = ['<option value="">— スキルを選択 —</option>'];
    const renderOpt = (sk, prefix) => {
      const musketSpec = musketSpecForKey(prefix + '_' + sk.id);
      const calculable = sk.hasPhysDmgPct || sk.hasMagicDmgRange || !!musketSpec;
      const tooltipOnly = !calculable && (displayPhysical[sk.id] || displayMagic[sk.id]);
      const formulaOnly = !calculable && (sk.damageRows || []).some((r) => r.formula && r.kind !== 'modifier');
      let tag = '';
      const standalone = standaloneRate(sk) || specialOnly(sk.id);
      if (specialOnly(sk.id)) tag = ' [専用計算]';
      else if (standalone) tag = sk.id === 189 ? ' [発動時]' : ' [補正]';
      else if (tooltipOnly) tag = ' [表記ダメ]';
      else if (!calculable) tag = formulaOnly ? ' [数式参照]' : ' [計算対象外]';
      else if (musketSpec) tag = ' [武器依存火魔法]';
      else if (sk.hasPhysDmgPct && sk.hasMagicDmgRange) tag = ' [物理+魔法]';
      else if (sk.hasMagicDmgRange) tag = ' [魔法' + (sk.magicAttr ? ' / ' + attrLabel(sk.magicAttr) : '') + ']';
      else if (sk.hasPhysDmgPct) tag = ' [物理]';
      const val = prefix + '_' + sk.id;
      return `<option value="${val}"${calculable || tooltipOnly || formulaOnly || standalone ? '' : ' disabled'}>${esc(sk.name)}${tag}</option>`;
    };
    if (skillDb.normal && skillDb.normal.skills && skillDb.normal.skills.length) {
      parts.push('<optgroup label="通常スキル">');
      for (const sk of skillDb.normal.skills) parts.push(renderOpt(sk, 'n'));
      parts.push('</optgroup>');
    }
    if (skillDb.awake && skillDb.awake.skills && skillDb.awake.skills.length) {
      parts.push('<optgroup label="覚醒スキル">');
      for (const sk of skillDb.awake.skills) parts.push(renderOpt(sk, 'a'));
      parts.push('</optgroup>');
    }
    sel.innerHTML = parts.join('');
  }

  function attrLabel(a) {
    return ({ fire:'炎', water:'水', wind:'風', earth:'大地', light:'光', dark:'闇', magic:'無属性' })[a] || a;
  }

  function getSelectedSkill() {
    if (!skillDb) return null;
    const sel = $('damage-skill-select');
    if (!sel) return null;
    const val = sel.value;
    if (!val) return null;
    const m = val.match(/^([na])_(\d+)$/);
    if (!m) return null;
    const list = (m[1] === 'a') ? (skillDb.awake && skillDb.awake.skills) : (skillDb.normal && skillDb.normal.skills);
    if (!list) return null;
    const skill = list.find((s) => String(s.id) === m[2]) || null;
    if (skill) skill.__damageSelectKey = m[1] + '_' + m[2];
    return skill;
  }

  
  const EXTRAPOLATE_KEYS = new Set(['physDmgPct', 'magicDmgMin', 'magicDmgMax']);

  function interpolateAtLv(skill, lv) {
    if (skill.damageFormula) {
      const base = interpolateAtLv({ ...skill, damageFormula: null }, lv);
      const out = base ? { ...base } : null;
      if (!out) return null;
      const target = Math.max(skill.levelKeys[0], Math.round(lv));
      for (const [key, formula] of Object.entries(skill.damageFormula)) {
        if (Number.isFinite(formula.intercept) && Number.isFinite(formula.perLevel)) {
          if ((formula.minLv != null && target < formula.minLv) || (formula.maxLv != null && target > formula.maxLv)) delete out[key];
          else out[key] = Math.min(formula.maxValue ?? Infinity, formula.intercept + formula.perLevel * target);
        }
      }
      return out;
    }
    const keys = (skill.levelKeys || []).slice().sort((a, b) => a - b);
    if (!keys.length) return null;
    const minKey = keys[0];
    const maxKey = keys[keys.length - 1];

    const target = Math.max(minKey, Math.round(lv));

    if (skill.levels[target]) return skill.levels[target];

    if (target > maxKey) {
      const prevKey = keys.length >= 2 ? keys[keys.length - 2] : maxKey;
      const prevRow = skill.levels[prevKey] || {};
      const lastRow = skill.levels[maxKey] || {};
      const out = { ...lastRow };
      for (const k of EXTRAPOLATE_KEYS) {
        const a = prevRow[k], b = lastRow[k];
        if (typeof a === 'number' && typeof b === 'number' && maxKey !== prevKey) {
          const slope = (b - a) / (maxKey - prevKey);
          const value = b + slope * (target - maxKey);
          
          if (k === 'physDmgPct' && a >= 0 && b >= 0 && value < 0) delete out[k];
          else out[k] = value;
        }
      }
      return out;
    }

    let lo = minKey, hi = maxKey;
    for (let i = 0; i < keys.length; i++) {
      if (keys[i] <= target) lo = keys[i];
      if (keys[i] >= target) { hi = keys[i]; break; }
    }
    if (lo === hi) return skill.levels[lo];
    const loRow = skill.levels[lo];
    const hiRow = skill.levels[hi];
    const t = (target - lo) / (hi - lo);
    const out = {};
    const allKeys = new Set([...Object.keys(loRow), ...Object.keys(hiRow)]);
    for (const k of allKeys) {
      const a = loRow[k], b = hiRow[k];
      if (typeof a === 'number' && typeof b === 'number') {
        out[k] = a + (b - a) * t;
      } else {
        out[k] = (b !== undefined) ? b : a;
      }
    }
    return out;
  }

  function targetAttribute(skill) {
    if (skill?.id === 1200 || skill?.id === 1201) return lastEquipped?.__bottleAttr || skill.magicAttr;
    return skill && usesMixedDamage(skill) ? 'wind' : musketSpecForSkill(skill)?.attr || skill?.magicAttr;
  }

  function usesMixedDamage(skill) {
    return Boolean(skill.mixedDamage) || (skill.id === 1858 && skill.magicAttr === 'wind');
  }

  function detectModeFromSkill(skill) {
    if (!skill) return 'phys';
    if (musketSpecForSkill(skill)) return 'magic';
    if (usesMixedDamage(skill)) return 'mixed';
    
    if (skill.hasPhysDmgPct) return 'phys';
    if (skill.hasMagicDmgRange) return 'magic';
    return 'phys';
  }

  function describeTarget(next) {
    const attr = targetAttribute(getSelectedSkill());
    const name = Object.hasOwn(next.resist, attr) ? attrLabel(attr) : '属性';
    return 'Mob防御力 → ' + (next.def ?? '未設定') + ' ／ 敵の' + name + '抵抗 → '
      + (next.resist[attr] == null ? '未設定' : next.resist[attr] + '%');
  }

  function syncPhysicalRace(stat) {
    if ($('damage-auto-sync')?.checked) {
      setIfAuto('dmg-in-vsTypePct', stat ? Number(lastEquipped?.[stat]) || 0 : 0);
    }
  }

  function selectTarget(next, automatic = false) {
    const previous = target;
    target = next;
    syncPhysicalRace(target?.physicalRaceStat);
    if (!seed && !next) {
      clearHuntEnemy();
      if (usesEnemyHp(Number($('damage-special')?.dataset.skill))) $('damage-special').oninput?.();
      if (typeof queueHuntReview === 'function') renderDamageUnits($('damage-units'),lastResult);
    }
    if (!automatic) manualDef = manualResist = false;
    $('damage-transfer').hidden = !next;
    $('damage-target').textContent = next?.label || '';
    if (!next) {
      if (automatic && previous) {
        if (!manualDef) $('dmg-in-mobDef').value = $('dmg-in-mobDef').defaultValue;
        if (!manualResist) $('dmg-in-mEnemyResist').value = $('dmg-in-mEnemyResist').defaultValue;
      }
      return;
    }
    if (!skillDb) return;
    applyingTarget = true;
    try { recalc(); } finally { applyingTarget = false; }
  }

  function transferTarget(destination) {
    if (!target) return;
    const outgoing = destination === 'damage';
    if (outgoing && !skillDb) {
      window.alert('スキルを読み込めません。ダメージ計算で職業を確認してください。');
      return;
    }
    const change = outgoing ? describeTarget(target) : '攻撃属性・素ダメージの最小と最大を空欄にします。';
    if (!window.confirm(target.label + '\n' + change + '\n適用しますか？')) return;
    if (outgoing) selectTarget(target);
    else {
      IncomingDamageCalc.selectTarget(target.label);
      $('sim-tab-incoming').click();
    }
    const input = outgoing ? ($('damage-input-phys').style.display === 'none'
      ? $('dmg-in-mEnemyResist') : $('dmg-in-mobDef')) : $('incoming-element');
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'center' });
    scheduleAutosave();
  }

  function syncTarget(skill, mode) {
    const def = $('dmg-in-mobDef');
    const resist = $('dmg-in-mEnemyResist');
    if (target && skillDb) {
      const defense = String(target.def ?? '');
      if (!manualDef && def.value !== defense) def.value = defense;
      const attr = targetAttribute(skill);
      const resistance = String(target.resist[attr] ?? '');
      if (!manualResist && resist.value !== resistance) resist.value = resistance;
      const value = (input, manual) => input.value === '' ? '未設定' : input.value + (manual ? '（手入力）' : '（自動）');
      const name = Object.hasOwn(target.resist, attr) ? attrLabel(attr) : '属性';
      const summary = target.label + ' ／ 防御 ' + value(def, manualDef)
        + (mode === 'phys' ? '' : ' ／ ' + name + '抵抗% ' + value(resist, manualResist));
      if ($('damage-target').textContent !== summary) $('damage-target').textContent = summary;
    }
    const missing = [];
    if (mode !== 'magic' && def.value === '') missing.push('Mob防御力');
    if (mode !== 'phys' && resist.value === '') missing.push(mode === 'mixed' ? '敵の風抵抗%' : '敵の属性抵抗%');
    return missing.join('と');
  }

  function applyModeUI(mode, standalone = false) {
    $('damage-input-panel').hidden = standalone;
    $('damage-output-panel').hidden = standalone;
    currentMode = mode;
    const mixed = mode === 'mixed';
    const tag = $('damage-mode-tag');
    if (tag) tag.textContent = mixed ? '物理＋風' : (mode === 'magic') ? '魔法' : '物理';
    const phys = $('damage-input-phys');
    const mag  = $('damage-input-magic');
    if (phys) phys.style.display = (mode === 'magic') ? 'none' : '';
    if (mag)  mag.style.display  = (mode === 'phys') ? 'none' : '';
    $('damage-wind-enhance-row').hidden = !mixed;
    $('damage-resist-label').textContent = mixed ? '敵の風抵抗%' : '敵の属性抵抗%';
    $('damage-weaken-label').textContent = mixed ? '追加の風弱化%' : '敵の属性弱化%';
    $('damage-result-mixed').hidden = !mixed;
    for (const id of ['damage-result-single', 'damage-expected-single', 'damage-dps-single']) $(id).hidden = mixed;
    const skill = getSelectedSkill();
    const isMusket = mode === 'magic' && !!musketSpecForSkill(skill);
    document.querySelectorAll('.damage-musket-row').forEach((row) => {
      row.style.display = isMusket ? '' : 'none';
    });

    if (mode === 'magic') {
      $('dmg-rlabel-normal').textContent = '通常 (×1)';
      $('dmg-rlabel-crit').textContent   = '魔法致命打';
      $('dmg-rlabel-double').textContent = '—';
      $('dmg-rlabel-strong').textContent = '魔法強打';
      const dr = $('dmg-row-double'); if (dr) dr.style.display = 'none';
    } else {
      $('dmg-rlabel-normal').textContent = '通常 (×1)';
      $('dmg-rlabel-crit').textContent   = 'クリ (×2)';
      $('dmg-rlabel-double').textContent = 'ダブクリ (×4)';
      $('dmg-rlabel-strong').textContent = '強打 (×3)';
      const dr = $('dmg-row-double'); if (dr) dr.style.display = '';
    }
  }

  
  let displayWeapon;
  let displayOverrides;
  function damageLine(attr, value, hits = 1, skillId) {
    const label = attr === 'physical' ? '物理' : attrLabel(attr || 'magic');
    const repeat = Number.isInteger(hits) && hits > 1
      ? '<span class="dsi-repeat">×<b>' + hits + '</b></span>' : '';
    const gem = attr === 'light' && [3,6,7,13,18,24,25].includes(currentJobId) ? 'dsi-gem dsi-light' :
      attr === 'dark' && (skillId === 1916 || [1,20].includes(currentJobId)) ? 'dsi-gem dsi-sorceress' : 'dsi-gem';
    return '<div class="dsi-hit"><span class="dsi-type"><span aria-hidden="true" class="' + gem + '" data-element="' +
      esc(attr || 'magic') + '">◆</span>' + esc(label) + 'ダメージ</span>' +
      '<span class="dsi-val">' + esc(value) + repeat + '</span></div>';
  }


  function tooltipHits(skill, level) {
    const id = skill.id;
    if (skill.attackCountBySpeed && [1310,1311,887,889].includes(id)) {
      return { repeat:effectiveSkillAttackCount(skill, null, $('dmg-in-attackSpd')?.value) };
    }
    if ([14,892,1846,886].includes(id)) return { extra:3 };
    if (id === 1858 || id === 1859) return { repeat:effectiveSkillAttackCount(skill, null, 0, level) };
    if (id === 19) return { extra:1 };
    if (id === 21) return { repeat:3 };
    if (id === 1180) return { repeat:4 };
    if (id === 102 || id === 1945) return { extra:2 };
    if (id === 103) return { repeat:3 };
    if (id === 127) return { extra:3 };
    if (id === 130) return { extra:4 };
    if (id === 216) return { repeat:Math.min(12, Math.round(2 + level/5)) };
    if (id === 220) return { repeat:Math.min(5, Math.max(1, Math.floor(level/10))) };
    if (id === 1881) return { repeat:12 };
    if (id === 221 || id === 1894) return { extra:5 };
    if (id === 230 || id === 1896) return { extra:2 };
    if (id === 240) return { extra:Math.min(5, Math.floor((level+5)/10)) };
    if (id === 242) return { extra:Math.min(11, 1 + Math.floor(level/5)) };
    if (id === 1891) return { extra:11 };
    if (id === 243) return { extra:1 };
    if (id === 245 || id === 1889) return { repeat:Math.min(10, Math.round((id === 245 ? 2 : 6.9) + level/10)) };
    if (id === 246) return { repeat:Math.min(8, Math.round(3 + level/10)), extra:Math.min(4, 1 + Math.floor(0.06*level)) };
    if (id === 1869) return { extra:Math.min(10, Math.round(6.9 + level/10)) };
    if (id === 429) return { repeat:2 };
    if (id === 434) return { repeat:Math.min(7, Math.round(3 + 0.06*level)) };
    if (id === 436 || id === 437) return { repeat:Math.min(id === 436 ? 10 : 12, Math.round(5 + level/10)) };
    if (id === 438) return { repeat:Math.min(12, Math.round(7 + level/10)) };
    if (id === 179) return { repeat:Math.min(5, Math.floor(2 + level/10)) };
    if (id === 183 || id === 186) return { extra:1 };
    if (id === 1826) return { repeat:Math.min(5, Math.floor(3 + level/4)) };
    if (id === 1827) return { repeat:6 };
    if (id === 1828) return { repeat:Math.min(12, Math.round(6.9 + level/10)), extra:1 };
    if (id === 314) return { repeat:Math.min(15, Math.round(1 + level/2)) };
    if (id === 323 || id === 347) return { extra:2 };
    if (id === 341) return { extra:1 };
    if (id === 348 || id === 1217) return { repeat:Math.min(12, (id === 348 ? 1 : 6) + Math.floor(level/10)) };
    if (id === 453) return { repeat:Math.min(12, 5+Math.floor(level/10)), extra:2 };
    if (id === 462) return { extra:Math.min(11, 1+Math.floor(level/10)) };
    if (id === 464) return { extra:1 };
    if (id === 465) return { extra:Math.min(6, 1+Math.floor(level/10)) };
    if (id === 482) return { repeat:Math.min(10, 5+Math.floor(level/10)) };
    if (id === 1705) return { repeat:4 };
    if (id === 792) return { extra:4 };
    if (id === 1809) return { repeat:effectiveSkillAttackCount(skill, null, 0, level) };
    if (id === 1811) return { extra:Math.min(11, Math.round(1 + 0.08*level)) };
    if (id === 1317 || id === 1319) return { extra:Math.min(4, Math.round(2 + 0.03*level)) - 1 };
    if (id === 893) return { repeat:6 };
    if (id === 2057) return { repeat:12 };
    if (id === 2055 || id === 1909) return { extra:5 };
    const tableLevel = skill.isAwake ? level - 1 : level;
    if ([218,478,479].includes(id)) return { repeat:effectiveSkillAttackCount(skill, null, 0, tableLevel) };
    if (id === 1355 || id === 1876) {
      const count = interpolateAtLv(skill, Math.min(tableLevel, Math.max(...skill.levelKeys)))?.attackCount;
      return { repeat:count };
    }
    if ([54,1221,1225,1359,1360].includes(id)) {
      return { extra:interpolateAtLv(skill, tableLevel)?.attackCount - 1 };
    }
    return {};
  }

  function displayMarkup(box, skill) {
    const id = skill.id;
    const phys = displayPhysical[id];
    if (displayOverrides?.id !== id) displayOverrides = { id, values: {} };
    if (id === 798) {
      return '<div data-display-skill="798"><div class="dsi-values"><div class="dsi-effect">ターゲットに火がつくと、<b>5秒</b>間、<b>1秒</b>ごとに闇ダメージを与える。</div></div></div>';
    }
    const spec = displayMagic[id];
    const ammo = lastEquipped?.__bottleAttr;
    const bottleAttr = displayOverrides.bottle || ammo || 'fire';
    const magic = spec?.bottle ? { ...spec, attr:bottleAttr } : spec;
    if (!phys && !magic) return '';
    const p = readPhysInputs();
    const m = readMagicInputs();
    const synced = $('damage-auto-sync')?.checked && displayWeapon;
    const weapon = synced || (phys ? p : m);
    const bonus = effectiveDebuffLevel(skill) - readDamageSkillLevel();
    const fields = [['level', '表記SLv', skill.isAwake && !kelbyFire(id) ? 1 + bonus : readDamageSkillLevel() + bonus]];
    if (phys || magic?.permille) {
      fields.push(['min', id === 1877 ? '弓最小（矢を除く）' : '武器最小', weapon.weaponMin],
        ['max', id === 1877 ? '弓最大（矢を除く）' : '武器最大', weapon.weaponMax],
        ['physical', '物理増加%', phys ? p.physDmgPct + barrelAttackPct(currentJobId) : m.weaponDmgPct]);
    }
    if (phys) fields.push(['strength', '力', p.str]);
    if (phys && ([3,16,17].includes(currentJobId) || id === 1845 || id === 1846)) {
      fields.push(['meleeMin', '近接攻撃力 最小', synced?.meleeMin ?? 0],
        ['meleeMax', '近接攻撃力 最大', synced?.meleeMax ?? 0]);
    }
    if ([21,1309].includes(id)) fields.push(['characterLevel', 'キャラクターLv', Number($('ch-lv')?.value)]);
    if (phys && currentJobId === 1) fields.push(['weaponBonus', '物理武器加算', 0]);
    if (magic) {
      const element = usesMixedDamage(skill) && magic.attr === 'wind'
        ? mixedWindEnhance()
        : Number(lastEquipped?.['attr' + capitalize(magic.attr)]) || 0;
      fields.push(magic.summon ? ['knowledge', magic.summon + 'の知識', kelbyFire(id) ? Number($('kelby-int')?.value) || 0 : 0] : ['knowledge', '知識', m.int]);
      const capped = magic.bottle || id === 302 || [2,3,13].includes(currentJobId);
      const common = capped ? Math.min(m.magicDmgPct, 400 + (Number(lastEquipped?.magicEnhanceCapBonus) || 0)) : m.magicDmgPct;
      if (!magic.granted) fields.push(['enhance', attrLabel(magic.attr) + '＋魔法強化%',
        common + element + (id === 492 || id === 302 || ([6,7,16].includes(currentJobId) && phys) ? 0 : m.alchemyLv * 2)]);
      if (magic.purification) {
        const learned = Number(getPurificationLevel?.()) || 0;
        const active = learned && $('damage-auto-sync')?.checked;
        fields.push(['purificationLevel', '浄化の炎SLv（0でOFF）', active ? learned + equipmentSkillBonus({difficulty:4}) : 0]);
      }
      if (magic.passive) {
        const opticalist = magic.passive === 471;
        const learned = Number(getLightPassiveLevel?.(magic.passive)) || 0;
        const added = learned && $('damage-auto-sync')?.checked ? equipmentSkillBonus({difficulty:opticalist ? 2 : 3}) : 0;
        fields.push(['lightPassiveLevel', opticalist ? '光化学SLv' : 'グリーミングアウラSLv', learned + added]);
      }
      if (magic.second) fields.push(['secondEnhance', attrLabel(magic.second) + '＋魔法強化%',
        common + (Number(lastEquipped?.['attr' + capitalize(magic.second)]) || 0) + m.alchemyLv * 2]);
    }

    const overrides = displayOverrides.values;
    const previewKey = 'sokomin.skill2027.preview.v1';
    let snapshot, comparison;
    function output() {
      snapshot = null;
      comparison = '';
      const values = Object.fromEntries(fields.map(([key,,fallback]) => [key, overrides[key] ?? fallback]));
      if (!Number.isInteger(values.level) || values.level < 1 || values.min > values.max || values.meleeMin > values.meleeMax ||
          ([21,1309].includes(id) && (!Number.isInteger(values.characterLevel) || values.characterLevel < 1)) ||
          Object.values(values).some(v => !Number.isFinite(v) || v < 0)) {
        if (id === 893) renderSpecial(skill, null);
        if (id === 1916) renderSpecial(skill, values.level);
        return '表記用の数値を確認してください。';
      }
      const result = skillDisplayDamage(id, values, calcIntBonus(values.knowledge));
      if (id === 893 || id === 895) renderSpecial(skill, values.level);
      if (id === 1916) renderSpecial(skill, values.level, result.magic[0]);
      const row = (label, text) => '<div class="dsi-row"><span class="dsi-key">' + label +
        '</span><span class="dsi-val">' + text + '</span></div>';
      const range = pair => (pair[0] === pair[1] ? [pair[0]] : pair)
        .map(n => n.toLocaleString('ja-JP', {minimumFractionDigits:2, maximumFractionDigits:2})).join('～');
      const {repeat, extra} = tooltipHits(skill, values.level);
      const clone = isVenom(id) && venomParts(id, values.level);
      const delta = displayOverrides.delta ?? 1;
      const level = values.level + delta;
      const parts = [['physical', id === 2050 ? '初撃' : '物理'], ['magic', attrLabel(magic?.attr)], ['secondMagic', attrLabel(magic?.second)]]
        .filter(([key]) => result[key]);
      if (result.explosion) parts.push(['explosion', '1回']);
      if (result.incendiary) parts.unshift(['incendiary', '爆発']);
      if (!Number.isSafeInteger(level) || level < 1 || !Number.isSafeInteger(delta)) {
        comparison = '変更後の表記SLvが1以上になる整数を入力してください。';
      } else if (!parts.length && result.perSecond == null) {
        comparison = '表記ダメの計算に必要な数値を入力してください。';
      } else {
        const next = skillDisplayDamage(id, {...values, level}, calcIntBonus(values.knowledge));
        const signed = new Intl.NumberFormat('ja-JP', {signDisplay:'exceptZero', minimumFractionDigits:2, maximumFractionDigits:2});
        comparison = row('表記SLv', values.level + ' → ' + level);
        if (result.perSecond != null) {
          const change = next.perSecond - result.perSecond;
          comparison += row('火（毎秒）', next.perSecond.toLocaleString('ja-JP')) +
            row('差（毎秒）', change.toLocaleString('ja-JP', {signDisplay:'exceptZero'}));
        }
        if (result.hits) comparison += row('回数', result.hits + '回 → ' + next.hits + '回');
        for (const [key, label] of parts) {
          const diff = next[key].map((n, i) => signed.format((Math.round(n * 100) - Math.round(result[key][i] * 100)) / 100));
          comparison += row(label + '（変更後）', range(next[key])) + row('差 (最小/最大)', diff.join(' / '));
        }
        snapshot = {version:1, job:currentJobId, skill:id, awake:!!skill.isAwake,
          element:magic?.attr, values, delta};
      }
      const caption = [1916,1877,2053,2076].includes(id) || result.incendiary ? '情報' : magic?.granted || magic?.onHit ? '付加効果' : '攻撃関連';
      if (magic?.ember || magic?.explosions) {
        const number = text => '<span class="dsi-repeat"><b>' + text + '</b></span>';
        const fire = '<span class="dsi-proc">の<span>火ダメージ</span></span>';
        const effect = magic.ember
          ? '秒毎' + number(result.perSecond.toLocaleString('ja-JP')) + fire + '（' + number('10秒') + '）'
          : number(range(result.explosion)) + fire + 'を' + number(result.hits + '回') + '受ける。';
        return '<div class="dsi-caption">〈攻撃関連〉<span>推定値・SLv' + values.level + '</span></div>' +
          '<div class="dsi-effect">' + effect + '</div>';
      }
      const onHit = magic?.onHit ? row('打撃時 ' + Math.floor((id === 769 ? 44.5 : 20) + values.level/2) + '%',
        range(result.magic) + '<span class="dsi-proc">の<span>火炎ダメージ</span>追加</span>') : '';
      return '<div class="dsi-caption">〈' + caption + '〉<span>表記ダメ</span><span>推定値・SLv' + values.level + '</span></div>' +
        (magic?.summon ? row(magic.summon, values.knowledge ? '知識 ' + values.knowledge.toLocaleString('ja-JP') : '未召喚') : '') +
        (clone ? row('分身（1秒ごと）', '攻撃力の' + clone.percent + '% × ' + clone.hits + '回') : '') +
        (kelbyFire(id) ? row('打撃周期', id === 1940 && ['ride','festival'].includes($('kelby-ride')?.value) ? '0.25秒' : '1.00秒') : '') +
        (id === 1845 ? row('感電', '10秒（100%）') : '') +
        (id === 1846 ? row('感電ダメージ', '＋100%') : '') +
        (result.incendiary ? damageLine('physical', range(result.incendiary)) + '<div class="dsi-caption">〈攻撃関連〉</div>' : '') +
        (phys ? damageLine('physical', result.physical ? range(result.physical) : '武器攻撃力を入力', result.physical && repeat) : '') +
        (id === 893 ? row('貫通確率', grindingPierce(values.level).toFixed(1) + '%（最大1回）') : '') +
        (id === 102 ? row('追加打撃', extra + '回') : '') +
        (onHit || (magic ? damageLine(magic.attr, result.magic ? range(result.magic) : '武器攻撃力を入力', result.magic && repeat, id) : '')) +
        (result.burnPerSecond != null ? row('炎ダメージ/秒', result.burnPerSecond.toLocaleString('ja-JP')) : '') +
        (result.secondMagic && extra > 0 ? row('追加打撃', extra + '回') : '') +
        (result.secondMagic ? damageLine(magic.second, range(result.secondMagic), repeat) : '') +
        (id === 244 ? row('攻撃回数', Math.min(45, Math.round(2 + 0.8*values.level))) : '') +
        (extra > 0 ? row(id === 462 ? 'ビット付着時の追加打撃' : '追加打撃', extra + '回') : '') +
        (phys && !skillFlat[id] && ![189,430,489,496,1845,1846,1856,1858,1859,1877,2053,2076].includes(id) ? row('物理倍率', '(' + (result.percent >= 0 ? '+' : '') + result.percent + '%)') : '');
    }

    
    box.onclick = ({target}) => {
      const action = target.dataset.previewAction;
      if (!action) return;
      const status = box.querySelector('[data-preview-status]');
      if (action === 'save' && !snapshot) {
        status.textContent = '入力値を確認してください。';
        return;
      }
      try {
        if (action === 'save') localStorage.setItem(previewKey, JSON.stringify(snapshot));
        else localStorage.removeItem(previewKey);
        status.textContent = action === 'save' ? 'このスキルの条件を保存しました。' : '保存した条件を削除しました。';
      } catch {
        status.textContent = 'ブラウザーの保存設定をご確認ください。';
      }
    };
    box.oninput = ({target}) => {
      if (spec?.bottle && target.matches('[data-bottle-attr]')) {
        displayOverrides.bottle = target.value;
        delete overrides.enhance;
        box.querySelector('[data-display-skill]').outerHTML = displayMarkup(box, skill);
        box.querySelector('[data-bottle-attr]').focus({preventScroll:true});
        return;
      }
      const key = target.dataset.displayInput;
      if (!key) return;
      if (key === 'delta') displayOverrides.delta = target.validity.valid ? target.valueAsNumber : NaN;
      else if (!target.validity.valid) overrides[key] = NaN;
      else if (target.value === '') delete overrides[key];
      else overrides[key] = target.valueAsNumber;
      box.querySelector('.dsi-values').innerHTML = output();
      const preview = box.querySelector('[data-preview-result]');
      if (preview) preview.innerHTML = comparison;
      const status = box.querySelector('[data-preview-status]');
      if (status) status.textContent = '';
    };
    const bottleSelect = spec?.bottle ? '<label class="dsi-row"><span class="dsi-key">ボトル属性</span><select class="sim-character-select" data-bottle-attr>' +
      ['', 'fire', 'water', 'earth'].map(attr => '<option value="' + attr + '"' +
        (attr === (displayOverrides.bottle || '') ? ' selected' : '') + '>' +
        (attr ? attrLabel(attr) : ammo ? '装備（' + attrLabel(ammo) + '）' : '指定なし（炎）') + '</option>').join('') +
      '</select></label>' : '';
    const open = box.querySelector?.('[data-display-skill="' + id + '"] details[open]');
    return '<div data-display-skill="' + id + '"><div class="dsi-values">' + output() +
      '</div><details' + (open ? ' open' : '') + '><summary>表記用の数値を調整</summary>' +
      '<div class="damage-input-table">' + bottleSelect + fields.map(([key, label, fallback]) =>
        '<label class="dsi-row"><span class="dsi-key">' + label +
        '</span><input type="number" step="1" min="' + (key === 'level' ? 1 : 0) +
        '" data-display-input="' + key + '" placeholder="' + fallback + '" value="' +
        (Number.isFinite(overrides[key]) ? overrides[key] : '') + '"></label>').join('') +
      '<label class="dsi-row"><span class="dsi-key">SLv補正の増減</span><input type="number" step="1" data-display-input="delta" value="' +
      (Number.isNaN(displayOverrides.delta) ? '' : displayOverrides.delta ?? 1) + '"></label></div>' +
      '<div data-preview-result aria-live="polite">' + comparison + '</div>' +
      '<div class="dsi-caption">スキル2027用<span>このブラウザーに1件</span></div>' +
      '<div><button type="button" class="sim-btn" data-preview-action="save">条件を保存・上書き</button> ' +
      '<button type="button" class="sim-btn" data-preview-action="clear">保存条件を削除</button></div>' +
      '<output role="status" data-preview-status></output></details></div>';
  }

  function renderSkillInfo(skill, levelRow) {
    const box = $('damage-skill-info');
    if (!box) return;
    box.oninput = null;
    box.onclick = null;
    if (!skill) {
      displayOverrides = null;
      box.innerHTML = '<div class="damage-empty">スキルを選択してください。</div>';
      return;
    }
    const iconHtml = skill.icon ? `<img class="dsi-icon" src="${esc(skill.icon)}" alt="">` : '';
    const awakeBadge = skill.isAwake && !/^[［\[][^\]］]*覚醒[\]］]/.test(skill.name) ? ' <span style="color:#ffd070; font-size:10px; border:1px solid #d99a2a; padding:0 4px; border-radius:2px;">覚醒</span>' : '';
    const lines = [
      `<div class="dsi-name">${iconHtml}<span>${esc(skill.name)}${awakeBadge}</span></div>`,
      displayMarkup(box, skill),
      `<div class="dsi-row"><span class="dsi-key">難易度</span><span class="dsi-val">${esc(String(skill.difficulty ?? '—'))}</span></div>`,
      `<div class="dsi-row"><span class="dsi-key">前提</span><span class="dsi-val">${esc(skill.prerequisites || 'なし')}</span></div>`,
      `<div class="dsi-row"><span class="dsi-key">パワーアップ</span><span class="dsi-val">${esc(skill.powerup || '—')}</span></div>`,
    ];
    const effectiveLv = readDamageSkillLevel() + equipmentSkillBonus(skill);
    if (skill.id === 2076) lines.push('<small>表記ダメはSLvで変わります。実ダメは1段あたり物理倍率＋' + chainHitPct + '%で計算します。</small>');
    const noWindLine = [1845,1846,1858].includes(skill.id);
    if (skill.id !== 798 && levelRow && (typeof levelRow.physDmgPct === 'number' || typeof levelRow.magicDmgMin === 'number')) {
      lines.push('<div class="dsi-caption">〈スキル表〉<span>Lv' + effectiveLv + '</span></div>');
    }
    if (levelRow && typeof levelRow.physDmgPct === 'number') {
      const pct = fmtSignedPercent(levelRow.physDmgPct);
      if (skill.id === 1856) lines.push('<div class="dsi-row"><span class="dsi-key">分身の攻撃倍率</span><span class="dsi-val">' + fmt(levelRow.physDmgPct) + '%</span></div>');
      else lines.push(damageLine('physical', pct));
    }
    if (skill.id !== 798 && !noWindLine && levelRow && typeof levelRow.magicDmgMin === 'number') {
      const element = targetAttribute(skill);
      const range = [fmt(levelRow.magicDmgMin)];
      if (Number.isFinite(levelRow.magicDmgMax) && levelRow.magicDmgMax !== levelRow.magicDmgMin) range.push(fmt(levelRow.magicDmgMax));
      lines.push(damageLine(element, range.join('～'), 1, skill.id));
      if (levelRow.secondRange) lines.push(damageLine(levelRow.secondAttr, levelRow.secondRange.map(v=>fmt(v)).join('～'), 1, skill.id));
    }
    const musketSpec = musketSpecForSkill(skill);
    if (musketSpec) {
      lines.push(`<div class="dsi-row"><span class="dsi-key">計算式</span><span class="dsi-val">武器攻撃力依存 火魔法</span></div>`);
    }
    if (levelRow && typeof levelRow.attackCount === 'number') {
      lines.push(`<div class="dsi-row"><span class="dsi-key">攻撃回数</span><span class="dsi-val">${fmt(levelRow.attackCount)}</span></div>`);
    }
    if (levelRow && typeof levelRow.activationRatePct === 'number') {
      lines.push(`<div class="dsi-row"><span class="dsi-key">発動確率</span><span class="dsi-val">${fmt(levelRow.activationRatePct)}%</span></div>`);
    }
    if (levelRow && typeof levelRow.consumeCp === 'number') {
      lines.push(`<div class="dsi-row"><span class="dsi-key">消費CP</span><span class="dsi-val">${fmt(skillCpCost(levelRow.consumeCp))}</span></div>`);
    }
    const standalone = standaloneRate(skill);
    if (standalone) {
      const { label, formula } = standalone;
      const rate = Math.min(formula.maxValue, formula.intercept + formula.perLevel * effectiveLv);
      const add = (key, value) => lines.push(`<div class="dsi-row"><span class="dsi-key">${esc(key)}</span><span class="dsi-val">${esc(value)}</span></div>`);
      if (skill.id === 189) {
        const hp = scrollSelfMaxHp;
        const valid = Number.isFinite(hp) && hp > 0;
        add('最大HP', valid ? fmt(hp) : '—');
        add('HP比例率', fmt(rate) + '%');
        add('発動時基礎値', valid ? fmt(hp * rate / 100) : '—');
      } else {
        add(label, fmt(rate) + '%');
        if (skill.id === 1204) {
          const magic = skill.damageRows.find(row => row.label === '魔法ダメ増加')?.formula?.value;
          if (magic) add('魔法ダメ増加', fmt(Math.min(magic.maxValue, magic.intercept + magic.perLevel * effectiveLv)) + '%');
        }
      }
    }
    const formulaLines = (specialOnly(skill.id) ? [] : skill.damageRows || []).map((row) => {
      if (skill.id === 798 && row.label.includes('闇ダメージ')) return '<tr><th>残り火（1秒）</th><td>75.6 + 3.5 × Lv</td></tr>';
      if (kelbyFire(skill.id) && row.label.includes('炎ダメージ')) return '<tr><th>炎ダメージ</th><td>' +
        (skill.id === 281 ? '72' : '492') + ' + 8.4 × Lv ± 25</td></tr>';
      if (noWindLine && row.label.includes('風')) return '';
      if ((noWindLine || skill.id === 1859) && row.label.includes('物理')) {
        const [constant, slope] = displayPhysical[skill.id];
        return `<tr><th>物理ダメージ</th><td>${constant/10} + ${slope/100} × Lv（小数点以下切り捨て）</td></tr>`;
      }
      if (skill.id === 1856 && row.label.includes('物理')) return '<tr><th>分身の攻撃倍率</th><td>187 + 3 × Lv（%）</td></tr>';
      if ([884,885,886].includes(skill.id) && row.label.includes('水ダメージ')) {
        const range = displayMagic[skill.id].range(effectiveLv);
        return `<tr><th>水ダメージ</th><td>${range.map(fmt).join('～')}</td></tr>`;
      }
      if (usesDisease(skill.id) && row.label === '◆水属性疾病ダメージ(%)') {
        const bonus = effectiveLv - 1;
        return `<tr><th>${esc(row.label)}</th><td>1段階あたり 200 + 5 × Lv = ${diseaseRate(bonus)}%</td></tr>`;
      }
      if (standalone && !row.formula) return '';
      const terms = Object.entries(row.formula || {}).map(([edge, formula]) => {
        const linear = `${formula.intercept} ${formula.perLevel < 0 ? '−' : '+'} ${Math.abs(formula.perLevel)} × Lv`;
        const expression = formula.maxValue != null ? `min(${formula.maxValue}, ${linear})` : linear;
        const inDomain = (formula.minLv == null || effectiveLv >= formula.minLv) && (formula.maxLv == null || effectiveLv <= formula.maxLv);
        const value = inDomain ? fmt(Math.min(formula.maxValue ?? Infinity, formula.intercept + formula.perLevel * effectiveLv)) : '表の確認範囲外';
        const suffix = formula.displayRounding ? '（表の表示丸め前）' : '';
        return `${({ min: '最小 ', max: '最大 ', value: '' })[edge] || ''}${expression} = ${value}${suffix}`;
      });
      if (!terms.length && row.status !== 'conditional') return '';
      return `<tr><th>${esc(row.label)}</th><td>${esc(terms.length ? terms.join(' / ') : row.points[0]?.text || '条件依存')}</td></tr>`;
    });
    if (standalone) {
      lines.push(`<details><summary>スキル表の数式（Lv${effectiveLv}）</summary><table><tbody>${formulaLines.join('')}</tbody></table></details>`);
    } else if (formulaLines.length) {
      lines.push(`<details><summary>スキル表の数式（Lv${effectiveLv}）</summary><p>Lvは装備補正込み。定数は増分0。追加・支援効果の式も表示します。総ダメージへの適用範囲は計算内訳を確認してください。</p><table><tbody>${formulaLines.join('')}</tbody></table></details>`);
    }
    if (!standalone && !specialOnly(skill.id) && !skill.hasPhysDmgPct && !skill.hasMagicDmgRange && !musketSpec &&
        !displayPhysical[skill.id] && !displayMagic[skill.id]) {
      lines.push(`<div class="dsi-row"><span class="dsi-key dsi-na">注意</span><span class="dsi-val dsi-na">物理/魔法どちらのダメ表記も持たないため計算対象外です。</span></div>`);
    }
    
    const editing = document?.activeElement?.closest?.('[data-display-skill="' + skill.id + '"]');
    if (editing && box.contains(editing) && document.activeElement.matches('[data-display-input]')) {
      const next = document.createElement('template');
      next.innerHTML = lines.join('');
      const panel = next.content.querySelector('[data-display-skill]');
      if (panel) {
        editing.querySelector('.dsi-values').innerHTML = panel.querySelector('.dsi-values').innerHTML;
        for (const input of editing.querySelectorAll('[data-display-input]')) {
          input.placeholder = panel.querySelector('[data-display-input="' + input.dataset.displayInput + '"]').placeholder;
        }
        while (editing.nextSibling) editing.nextSibling.remove();
        while (panel.nextSibling) box.append(panel.nextSibling);
        return;
      }
    }
    box.innerHTML = lines.join('');
  }

  
  const cannonShotIds = new Set([2048, 2049, 2050, 2051]);
  const cannonBarrelInput = 'dmg-in-cannonBarrelLv';
  const cannonAwakeningInput = 'dmg-in-cannonAwakening';
  const cannonAmmoInputs = ['dmg-in-cannonAntiTankLv', 'dmg-in-cannonBarbedLv', 'dmg-in-cannonChainLv'];
  const cannonInputs = [cannonBarrelInput, cannonAwakeningInput, ...cannonAmmoInputs];
  const siegeCooldownReduction = new Map([[2084, 0.40], [2083, 0.50], [2082, 0.30]]);
  const siegeInputDefaults = {
    'dmg-in-siegeTargets': '1',
    'dmg-in-siegeStay': '3',
    'dmg-in-siegeCp': '',
    'dmg-in-siegeRefill': '0',
    'dmg-in-siegeRefillEvery': '0',
  };

  function cannonLevel(id) {
    const level = Number($(id)?.value);
    return Number.isSafeInteger(level) && level > 0 ? level : 0;
  }

  function barrelAttackPct(jobId) {
    return Number(jobId) === 25 ? cannonLevel(cannonBarrelInput) * 5 : 0;
  }

  function readCannonAmmo(skill) {
    const applies = currentJobId === 25 && cannonShotIds.has(skill?.id);
    $('damage-cannon-effects').hidden = currentJobId !== 25 || currentMode === 'magic';
    $('damage-cannon-ammo').hidden = !applies;
    const levels = applies ? cannonAmmoInputs.map(cannonLevel) : [];
    const activeCount = levels.filter(level => level > 0).length;
    const overLimit = activeCount > 2;
    $('damage-cannon-ammo-error-row').hidden = !overLimit;
    $('damage-cannon-ammo-error').textContent = overLimit ? '砲弾強化は2種までです。' : '';
    if (!applies || overLimit) return null;

    const [antiTankLv, barbedLv, chainLv] = levels;
    const triggers = skill.id === 2050 ? 2 : 1;
    return {
      shellMasteryPct: activeCount > 0 && $(cannonAwakeningInput).value === '2073' ? 400 : 0,
      defenseIgnorePct: antiTankLv ? Math.min(15, (99 + antiTankLv) / 10) : 0,
      limitBreakPct: antiTankLv ? 5 : 0,
      bleed: barbedLv ? { damagePct: Math.min(50, (99 + barbedLv) / 5), durationSec: 10 } : null,
      chain: chainLv ? { damagePct: chainHitPct, rangeM: 3, maxTargets: 2, hitsPerTarget: 2 * triggers } : null,
    };
  }

  function resetCannonInputs() {
    for (const id of cannonInputs) $(id).value = 0;
    for (const [id, value] of Object.entries(siegeInputDefaults)) $(id).value = value;
  }

  function resetRanzanDistance() {
    const input = $('dmg-in-ranzanDistance');
    input.value = input.defaultValue;
  }

  function resetScrollInputs() {
    for (const id of Object.keys(scrollInputRows)) {
      const input = $(id);
      input.value = input.defaultValue;
    }
  }

  function scrollHitEffect(id, component, { enemyHpPct, enemyMaxHp, selfAttack, selfMaxHp, angerPct, consumeCp }) {
    if (id === 'junkan') {
      const onProc = Number.isFinite(consumeCp) ? Math.max(0, consumeCp) / 2 : null;
      return { onProc, expected: onProc == null ? null : onProc * 0.4 };
    }
    if (id === 'ikari') {
      return { onProc: selfMaxHp, expected: angerPct == null ? null : selfMaxHp * clamp01(angerPct / 100) };
    }

    const { normal, crit, double, strong, inputs, attackCount } = component;
    const pStrong = clamp01((inputs.strongRate || 0) / 100);
    const pCrit = crit == null ? 0 : clamp01((inputs.critRate || 0) / 100) * (1 - pStrong);
    const pDouble = double == null ? 0 : pCrit * clamp01((inputs.doubleCritRate || 0) / 100);
    const criticalDamage = crit * (pCrit - pDouble) + double * pDouble;
    if (id === 'yuumou' || id === 'sen') {
      if (enemyHpPct == null) return { onProc: null, expected: null };
      if (enemyHpPct < 70) return { onProc: 0, expected: 0 };
      const landedDamage = (1 - pCrit - pStrong) * normal + criticalDamage + pStrong * strong;
      const onProc = landedDamage / attackCount * 0.3 / (inputs.paired?.autoBravery ? 1.3 : 1);
      return { onProc, expected: onProc };
    }
    if (pCrit === 0) return { onProc: null, expected: 0 };
    const onProc = id === 'junsui'
      ? (enemyMaxHp == null || selfAttack == null ? null : Math.min(enemyMaxHp * 0.1, selfAttack * 1.5))
      : criticalDamage / pCrit / attackCount * 0.1;
    const triggerRate = id === 'yuuki' ? 0.6 : 0.4;
    return { onProc, expected: onProc == null ? null : onProc * pCrit * triggerRate };
  }

  function scrollOgreEffect(base, buffed) {
    const expected = base + (buffed - base) * 0.15;
    return [{ onProc: buffed, expected }, { onProc: buffed * 2, expected: expected * 2 }];
  }

  function renderScrollEffects(r) {
    const panel = $('damage-scroll-effects');
    if (!panel) return;
    if (!r || !activeScrollEffects.size || !$('damage-auto-sync')?.checked) {
      panel.hidden = true;
      return;
    }
    const effects = activeScrollEffects;
    const physical = r?.physical ?? (r?.mode === 'phys' ? r : null);
    const magic = r?.wind ?? (r?.mode === 'magic' ? r : null);
    const bravery = effects.has('yuumou') || effects.has('sen');
    const purity = effects.has('junsui') && physical;
    const anger = effects.has('ikari');
    const fields = [bravery, purity, purity, anger];
    const rows = [];
    let invalid = false;
    const values = Object.entries(scrollInputRows).map(([inputId, rowId], index) => {
      const row = $(rowId);
      row.hidden = !fields[index];
      if (row.hidden) return null;
      const input = $(inputId);
      if (!input.validity.valid) {
        invalid = true;
        return null;
      }
      return input.value === '' ? null : input.valueAsNumber;
    });
    const [enemyHpPct, enemyMaxHp, selfAttack, angerPct] = values;
    const conditions = { enemyHpPct, enemyMaxHp, selfAttack, angerPct, selfMaxHp: scrollSelfMaxHp, consumeCp: skillCpCost(r?.lvRow?.consumeCp) };
    const add = (label, { onProc, expected }) => rows.push([label, onProc, expected]);
    if (lastEquipped.fixedFireDamage) add('火属性の固定ダメージ', {onProc:lastEquipped.fixedFireDamage});
    if (lastEquipped.skillCpReduction && r.lvRow?.consumeCp > 0) {
      const delta = r.lvRow.consumeCp - conditions.consumeCp;
      add(delta < 0 ? '消費CP増加量（1使用）' : '消費CP減少量（1使用）',{onProc:Math.abs(delta)});
    }
    for (const [id, name] of effects) {
      if (id === 'ikkakujuu_no_shippo' && magic?.unicornExpected != null) {
        const [one,two] = scrollOgreEffect(magic.expected,magic.unicornExpected);
        add(name+' 次の各1回',one);
        add(name+' 次の2回合計',two);
      }
      if (id === 'honnou') add(name+' 致命打時のシールド',{onProc:scrollSelfMaxHp * 0.1});
      if (id === 'yokubou') add(name+' 被ダメージ減少（%）',{onProc:10,expected:5});
      if (['familia_no_houon','hanten','sora'].includes(id)) {
        const familia = id === 'familia_no_houon';
        add(name+' 討伐時の自身のHP回復量',{onProc:scrollSelfMaxHp * (familia ? 7 : 10) / 100});
        add(name+' 討伐時の同伴者HP回復（%）',{onProc:familia ? 7 : 10});
        add(name+' 討伐後5分の同伴者物理・魔法攻撃力（%）',{onProc:familia ? 20 : 40});
      }
      if (id === 'junkan') add(`${name} CP獲得（1使用）`, scrollHitEffect(id, null, conditions));
      if (id === 'ikari') add(`${name} 追撃（発動率指定）`, scrollHitEffect(id, null, conditions));
      if (id === 'oga_no_soudou' && physical) {
        const { inputs, skillPct, attackCount, transFinalMultiplier = 1 } = physical;
        const buffed = { ...inputs, physDmgPct: inputs.physDmgPct + 100, critRate: physical.crit == null ? 0 : 100 };
        const pStrong = clamp01(buffed.strongRate / 100);
        const pCrit = clamp01(buffed.critRate / 100) * (1 - pStrong);
        const pDouble = pCrit * clamp01(buffed.doubleCritRate / 100);
        const damage = type => physDamageFor(type, buffed, skillPct, attackCount) * transFinalMultiplier;
        const expected = (1 - pStrong - pCrit) * damage('normal') + (pCrit - pDouble) * damage('crit')
          + pDouble * damage('double') + pStrong * damage('strong');
        const [one, two] = scrollOgreEffect(physical.expected, expected);
        add(`${name} 次の各1回`, one);
        add(`${name} 次の2回合計`, two);
      }
      for (const [part, component] of [['物理', physical], ['魔法', magic]]) {
        const drainsHp = id === 'rei' || id === 'yuuki';
        const relevant = id === 'yuumou' || id === 'sen' || drainsHp || (id === 'junsui' && part === '物理');
        const attackCount = component?.attackCount ?? r.attackCount ?? (component?.singleHit || component?.inputs?.paired ? 1 : null);
        if (!relevant || !component || !(attackCount > 0) || r.musketSpec) continue;
        const label = drainsHp ? 'HP吸収' : component.inputs?.paired?.autoBravery ? '追撃・合算済み' : '追撃';
        add(`${name} ${label}（${part}1打）`, scrollHitEffect(id, { ...component, attackCount }, conditions));
      }
    }
    panel.hidden = rows.length === 0;
    const error = $('damage-scroll-error');
    error.hidden = !invalid;
    const errorText = invalid ? '図案書の入力範囲を確認してください。' : '';
    if (error.textContent !== errorText) error.textContent = errorText;
    const table = $('damage-scroll-results');
    const content = rows.map(([label, onProc, expected]) => `<tr><th scope="row">${esc(label)}</th><td>${onProc == null ? '—' : fmt(onProc)}</td><td>${expected == null ? '—' : fmt(expected)}</td></tr>`).join('');
    if (table.innerHTML !== content) table.innerHTML = content;
  }

  function excludesGrace(skill) {
    return /^(バインドブレイズ|ポイズンガス|モータルクラウド)$/.test(skill?.name);
  }

  function readPhysInputs() {
    const num = (id) => Number($(id)?.value || 0) || 0;
    const ignore = $('damage-auto-sync')?.checked
      ? Math.max(0, Math.min(100, Number(lastEquipped?.targetFinalDefenseIgnorePercent) || 0)) : 0;
    return {
      weaponMin: num('dmg-in-weaponMin'),
      weaponMax: num('dmg-in-weaponMax'),
      nonWeapon: num('dmg-in-nonWeapon'),
      str: num('dmg-in-str'),
      physDmgPct: num('dmg-in-physDmgPct'),
      vsTypePct: num('dmg-in-vsTypePct'),
      finalAtkPct: num('dmg-in-finalAtkPct'),
      finalPhysPct: num('dmg-in-finalPhysPct'),
      bloodFieldDmg: num('dmg-in-bloodFieldDmg'),
      critRate: num('dmg-in-critRate'),
      critDmg: num('dmg-in-critDmg'),
      doubleCritRate: num('dmg-in-doubleCritRate'),
      strongRate: num('dmg-in-strongRate'),
      doubleCritDmg: num('dmg-in-doubleCritDmg'),
      strongDmg: num('dmg-in-strongDmg'),
      strongCapAmplify: num('dmg-in-strongCapAmplify'),
      limitBreakPct: num('dmg-in-limitBreakPct'),
      limitBreakFlat: num('dmg-in-limitBreakFlat'),
      physCapBase: num('dmg-in-physCapBase'),
      attackSpd: num('dmg-in-attackSpd'),
      skillCdReduce: num('dmg-in-skillCdReduce'),
      mobDef: num('dmg-in-mobDef') * (1 - ignore / 100) * Math.min(
        initialStatus || excludesGrace(getSelectedSkill()) ? 1 : lastEquipped?.graceDefense ?? 1,
        Math.max(0, 1 - Math.max(activeStatus?.def || 0, activeStatus?.armor || 0) / 100)),
      mobCut: num('dmg-in-mobCut'),
    };
  }

  function effectiveSkillCooldown(cooldownSec, reductionPercent, fixedReductionSec = 0) {
    const base = Math.max(0, Number(cooldownSec) || 0);
    const percentMultiplier = 1 - clamp01(reductionPercent / 100);
    if (!fixedReductionSec) return base * percentMultiplier;
    return Math.min(base * percentMultiplier, Math.max(0, base - fixedReductionSec));
  }

  function physicalTiming(skill, lvRow, inputs, attackCount) {
    const attackIntervalSec = Math.max(0.001, 1 / Math.max(0, 1 + inputs.attackSpd / 100));
    const cooldownSec = Math.max(0, Number(lvRow.cooldownSec) || 0);
    const effectiveCooldownSec = effectiveSkillCooldown(cooldownSec, inputs.skillCdReduce, inputs.fixedCooldownReductionSec);
    const sequence = skill.id === 783 ? 2 : skill.id === 1856 ? attackCount : 0;
    const durationSec = sequence || (skill.zone?.durationSec ?? skill.durationSec);
    const hitIntervalSec = skill.id === 1856 ? 1 : skill.hitIntervalSec;
    const { activationLockSec = 0, allowsOverlap } = skill;
    const bitCycle = skill.id === 464 ? 2 : skill.id === 1191 ? 1 : 0;
    const activationIntervalSec = Math.max(attackIntervalSec, effectiveCooldownSec, activationLockSec, bitCycle,
      sequence, skill.id === 1292 || skill.id === 1293 ? 0.3 : 0,
      allowsOverlap === false ? (durationSec ?? 0) : 0);
    
    const overlapUnresolved = allowsOverlap == null && durationSec - activationIntervalSec > 1e-9;
    return {
      attackIntervalSec, cooldownSec, effectiveCooldownSec, activationLockSec,
      durationSec, hitIntervalSec, allowsOverlap, activationIntervalSec,
      castsPerSecond: 1 / activationIntervalSec, overlapUnresolved,
    };
  }

  function physicalRotation(skills, durationSec, { initialCp, refillCp, refillIntervalSec }) {
    const epsilon = 1e-9;
    const state = skills.map(skill => ({ ...skill, readyAt: 0, activeUntil: 0, casts: 0, occupiedSec: 0 }));
    const canRefill = Number.isFinite(initialCp) && refillCp > 0 && refillIntervalSec >= 0.1;
    let refillCount = 0;
    let nextRefill = canRefill ? refillIntervalSec : Infinity;
    let cp = initialCp;
    let spentCp = 0;
    let gainedCp = 0;
    let time = 0;
    let actionReadyAt = 0;
    let cpShortage = false;
    while (time < durationSec - epsilon) {
      if (nextRefill <= time + epsilon) {
        cp += refillCp;
        refillCount++;
        nextRefill = (refillCount + 1) * refillIntervalSec;
      }
      const ready = entry => entry.readyAt <= time + epsilon && entry.activeUntil <= time + epsilon;
      const affordable = entry => entry.consumeCp <= cp + epsilon;
      if (actionReadyAt <= time + epsilon) {
        cpShortage ||= state.some(entry => ready(entry) && !affordable(entry));
        const cast = state.find(entry => ready(entry) && affordable(entry));
        if (cast) {
          cast.casts++;
          cast.occupiedSec += Math.min(cast.staySec ?? 0, durationSec - time);
          cp = Math.max(0, cp - cast.consumeCp) + cast.gainCp;
          spentCp += cast.consumeCp;
          gainedCp += cast.gainCp;
          cast.readyAt = time + cast.timing.effectiveCooldownSec;
          const duration = cast.timing.durationSec ?? 0;
          if (cast.timing.allowsOverlap === false) cast.activeUntil = time + duration;
          actionReadyAt = time + Math.max(cast.timing.attackIntervalSec, cast.timing.activationLockSec);
          if (cast.triggersReduction) {
            for (const other of state) {
              if (other !== cast && other.readyAt > time + epsilon) {
                other.readyAt = time + (other.readyAt - time) * (1 - other.remainingCtReduction);
              }
            }
          }
        }
      }
      let next = nextRefill;
      for (const entry of state) {
        if (affordable(entry)) next = Math.min(next, Math.max(actionReadyAt, entry.readyAt, entry.activeUntil));
      }
      time = next;
    }
    return { durationSec, skills: state, spentCp, gainedCp, refillCount, cp, cpShortage };
  }

  function siegeRotation(effectiveLv, inputs, expectedFor, dragonTalonPct) {
    const targets = Math.max(1, Math.min(6, Math.floor(Number($('dmg-in-siegeTargets').value) || 0)));
    const staySec = Math.max(0, Math.min(3, Number($('dmg-in-siegeStay').value) || 0));
    const start = $('dmg-in-siegeCp').value.trim();
    const cp = {
      initialCp: start === '' ? Infinity : Math.max(0, Number(start) || 0),
      refillCp: Math.max(0, Number($('dmg-in-siegeRefill').value) || 0),
      refillIntervalSec: Math.max(0, Number($('dmg-in-siegeRefillEvery').value) || 0),
    };
    const skills = [];
    for (const [id, reduction] of siegeCooldownReduction) {
      const skill = skillDb.awake?.skills.find(entry => entry.id === id);
      const row = skill && interpolateAtLv(skill, effectiveLv);
      if (!Number.isFinite(row?.physDmgPct) || !Number.isFinite(row.consumeCp) || !Number.isFinite(row.gainCp)) return null;
      const timing = physicalTiming(skill, row, inputs);
      const hits = effectiveSkillAttackCount(skill, row, inputs.attackSpd);
      const damage = (type, pct = row.physDmgPct, count = hits) => physDamageFor(type, inputs, pct, count);
      const mainExpected = expectedFor(damage('normal'), damage('crit'), damage('double'), damage('strong'));
      const wave = skill.shockwave;
      const waveTargets = wave ? Math.min(targets, wave.maxTargets) : 0;
      let waveExpected = 0;
      if (wave) {
        const pct = wave.physDmgPct.intercept + wave.physDmgPct.perLevel * Math.max(skill.levelKeys[0], Math.round(effectiveLv));
        waveExpected = expectedFor(damage('normal', pct, 1), damage('crit', pct, 1),
          damage('double', pct, 1), damage('strong', pct, 1)) * waveTargets;
      }
      skills.push({
        id, name: skill.name, timing, consumeCp: skillCpCost(row.consumeCp), gainCp: row.gainCp,
        remainingCtReduction: dragonTalonPct ? reduction : 0, triggersReduction: dragonTalonPct > 0,
        mainHits: skill.zone ? null : (hits ?? 1), mainExpected, waveTargets, waveExpected,
        staySec: skill.zone ? staySec : 0,
        reachesCap: physicalAttackBeforeCap(inputs, row.physDmgPct) >= physicalCap(inputs),
      });
    }
    return [10, 60].map(seconds => physicalRotation(skills, seconds, cp));
  }

  let currentCpAuto = seed?.currentCpAuto ?? true;
  let weakenAuto = seed?.weakenAuto ?? true;

  function syncElementWeaken(skill) {
    if (!lastEquipped || !weakenAuto || !$('damage-auto-sync')?.checked || !skill) return;
    const attr = targetAttribute(skill);
    if (usesMixedDamage(skill) || !attr) {
      setIfAuto('dmg-in-mEnemyWeaken', 0);
      return;
    }
    setIfAuto('dmg-in-mEnemyWeaken', splitWeakening(lastEquipped, capitalize(attr)).total);
  }

  function readMagicInputs() {
    const num = (id) => Number($(id)?.value || 0) || 0;
    const capBonus = $('damage-auto-sync')?.checked ? (Number(lastEquipped?.magicDamageCapFlat) || 0) : 0;
    return {
      weaponMin:     num('dmg-in-mWeaponMin'),
      weaponMax:     num('dmg-in-mWeaponMax'),
      weaponDmgPct:  num('dmg-in-mWeaponDamagePct'),
      atkApplyPct:   num('dmg-in-mAtkApplyPct'),
      mainHits:      num('dmg-in-mMainHits'),
      extraHits:     num('dmg-in-mExtraHits'),
      extraScalePct: num('dmg-in-mExtraScalePct'),
      bulletCount:   num('dmg-in-mBulletCount'),
      musketDpsMode: $('dmg-in-mMusketDpsMode')?.value || 'action',
      int:           num('dmg-in-mInt'),
      charisma:      Number($('dmg-in-mCharisma')?.value),
      accuracy:      Number($('dmg-in-mAccuracy')?.value),
      evasion:       Number($('dmg-in-mEvasion')?.value),
      currentCp:     Number($(supplies?.active('heart') ? 'dmg-in-mMaxCp' : 'dmg-in-mCurrentCp')?.value),
      maxCp:         Number($('dmg-in-mMaxCp')?.value),
      thirstMax:     Number($('dmg-in-mThirst')?.value),
      magicDmgPct:   num('dmg-in-mDmgPct'),
      alchemyLv:     num('dmg-in-mAlchemy'),
      stoneStatue:   num('dmg-in-mStoneStatue'),
      mysticWater:   supplies?.mysticWater(num('dmg-in-mMysticWater')) ?? num('dmg-in-mMysticWater'),
      bladeOil:      supplies?.bladeOil(num('dmg-in-mBladeOil')) ?? num('dmg-in-mBladeOil'),
      enemyResist:   num('dmg-in-mEnemyResist'),
      enemyWeaken:   num('dmg-in-mEnemyWeaken'),
      finalDmg:      num('dmg-in-mFinalDmg'),
      bloodFieldDmg: num('dmg-in-mBloodFieldDmg'),
      mobCut:        num('dmg-in-mMobCut'),
      critRate:      num('dmg-in-mCritRate'),
      critDmg:       num('dmg-in-mCritDmg'),
      strongRate:    num('dmg-in-mStrongRate'),
      strongDmg:     num('dmg-in-mStrongDmg'),
      limitPct:      num('dmg-in-mLimitPct'),
      limitFlat:     num('dmg-in-mLimitFlat'),
      capBase:       (num('dmg-in-mCapBase') || 20000) + capBonus,
      attackSpd:     num('dmg-in-mAttackSpd'),
      dmgMode:       $('dmg-in-mDmgMode')?.value || 'max',
    };
  }

  
  
  const damageModels = {
    '2005-2026': { physical: currentPhysicalDamage, magic: currentMagicDamage },
    '2027-': { physical: currentPhysicalDamage, magic: currentMagicDamage },
  };
  let model = '2005-2026';
  function setModel(value) {
    model = value === '2027-' ? value : '2005-2026';
  }
  function physDamageFor(hitType, inputs, skillPctTotal, attackCount) {
    return damageModels[model].physical(hitType, inputs, skillPctTotal, attackCount);
  }
  function magicDamageFor(hitType, inputs, skillDmgValue, attackCount) {
    const amount = damageModels[model].magic(hitType, inputs, skillDmgValue, attackCount);
    return inputs.tickSeconds ? Math.floor(amount) : amount;
  }

  function currentPhysicalDamage(hitType, inputs, skillPctTotal, attackCount) {
    let base = physicalCapStep(inputs, skillPctTotal).applied;
    if (hitType === 'crit') base *= 2 * (1 + inputs.critDmg / 100);
    else if (hitType === 'double') {
      base *= 4;
      base *= (1 + inputs.doubleCritDmg / 100);
    } else if (hitType === 'strong') {
      base *= 3;
      base *= (1 + inputs.strongDmg / 100);
    }
    base *= physicalFinalMultiplier(inputs, hitType);

    base *= (1 + (inputs.bloodFieldDmg || 0) / 100);
    base *= Math.max(0, 1 - (inputs.mobCut || 0) / 100);
    if (attackCount && attackCount > 1) base *= attackCount;
    return base;
  }

  function physicalCapStep(inputs, skillPctTotal) {
    const before = physicalAttackBeforeCap(inputs, skillPctTotal);
    const applied = Math.min(before, physicalCap(inputs));
    return { before, applied, overflow: before - applied };
  }

  function physicalFinalMultiplier(inputs, hitType) {
    return 1 + (inputs.finalPhysPct + (hitType === 'strong' ? inputs.strongCapAmplify : 0)) / 100;
  }

  function physicalCapRows({ inputs, skillPct }) {
    const step = physicalCapStep(inputs, skillPct);
    return [
      ['物理上限適用前 → 適用後（1段）', fmtInt(step.before) + ' → ' + fmtInt(step.applied)],
      ['物理上限で切り捨てた分（1段）', fmtInt(step.overflow)],
      ['強打時の最終物理ダメ倍率', physicalFinalMultiplier(inputs, 'strong').toFixed(3) + ' 倍'
        + '（最終物理 ' + fmtSignedPercent(inputs.finalPhysPct) + '、強打専用 ' + fmtSignedPercent(inputs.strongCapAmplify) + '）'],
    ];
  }

  function physicalAttackBase(inputs, skillPctTotal) {
    const weapon = (inputs.weaponMax || inputs.weaponMin || 0);
    const strMul = 1 + (inputs.str / 200);
    const skillMul = (100 + skillPctTotal + inputs.physDmgPct) / 100;
    return (1 + weapon) * strMul * skillMul + inputs.nonWeapon * strMul;
  }

  function singleWindDance(inputs, dance) {
    if (dance?.trigger !== 'onHit' || !(dance.tickIntervalSec > 0 && dance.durationSec > 0)) return null;
    const basicAttack = Math.max(0, physicalAttackBase(inputs, 0));
    const perTick = basicAttack * 0.5;
    const ticks = Math.floor(dance.durationSec / dance.tickIntervalSec);
    return { basicAttack, perTick, ticks, total: perTick * ticks };
  }

  function physicalAttackBeforeCap(inputs, skillPctTotal) {
    const attack = inputs.clonePercent == null ? physicalAttackBase(inputs, skillPctTotal)
      : physicalAttackBase(inputs, 0) * inputs.clonePercent / 100;
    let base = Math.max(0, attack - inputs.mobDef);
    base *= (1 + inputs.finalAtkPct / 100);
    base *= (1 + Math.min(inputs.vsTypePct, 300) / 100);
    return base * (1 + inputs.limitBreakPct / 100);
  }

  function physicalCap(inputs) {
    return (inputs.physCapBase || 20000) + (inputs.limitBreakFlat || 0) + (inputs.graceCap || 0);
  }

  function magicHitMultiplier(hitType, inputs) {
    if (hitType === 'crit') return 2 * (1 + inputs.critDmg / 100);
    if (hitType === 'strong' && inputs.paired) return 4 + inputs.strongDmg / 100;
    if (hitType === 'strong') return 4 * (1 + inputs.strongDmg / 100);
    return 1;
  }

  function passPercent(resist, weaken, floor) {
    return Math.max(0, 100 - Math.max(floor ?? -Infinity, resist - weaken));
  }

  function currentMagicDamage(hitType, inputs, skillDmgValue, attackCount) {
    const intB = inputs.intBonus ?? calcIntBonus(inputs.int);
    let base = skillDmgValue * (1 + intB * (inputs.int / 200));
    base *= (100 + inputs.magicDmgPct + inputs.alchemyLv * 2 + inputs.stoneStatue + inputs.mysticWater + inputs.bladeOil) / 100;
    base *= passPercent(inputs.enemyResist, inputs.enemyWeaken, inputs.resistFloor) / 100;
    if (inputs.secondElement) {
      const second = inputs.secondElement;
      const enhance = inputs.magicDmgPct + second.enhanceDelta + inputs.alchemyLv * 2
        + inputs.stoneStatue + inputs.mysticWater + inputs.bladeOil;
      base += second.base * (1 + intB * (inputs.int / 200)) * (100 + enhance) / 100
        * passPercent(second.resist, second.weaken, inputs.resistFloor) / 100;
    }
    base *= (1 + inputs.finalDmg / 100);
    base *= Math.max(0, 1 - inputs.mobCut / 100);
    if (inputs.flareRate != null) base *= inputs.flareRate / 100;
    if (inputs.diseaseStacks) base *= 1 + 2.5 * inputs.diseaseStacks;
    if (inputs.paired) {
      const {before, after, extra, total} = inputs.paired;
      const main = magicLimit(base * before * magicHitMultiplier(hitType, inputs), inputs) * after;
      base = (main + magicLimit(main * extra, inputs)) * total;
    } else {
    if (hitType === 'crit') base *= magicHitMultiplier(hitType, inputs);
      base = magicLimit(base, inputs);
      if (hitType === 'strong') base *= magicHitMultiplier(hitType, inputs);
    }
    base *= (1 + (inputs.bloodFieldDmg || 0) / 100);
    if (attackCount && attackCount > 1) base *= attackCount;
    return base;
  }

  function magicLimit(base, inputs) {
    const cap = inputs.capBase || 20000;
    const rate = (inputs.limitPct || 0) / 100;
    const raisedCap = cap + inputs.limitFlat;
    if (base > raisedCap) {
      base = rate > 1
        ? raisedCap + (base - raisedCap) * rate
        : Math.min(base, raisedCap + (base - cap) * rate);
    }
    return base;
  }

  function musketReloadSeconds(attackSpd) {
    const applied = Math.max(0, Math.min(Number(attackSpd) || 0, 500));
    return Math.max(1.5, 3 - 0.3 * (applied / 100));
  }

  function selectedWeaponMagicDamage(inputs) {
    const min = Number(inputs.weaponMin) || 0;
    const max = Number(inputs.weaponMax) || 0;
    return inputs.dmgMode === 'min' ? min : inputs.dmgMode === 'avg' ? (min + max) / 2 : max;
  }

  function musketWeaponMagicFor(hitType, inputs) {
    const weapon = selectedWeaponMagicDamage(inputs);
    const baseSkill = weapon * ((inputs.atkApplyPct || 0) / 100) * (1 + (inputs.weaponDmgPct || 0) / 100);
    const mainHits = Math.max(0, Number(inputs.mainHits) || 0);
    const extraHits = Math.max(0, Number(inputs.extraHits) || 0);
    const extraScale = Math.max(0, Number(inputs.extraScalePct) || 0) / 100;
    const main = mainHits > 0 ? magicDamageFor(hitType, inputs, baseSkill, mainHits) : 0;
    const extra = extraHits > 0 ? magicDamageFor(hitType, inputs, baseSkill * extraScale, extraHits) : 0;
    return main + extra;
  }

  function syncMusketWeaponMagicDefaults(skill, effectiveLv, force) {
    const spec = musketSpecForSkill(skill);
    if (!spec) return;
    const defaults = {
      'dmg-in-mAtkApplyPct': Math.max(0, interpolateAtLv(skill, effectiveLv)?.weaponMagicPct ?? (spec.baseRate + spec.ratePerLv * effectiveLv)),
      'dmg-in-mMainHits': spec.mainHits,
      'dmg-in-mExtraHits': spec.extraHits,
      'dmg-in-mExtraScalePct': spec.extraScalePct,
      'dmg-in-mBulletCount': spec.bulletCount,
      'dmg-in-mMusketDpsMode': spec.dpsMode,
    };
    for (const [id, value] of Object.entries(defaults)) {
      const node = $(id);
      if (!node) continue;
      if (force || node.classList.contains('is-auto') || node.value === '' || Number(node.value) === 0) {
        node.value = (typeof value === 'number')
          ? String(Math.round(Number(value) * 1000) / 1000)
          : String(value);
        node.classList.add('is-auto');
      }
    }
  }

  function mixedWindEnhance() {
    return Math.min(Number($('dmg-in-mWindEnhance')?.value) || 0, 400 + (Number(lastEquipped?.attrWindCapBonus) || 0));
  }

  function periodicInput(id, fallback = 0, max = 999, integer = true) {
    const field = $(id);
    const n = field?.value?.toString().trim() ? Number(field.value) : fallback;
    if (field?.validity?.badInput || !Number.isFinite(n) || n < 0 || n > max || (integer && !Number.isInteger(n))) {
      throw new RangeError('継続ダメージの入力値を確認してください。');
    }
    return n;
  }
  const iceFields = ['Skill','Earth','Water','Common'].map(key=>'dmg-in-mIce'+key);
  const pairedFields = ['mPreLimit','mPostLimit','mExtraRate','mAfterSum'].map(key=>'dmg-in-'+key);
  const linkFields = ['Mode','Frost','Area','Stage','Interval','Wind','Weak'].map(k=>'dmg-in-link'+k);
  const linkValue = key => $('dmg-in-link'+key)?.value;
  function linkAvailable(skill) {
    return model === '2027-' && currentJobId === waterAwakening.job && waterAwakening.skills.includes(skill?.id);
  }
  function linkEnabled(skill) {
    return linkAvailable(skill) && ['field','passive'].includes(linkValue('Mode'));
  }
  function syncLinkControls(skill) {
    const box = $('skill-links');
    if (!box || seed) return;
    box.hidden = !linkAvailable(skill);
    $('link-controls').hidden = !linkEnabled(skill);
    const wind = linkValue('Area') !== 'off' && !$('damage-auto-sync')?.checked;
    $('link-wind-enhance').hidden = $('link-wind-weaken').hidden = !wind;
  }

  function waterLinks(skill, magic, level) {
    const input = magic.inputs;
    const auto = $('damage-auto-sync')?.checked;
    const field = linkValue('Mode') === 'field';
    const area = linkValue('Area') !== 'off';
    const optional = (key, fallback) => {
      const node = $('dmg-in-link'+key);
      if (!node.validity.valid) throw new RangeError(key === 'Interval'
        ? '発動間隔には0.001秒以上の数値を入力してください。' : '風強化と風弱化には0以上の数値を入力してください。');
      return node.value === '' ? fallback : node.valueAsNumber;
    };
    const interval = optional('Interval', 1 / (1 + input.attackSpd / 100));
    const grace = lastEquipped?.grace;
    const shockRate = Math.max(linkValue('Area') === 'active' ? 10 : 0, activeStatus?.shock || 0,
      !initialStatus && grace?.id === 4 && grace.hit && !grace.excluded && !excludesGrace(skill) ? 10 : 0) / 100;
    const parts = waterAwakening.parts({
      field, frost:linkValue('Frost') === '1', area, shockRate, level,
      stage:Number(linkValue('Stage')) / 100,
    });
    const attributes = {};
    function element(attr) {
      if (attributes[attr]) return attributes[attr];
      const key = capitalize(attr);
      let enhance = Number(lastEquipped?.['attr'+key]) || 0;
      let weaken = auto && weakenAuto && lastEquipped ? splitWeakening(lastEquipped,key).total : input.enemyWeaken;
      if (!auto) {
        if (attr === 'wind') {
          enhance = optional('Wind',enhance);
          weaken = optional('Weak',weaken);
        } else {
          const raw = $('dmg-in-mIce'+key).value;
          if (raw !== '') enhance = Number(raw);
        }
        enhance += Number($('dmg-in-mIceCommon').value);
      }
      const reduction = activeStatus?.resByAttr?.[attr] ?? activeStatus?.res ?? 0;
      const resist = !manualResist && target?.resist?.[attr] != null
        ? Number(target.resist[attr]) - reduction : input.enemyResist;
      return attributes[attr] = { enhance, resist, weaken };
    }
    const pStrong = clamp01(input.strongRate / 100);
    const pCrit = clamp01(input.critRate / 100) * (1 - pStrong);
    const mean = (normal,crit,strong) =>
      ((1-pStrong-pCrit)*normal + pCrit*crit + pStrong*strong) * magic.hitChance / 100;
    const pick = ([lo,hi]) => input.dmgMode === 'min' ? lo : input.dmgMode === 'max' ? hi : (lo+hi)/2;
    const stone = Math.max(0,1-(activeStatus?.stone || 0)/100);
    return combineSkills(parts, interval, part => {
      const {enhance,resist,weaken} = element(part.attr);
      const range = part.range || displayMagic[part.id].range(part.level);
      const hitInputs = { ...input, magicDmgPct:magic.baseMagicDmgPct+enhance, enemyResist:resist,
        enemyWeaken:weaken, secondElement:null, tickSeconds:null, flareRate:(part.stage ?? 1)*100 };
      if (part.second) {
        const second = element(part.second);
        hitInputs.secondElement = { ...second, base:pick(range), enhanceDelta:second.enhance-enhance };
      }
      const hit = kind => currentMagicDamage(kind,hitInputs,pick(range),1)*stone;
      const values = ['normal','crit','strong'].map(hit);
      const shock = part.shockRate ? mean(...values.map(v=>Math.floor(v*part.shockRate))) : 0;
      return { normal:values[0], crit:values[1], strong:values[2], expected:mean(...values), shock };
    });
  }

  function renderLinks(r) {
    if (seed || !$('skill-links')) return;
    const out = $('link-breakdown');
    const link = r?.linked;
    $('link-error').textContent = r?.linkError || '';
    out.hidden = !link;
    if (!link) { out.textContent = ''; return; }
    const entries = [
      ['連携DPS（効果中）', fmtInt(link.dps)],
      ['キャノン連携 1回（期待打数 '+fmt(link.hits)+'）',fmtInt(link.cast)],
      ['うち感電',fmtInt(link.shock)],
      ['キャノン間隔',fmt(link.interval)+'秒'],
      ['設置攻撃のみのDPS',fmtInt(link.periodic)],
      ['うち感電',fmtInt(link.periodicShock)],
    ];
    const details = link.rows.map(row => {
      const unit = row.trigger === 'periodic' ? '毎'+row.period+'秒' : row.trigger === 'setup' ? '付与時のみ' : row.count+'打';
      return '<tr><th>'+esc(row.label)+'<br>'+unit+(row.chance<1?'・'+fmt(row.chance*100)+'%':'')+
        '</th><td>'+fmtInt(row.normal)+'</td><td>'+fmtInt(row.strong)+'</td><td>'+fmtInt(row.value+row.extra)+'</td></tr>';
    }).join('');
    out.innerHTML = '<dl class="damage-units">'+entries.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+
      '</dl><table class="damage-result-table"><thead><tr><th>攻撃</th><th>通常1打</th><th>強打1打</th><th>期待値</th></tr></thead><tbody>'+
      details+'</tbody></table>';
  }

  function manualIce(skill) {
    return (skill?.id === 1226 || linkEnabled(skill)) && model === '2027-' && !$('damage-auto-sync')?.checked;
  }
  function graceResistance(g, attr, magic, status) {
    const reduction = status?.resByAttr?.[attr] ?? status?.res ?? 0;
    if (g.resistance != null) return g.resistance - reduction;
    const same = magic?.skillAttr === attr;
    const resist = same ? magic.inputs.enemyResist : (target?.resist?.[attr] ?? 0) - reduction;
    if (!target || !lastEquipped || !$('damage-auto-sync')?.checked) return resist;
    const weaken = same ? magic.inputs.enemyWeaken : splitWeakening(lastEquipped, capitalize(attr)).total;
    return Math.max(manualResist ? -Infinity : target.resistFloor ?? -Infinity, resist - weaken);
  }

  function pairedModifiers(skill, inputs, status) {
    const g = lastEquipped?.grace;
    let common = 0;
    if (g?.common && !g.excluded && !excludesGrace(skill)) {
      const attr = ['fire','water','wind','earth','light','dark'][g.id];
      const effective = !target && g.resistance == null ? inputs.enemyResist
        : graceResistance(g, attr, { skillAttr:targetAttribute(skill), inputs }, status);
      common = 30 * (g.damageFactor ?? 1) * Math.max(0, 1 - effective / 100);
    }
    const hp = $('dmg-in-scrollHpPct');
    const bravery = (activeScrollEffects.has('yuumou') || activeScrollEffects.has('sen'))
      && $('damage-auto-sync')?.checked && hp?.validity.valid && hp.valueAsNumber >= 70;
    const defaults = [1,1,common,bravery ? 1.3 : 1];
    const [before,after,pct,total] = pairedFields.map((id,index)=>{
      const field = $(id);
      if (!field) return defaults[index];
      if (!field.validity.valid) throw new RangeError('倍率と追加攻撃率には0以上の数値を入力してください。');
      return field.value === '' ? defaults[index] : field.valueAsNumber;
    });
    return {before,after,extra:pct/100,total,autoBravery:!!bravery && !$('dmg-in-mAfterSum')?.value};
  }
  function calculateMagicComponent(skill, lvRow, attackCount, musketSpec, status=activeStatus) {
    const inputs = readMagicInputs();
    if (!manualResist && target?.resistFloor != null) inputs.resistFloor = target.resistFloor;
    if (status) {
      inputs.enemyResist -= status.res;
      inputs.evasion = Math.max(0, inputs.evasion - status.evade);
    }
    const keys = ['mCharisma', 'mAccuracy', 'mEvasion', 'mCurrentCp', 'mMaxCp', 'mThirst'];
    if (keys.some(key => !(key === 'mCurrentCp' && supplies?.active('heart')) && !String($('dmg-in-' + key)?.value ?? '').trim())) {
      throw new RangeError('計算条件に数値を入力してください。');
    }
    const hitChance = magicHitChancePercent(inputs.evasion, inputs.accuracy, inputs.charisma);
    const thirstBonus = thirstMagicBonusPercent(inputs.thirstMax, inputs.currentCp, inputs.maxCp);
    const skillAttr = targetAttribute(skill);
    const mixedDamage = usesMixedDamage(skill);
    const enhanceFor = attr => {
      const fromGear = Number(lastEquipped?.['attr'+capitalize(attr)]) || 0;
      if (!manualIce(skill)) return fromGear;
      const value = $('dmg-in-mIce'+capitalize(attr))?.value;
      return Number(value || fromGear) + Number($('dmg-in-mIceCommon')?.value || 0);
    };
    let attrPct = mixedDamage ? mixedWindEnhance() : (skillAttr ? enhanceFor(skillAttr) : 0);
    const magicEnhanceCap = 400 + (Number(lastEquipped?.magicEnhanceCapBonus) || 0);
    const baseMagicDmgPct = Math.min(inputs.magicDmgPct + thirstBonus, magicEnhanceCap);
    if (kelbyFire(skill.id)) {
      inputs.int = periodicInput('kelby-int', 0, Number.MAX_SAFE_INTEGER);
      if (!inputs.int) throw new RangeError('ケルビーの知識を入力してください。');
      attrPct = periodicInput('kelby-fire', attrPct, 9999, false);
      inputs.enemyWeaken = periodicInput('kelby-weaken', inputs.enemyWeaken, 9999, false);
      inputs.command = Math.min(200, periodicInput('kelby-command'));
      const ride = $('kelby-ride')?.value;
      inputs.festival = ride === 'festival' ? 150 : 0;
      inputs.tickSeconds = skill.id === 1940 && ['ride','festival'].includes(ride) ? 0.25 : 1;
      if (skill.id === 1940) inputs.normalLevel = periodicInput('kelby-normal');
    }
    if (skill.id === 798) {
      inputs.painField = periodicInput('pain-field', 0, 50);
      inputs.enemyWeaken += inputs.painField;
      inputs.tickSeconds = 1;
    }
    const inputsAdj = { ...inputs, magicDmgPct: baseMagicDmgPct + attrPct + (inputs.command || 0) + (inputs.festival || 0) };
    if (skill.id === 886) {
      inputsAdj.diseaseStacks = Number($('disease-explosion')?.value) || 0;
      inputsAdj.complication = complicationPct();
      inputsAdj.enemyWeaken += inputsAdj.complication;
    }
    if (usesDistanceStage(skill.id)) {
      const stage = $('flare-stage')?.value ?? '100';
      const rate = Number(stage === 'custom' ? $('flare-rate')?.value : stage);
      if (!Number.isFinite(rate) || rate < 85 || rate > 125) {
        throw new RangeError('段階倍率は85～125%で入力してください。');
      }
      inputsAdj.flareRate = rate;
    }
    if (mixedDamage && $('damage-auto-sync')?.checked) {
      inputsAdj.enemyWeaken += splitWeakening(lastEquipped, 'Wind').total;
    }

    const min = Number(lvRow.magicDmgMin) || 0;
    const max = Number(lvRow.magicDmgMax) || 0;
    const pick = (lo,hi) => inputs.dmgMode === 'min' ? lo : inputs.dmgMode === 'avg' ? (lo+hi)/2 : hi;
    const base = pick(min,max);
    if (lvRow.secondRange) {
      const attr = lvRow.secondAttr;
      const key = capitalize(attr);
      const automatic = weakenAuto && $('damage-auto-sync')?.checked && lastEquipped;
      inputsAdj.secondElement = {
        attr, base:pick(...lvRow.secondRange),
        enhanceDelta:enhanceFor(attr) - attrPct,
        resist:!manualResist && target?.resist?.[attr] != null
          ? Number(target.resist[attr]) - (status?.res || 0) : inputs.enemyResist,
        weaken:automatic ? splitWeakening(lastEquipped,key).total : inputs.enemyWeaken,
      };
      if (skill.id === 1226) inputsAdj.tickSeconds = 0.5;
    }
    if (lvRow.secondRange || linkEnabled(skill)) {
      if (model === '2027-') inputsAdj.paired = pairedModifiers(skill, inputsAdj, status);
      if ((skill.id === 1226 || inputsAdj.paired) && inputs.int > 7126)
        inputsAdj.intBonus = Math.min(1.6, 1.5 + 0.02*Math.ceil((inputs.int-7126)/400));
    }
    const damage = hitType => musketSpec ? musketWeaponMagicFor(hitType, inputsAdj)
      : magicDamageFor(hitType, inputsAdj, base, attackCount);
    const normal = damage('normal');
    const crit = damage('crit');
    const strong = damage('strong');
    const pStrong = clamp01(inputsAdj.strongRate / 100);
    const pCrit = clamp01(inputsAdj.critRate / 100) * (1 - pStrong);
    const pNormal = Math.max(0, 1 - pStrong - pCrit);
    const expectedOnHit = pNormal * normal + pCrit * crit + pStrong * strong;
    let unicornExpected;
    if (activeScrollEffects.has('ikkakujuu_no_shippo') && !musketSpec && $('damage-auto-sync')?.checked) {
      const buff = {...inputsAdj, magicDmgPct:Math.min(inputs.magicDmgPct + thirstBonus + 35,magicEnhanceCap) + attrPct + (inputs.command || 0) + (inputs.festival || 0)};
      const hit = kind => magicDamageFor(kind,buff,base,attackCount);
      const other = lastEquipped?.disableMagicCrit ? 'normal' : 'crit';
      unicornExpected = (pStrong * hit('strong') + (1-pStrong) * hit(other)) * hitChance / 100;
    }
    return {
      ...(unicornExpected != null ? {unicornExpected} : {}),
      hitChance, thirstBonus, expectedOnHit,
      normal, crit, double: null, strong,
      expected: expectedOnHit * hitChance / 100,
      inputs: inputsAdj, baseSkillDmg: base, dmgRange: { min, max },
      skillAttr: skillAttr || null, attrPct, baseMagicDmgPct, magicEnhanceCap,
    };
  }

  const ailmentKeys = ['phase','def','armor','res','evade','shock','stone','level','bleed','poison','burn','dark','sec'];
  function restoreDebuffs(saved) {
    const levels = {};
    for (const s of debuffSkills) {
      const lv = saved?.levels?.[s.id];
      if (Number.isInteger(lv)) levels[s.id] = debuffLevel(s,lv);
    }
    debuffs = {auto:saved?.auto === true, levels,
      rate:Number.isFinite(saved?.rate) ? Math.min(100,Math.max(0,saved.rate)) : 100};
    if (listReady) for (const s of debuffSkills) $('debuff-lv-'+s.id).value = levels[s.id] ?? defaultLevel(s);
  }
  function linkedSkill(skill) {
    return [46,142,308,1263,399].includes(skill?.id) ? null : debuffById.get(skill?.id);
  }
  function effectiveDebuffLevel(skill) {
    return readDamageSkillLevel() + equipmentSkillBonus(skill)
      - (excludesGrace(skill) ? lastEquipped?.grace?.skill || 0 : 0);
  }
  function readAilments(skill=getSelectedSkill(), lv=effectiveDebuffLevel(skill), attr=targetAttribute(skill), pvp=false) {
    const state = {...manualAilments()};
    const levels = {...debuffs.levels};
    const linked = debuffs.auto && linkedSkill(skill);
    if (linked) levels[linked.id] = debuffLevel(linked,lv);
    const reductions = {def:state.def,all:state.res};
    for (const [id,level] of Object.entries(levels)) {
      if (pvp && [142,1263,399].includes(Number(id))) continue;
      for (const [key,value] of Object.entries(debuffById.get(Number(id)).effect(level))) {
        if (key !== 'chance') reductions[key] = Math.max(reductions[key] || 0,value * debuffs.rate / 100);
      }
    }
    state.def = reductions.def;
    state.resByAttr = Object.fromEntries(['fire','water','earth','wind','light','dark'].map(k=>
      [k,Math.max(reductions.all,reductions[k] || 0)]));
    state.res = state.resByAttr[attr] ?? reductions.all;
    return state;
  }
  const defaultLevel = s => s.min ? Math.min(50,s.max) : 0;
  let listReady = false;
  function syncDebuffs(status) {
    if (seed || !document?.createElement || !$('damage-debuffs')) return;
    $('debuff-phase').value = status.phase;
    $('debuff-auto').checked = debuffs.auto;
    if (document.activeElement !== $('debuff-rate')) $('debuff-rate').value = debuffs.rate;
    const skill = getSelectedSkill(), linked = linkedSkill(skill);
    const n = Object.keys(debuffs.levels).length;
    const lv = linked && debuffLevel(linked,effectiveDebuffLevel(skill));
    $('debuff-count').textContent = [n ? n+'件' : '',linked ? linked.name+(debuffs.auto?' 連動中':' 連動可') : '',
      status.phase && (n || linked && debuffs.auto) ? (status.phase===1?'初回':'2回目以降') : ''].filter(Boolean).join(' ／ ');
    $('debuff-linked').textContent = (linked && debuffs.auto ? linked.name+' '+(linked.min?'SLv':'補正+')+lv+'　'+debuffText(linked.effect(lv))+' ｜ ' : '')
      + '同種は最大値を採用。連動時は攻撃側のLvを優先。';
    if (!listReady) return;
    const filter = $('debuff-filter').value;
    for (const s of debuffSkills) {
      const check = $('debuff-on-'+s.id), input = $('debuff-lv-'+s.id);
      check.checked = Object.hasOwn(debuffs.levels,s.id);
      check.closest('.buff-row').hidden = filter==='active' ? !check.checked : !!filter && filter!==s.job;
      $('debuff-out-'+s.id).textContent = debuffText(s.effect(debuffLevel(s,input.value)));
    }
  }
  function bindDebuffs() {
    const panel = $('damage-debuffs');
    if (seed || !document?.createElement || !panel) return;
    function update(enable) {
      const phase = $('dmg-in-ail-phase');
      if (enable && Number(phase.value)===0) phase.value='2';
      if (enable===false && !debuffs.auto && !Object.keys(debuffs.levels).length && !ailmentKeys.some(k=>k!=='phase' && Number($('dmg-in-ail-'+k)?.value))) phase.value='0';
      recalc();
      if (typeof refreshDuel === 'function') refreshDuel();
      scheduleAutosave();
    }
    $('debuff-phase').onchange = e => { $('dmg-in-ail-phase').value=e.target.value; update(); };
    $('debuff-auto').onchange = e => { debuffs.auto=e.target.checked; update(debuffs.auto); };
    $('debuff-rate').oninput = e => { debuffs.rate=100*clamp01(Number(e.target.value)/100); update(); };
    $('debuff-rate').onblur = e => { e.target.value=debuffs.rate; };
    $('debuff-clear').onclick = () => { restoreDebuffs(); update(false); };
    $('debuff-filter').onchange = () => syncDebuffs(readAilments());
    panel.addEventListener('toggle',()=>{
      if (!panel.open || listReady) return;
      for (const job of new Set(debuffSkills.map(s=>s.job))) $('debuff-filter').add(new Option(job,job));
      $('debuff-list').innerHTML = debuffSkills.map(s=>
        `<div class="buff-row"><label><input type="checkbox" id="debuff-on-${s.id}">
        <img loading="lazy" width="32" height="32" alt="" src="https://sokomin.github.io/skill/design/image/skill/iconSkill_${String(s.icon).padStart(4,'0')}.png">
        <span><small>${s.job}</small>${s.name}</span></label>
        <label class="buff-level">${s.min?'SLv':'補正+'}<input id="debuff-lv-${s.id}" aria-label="${s.name} ${s.min?'SLv':'覚醒補正'}" type="number" min="${s.min}" max="${s.max}" value="${debuffs.levels[s.id] ?? defaultLevel(s)}"></label>
        <output id="debuff-out-${s.id}"></output></div>`).join('');
      for (const s of debuffSkills) {
        const check = $('debuff-on-'+s.id), input = $('debuff-lv-'+s.id);
        check.onchange = () => {
          if (check.checked) debuffs.levels[s.id]=debuffLevel(s,input.value);
          else delete debuffs.levels[s.id];
          update(check.checked);
        };
        input.oninput = () => {
          if (check.checked) { debuffs.levels[s.id]=debuffLevel(s,input.value); update(); }
          else syncDebuffs(readAilments());
        };
        input.onblur = () => { input.value=debuffLevel(s,input.value); };
      }
      listReady = true;
      syncDebuffs(readAilments());
    });
  }
  function manualAilments() {
    if (seed?.ailments) return seed.ailments;
    const state = {};
    for (const key of ailmentKeys) {
      const value = Number($('dmg-in-ail-' + key)?.value);
      state[key] = Number.isFinite(value) ? Math.max(0, value) : 0;
    }
    if (![1,2].includes(state.phase)) state.phase = 0;
    state.dot = state.bleed + state.poison + state.burn + state.dark;
    return state;
  }
  function resetAilments() {
    restoreDebuffs();
    for (const key of ailmentKeys) {
      const input = $('dmg-in-ail-' + key);
      if (input) input.value = '0';
    }
  }
  let activeStatus = null, sampleCast = null, firstCast = null, secondCast = null, initialStatus = false;
  function recalc() {
    const status = readAilments();
    syncDebuffs(status);
    firstCast = secondCast = null;
    initialStatus = status.phase !== 0;
    activeStatus = null;
    const repeat = status.phase !== 1 && lastEquipped?.gracePhysicalCapMax && lastEquipped.grace;
    if (status.phase === 2 || repeat) {
      sampleCast = result => { firstCast = result; };
      try { calculateCast(); } finally { sampleCast = null; }
      initialStatus = false;
      if (status.phase === 2) activeStatus = status;
    }
    let bonus = firstCast?.nextGraceCap || 0;
    if (repeat && firstCast?.nextGraceCap != null) {
      sampleCast = result => { secondCast = result; };
      try { calculateCast(bonus); } finally { sampleCast = null; }
      bonus = secondCast?.steadyGraceCap ?? bonus;
    } else if (!status.phase) firstCast = null;
    calculateCast(bonus);
  }

  function calculateCast(graceCap = 0) {
    const skill = getSelectedSkill();
    syncLinkControls(skill);
    for (const row of document.querySelectorAll('[data-paired-magic]'))
      row.hidden = model !== '2027-' || (![1226,1881].includes(skill?.id) && !linkEnabled(skill));
    for (const row of document.querySelectorAll('[data-ice-manual]')) row.hidden = !manualIce(skill);
    if (manualIce(skill) && iceFields.some(id=>$(id)?.validity.valid === false)) {
      renderResults({na:true,msg:'スキル補正は0以上の整数、属性強化は0以上の数値を入力してください。'});
      return;
    }
    const { jobEffect, fixedCooldownReductionSec } = TransSkill.getDamageModifiers(currentJobId, skill?.id);
    const ranzanSettings = $('damage-ranzan-settings');
    const hasDistanceCondition = jobEffect?.damageRangeM != null;
    ranzanSettings.hidden = !hasDistanceCondition;
    const baseLv = readDamageSkillLevel();
    const skillBonus = equipmentSkillBonus(skill) - (excludesGrace(skill) ? lastEquipped?.grace?.skill || 0 : 0);
    const effectiveLv = baseLv + skillBonus;
    const bonusLabel = $('damage-skill-lv-bonus');
    if (bonusLabel) {
      bonusLabel.textContent = `補正 ${skillBonus >= 0 ? '+' : ''}${skillBonus}${skill ? ` ／ 実効Lv${effectiveLv}` : ''}`;
    }
    const warning = $('mob-def-warning');
    if (warning) warning.textContent = Number($('dmg-in-mobDef')?.value) < 0 ? '防御力が負の値です' : '';

    const mode = detectModeFromSkill(skill);
    const standalone = !!standaloneRate(skill) || specialOnly(skill?.id);
    if (skill?.id !== 1916) renderSpecial(skill, usesDisease(skill?.id) ? effectiveLv - 1 : effectiveLv);
    applyModeUI(mode, standalone);
    const missingTarget = syncTarget(skill, mode);
    if (standalone) {
      renderSkillInfo(skill, skill.id === 189 ? interpolateAtLv(skill, effectiveLv) : null);
      renderResults(null);
      return;
    }
    if (missingTarget && skill) {
      renderSkillInfo(skill, null);
      renderResults({ na: true, msg: missingTarget + 'を入力してください。' });
      return;
    }
    const cannonAmmo = readCannonAmmo(skill);
    const siegeSkill = currentJobId === 25 && siegeCooldownReduction.has(skill?.id);
    $('damage-siege-settings').hidden = !siegeSkill;
    if (!skill) {
      renderResults(null);
      return;
    }
    const musketSpec = musketSpecForSkill(skill);
    const calculable = skill.hasPhysDmgPct || skill.hasMagicDmgRange || !!musketSpec;
    if (!calculable) {
      renderSkillInfo(skill, null);
      if (displayPhysical[skill.id] || displayMagic[skill.id]) {
        renderResults(null);
        return;
      }
      renderResults({ na: true, msg: '物理/魔法どちらのダメ表記も持たないため計算対象外です。' });
      return;
    }


    syncMusketWeaponMagicDefaults(skill, effectiveLv, false);

    let lvRow = interpolateAtLv(skill, effectiveLv);
    if (!lvRow) {
      renderResults({ na: true, msg: 'スキルレベルデータがありません。' });
      return;
    }
    if ([1845,1846,1858,1859].includes(skill.id)) {
      lvRow = { ...lvRow, physDmgPct: skillDisplayDamage(skill.id, { level:effectiveLv }).percent };
    }
    if (skill.id === 1856) lvRow = { ...lvRow, physDmgPct: venomParts(skill.id, effectiveLv).percent };
    if (skill.id === 798) {
      const tick = emberBase(effectiveLv);
      lvRow = { ...lvRow, magicDmgMin:tick, magicDmgMax:tick };
    }
    if (linkEnabled(skill) && skill.id !== 1226) {
      const [magicDmgMin, magicDmgMax] = displayMagic[skill.id].range(effectiveLv);
      lvRow = { ...lvRow, magicDmgMin, magicDmgMax };
    }
    if (skill.id === 1226 || skill.id === 1881) {
      const spec = displayMagic[skill.id];
      const [magicDmgMin, magicDmgMax] = spec.range(effectiveLv);
      lvRow = { ...lvRow, magicDmgMin, magicDmgMax,
        secondAttr:spec.attr === skill.magicAttr ? spec.second : spec.attr,
        secondRange:(spec.secondRange || spec.range)(effectiveLv) };
    }
    if (kelbyFire(skill.id) || [884,885,886].includes(skill.id)) {
      const [magicDmgMin, magicDmgMax] = displayMagic[skill.id].range(effectiveLv);
      lvRow = { ...lvRow, magicDmgMin, magicDmgMax };
    }
    const opticalistDirectHit = [454, 1187].includes(skill.id);
    const maidDirectHit = currentJobId === 19 && skill.id === 767;
    const demonSorceressDirectOnly = currentJobId === 20 && [791, 793, 796].includes(skill.id);
    const demonSorceressSingleHit = demonSorceressDirectOnly && skill.id !== 793;
    const musketLongGun = currentJobId === 21 && [893, 895].includes(skill.id);
    const alchemistDirectHit = currentJobId === 22 && [879, 884].includes(skill.id);
    const directHit = opticalistDirectHit || maidDirectHit || demonSorceressSingleHit || musketLongGun || alchemistDirectHit;
    const baseAttackCount = effectiveSkillAttackCount(skill, lvRow, Number($('dmg-in-attackSpd')?.value), effectiveLv);
    const tableAttackCount = skill.id === 1856 ? venomParts(skill.id, effectiveLv).hits : jobEffect?.hitCount
      ?? (baseAttackCount == null ? null : baseAttackCount + (jobEffect?.extraHits ?? 0));
    const cannonHits = skill.id === 2051 ? 3 : skill.id === 2076 ? 2 : null;
    const attackCount = kelbyFire(skill.id) || skill.id === 798 ? 1 : (maidDirectHit || demonSorceressSingleHit || (directHit && tableAttackCount != null)) ? 1 : cannonHits ?? tableAttackCount;
    const dataIssue = skillDamageIssue(skill, lvRow, mode, !!musketSpec, attackCount);
    renderSkillInfo(skill, dataIssue || tableAttackCount == null || skill.id === 1187
      ? lvRow : { ...lvRow, attackCount: tableAttackCount });
    const invalidCap = mode !== 'magic' && Number($('dmg-in-physCapBase').value) < 0
      ? '物理ダメ上限' : mode !== 'phys' && Number($('dmg-in-mCapBase').value) < 0
      ? '魔法ダメ制限' : '';
    if (dataIssue || invalidCap) {
      renderResults({ na: true, msg: dataIssue || invalidCap + '（ベース）に0以上の数値を入力してください。' });
      return;
    }

    let transFinalMultiplier = 1;
    if (hasDistanceCondition) {
      const value = $('dmg-in-ranzanDistance').value.trim();
      const distance = Number(value);
      if (!value || !Number.isFinite(distance) || distance < 0) {
        renderResults({ na: true, msg: '敵との距離に0以上の数値を入力してください。' });
        return;
      }
      if (distance <= jobEffect.damageRangeM) transFinalMultiplier += jobEffect.finalDamagePct / 100;
    }

    let magic;
    if (mode !== 'phys') {
      try {
        magic = calculateMagicComponent(skill, lvRow, attackCount, musketSpec);
      } catch (error) {
        renderResults({ na: true, msg: error.message });
        return;
      }
    }

    if (mode !== 'magic') {
      const standardInputs = readPhysInputs();
      if (graceCap) standardInputs.graceCap = graceCap;
      standardInputs.fixedCooldownReductionSec = fixedCooldownReductionSec;
      const barrelPct = barrelAttackPct(currentJobId);
      const dragonTalonPct = siegeSkill && $(cannonAwakeningInput).value === '2081' ? 30 : 0;
      standardInputs.finalAtkPct += dragonTalonPct;
      standardInputs.physDmgPct += barrelPct;
      const inputs = cannonAmmo ? {
        ...standardInputs,
        mobDef: standardInputs.mobDef * (1 - cannonAmmo.defenseIgnorePct / 100),
        limitBreakPct: standardInputs.limitBreakPct + cannonAmmo.limitBreakPct,
        finalPhysPct: standardInputs.finalPhysPct + cannonAmmo.shellMasteryPct,
      } : standardInputs;
      const disablePhysCrit = Boolean(lastEquipped?.disablePhysCrit && $('damage-auto-sync')?.checked);
      if (disablePhysCrit) inputs.critRate = 0;
      const skillPct = skill.id === 2076 ? chainHitPct : Number(lvRow.physDmgPct) || 0;
      if (skill.id === 1856) inputs.clonePercent = skillPct;
      if (skill.id === 1858) {
        const extra = danceBonus();
        if (extra == null) {
          renderResults({ na:true, msg:'分身の実効SLvを1～999で入力してください。' });
          return;
        }
        transFinalMultiplier *= 1 + extra / 100;
      }
      const dN = physDamageFor('normal', inputs, skillPct, attackCount) * transFinalMultiplier;
      const dC = physDamageFor('crit',   inputs, skillPct, attackCount) * transFinalMultiplier;
      const dD = physDamageFor('double', inputs, skillPct, attackCount) * transFinalMultiplier;
      const dS = physDamageFor('strong', inputs, skillPct, attackCount) * transFinalMultiplier;
      
      const pStrong = clamp01(inputs.strongRate / 100);
      const pCrit   = clamp01(inputs.critRate   / 100) * (1 - pStrong);
      const pDouble = pCrit * clamp01(inputs.doubleCritRate / 100);
      const pCritOnly = pCrit - pDouble;
      const pNormal = Math.max(0, 1 - pStrong - pCrit);
      const expectedFor = (normal, crit, double, strong) =>
        pNormal * normal + pCritOnly * crit + pDouble * double + pStrong * strong;
      const expected = expectedFor(dN, dC, dD, dS);
      const timing = physicalTiming(skill, lvRow, inputs, attackCount);
      const hitCountUnknown = timing.durationSec != null && attackCount == null;
      const singleHit = directHit;
      const cycleDps = timing.overlapUnresolved ? null : expected / timing.activationIntervalSec;
      const physical = {
        mode: 'phys',
        normal: dN, crit: disablePhysCrit ? null : dC, double: disablePhysCrit ? null : dD, strong: dS,
        expected, dps: hitCountUnknown || singleHit ? null : cycleDps, singleHit, directHit, timing, inputs, skillPct, attackCount, lvRow,
        dpsPerHit: hitCountUnknown ? cycleDps : null,
        ...(skill.durationSec != null ? { durationSec: skill.durationSec, hitIntervalSec: skill.hitIntervalSec } : {}),
        effectiveLv, baseLv, skillBonus,
      };
      if (skill.id === 1858) physical.danceExtra = dN - dN / transFinalMultiplier;
      if (hasDistanceCondition) physical.transFinalMultiplier = transFinalMultiplier;
      if (jobEffect?.extraRangeM && Number.isFinite(lvRow.attackRange)) {
        physical.attackRangeM = lvRow.attackRange + jobEffect.extraRangeM;
      }
      if (barrelPct) physical.barrelAttackPct = barrelPct;
      if (siegeSkill) {
        physical.dragonTalonPct = dragonTalonPct;
        physical.rotation = siegeRotation(effectiveLv, inputs, expectedFor, dragonTalonPct);
      }
      if (cannonAmmo?.shellMasteryPct) physical.shellMasteryPct = cannonAmmo.shellMasteryPct;
      if (cannonAmmo?.limitBreakPct) {
        physical.antiTank = { defenseIgnorePct: cannonAmmo.defenseIgnorePct, limitBreakPct: cannonAmmo.limitBreakPct };
      }
      if (cannonAmmo?.bleed && expected > 0) {
        const basePerHit = expected / (attackCount || 1);
        physical.bleed = { ...cannonAmmo.bleed, damageBasis: basePerHit * cannonAmmo.bleed.damagePct / 100 };
      }
      if (skill.id === 2053 || skill.id === 2076) {
        physical.ammoProc = true;
        physical.dps = null;
      }
      if (skill.id === 2050 || skill.id === 2051 || cannonAmmo?.chain) {
        const shot = { expected, hits: attackCount || 1 };
        physical.shot = shot;
        physical.attackCount = shot.hits;
        const addHits = (source, pct, count) => {
          const values = ['normal','crit','double','strong'].map(hit => {
            const value = physDamageFor(hit, source, pct, count);
            if (physical[hit] != null) physical[hit] += value;
            return value;
          });
          const amount = expectedFor(...values);
          physical.expected += amount;
          physical.attackCount += count;
          return amount;
        };
        if (skill.id === 2050) shot.incendiary = addHits(inputs, incendiaryPct(effectiveLv), 1);
        if (cannonAmmo?.chain && physical.expected > 0) {
          const chain = cannonAmmo.chain;
          const perTargetExpected = addHits(standardInputs, chain.damagePct, chain.hitsPerTarget);
          physical.chain = {
            ...chain, perTargetExpected, shotAndChainExpected: physical.expected,
            maxTargetsExpected: chain.maxTargets * perTargetExpected,
          };
        }
        if (physical.dps != null) physical.dps = physical.expected / timing.activationIntervalSec;
      }
      if (skill.shockwave) {
        const { rangeM, maxTargets, physDmgPct } = skill.shockwave;
        const shockwavePct = physDmgPct.intercept + physDmgPct.perLevel * Math.max(skill.levelKeys[0], Math.round(effectiveLv));
        const shockwaveDamage = hit => physDamageFor(hit, inputs, shockwavePct, 1);
        const perTargetExpected = expectedFor(
          shockwaveDamage('normal'), shockwaveDamage('crit'), shockwaveDamage('double'), shockwaveDamage('strong'),
        );
        physical.shockwave = {
          rangeM, maxTargets, perTargetExpected,
          bothHitsExpected: expected + perTargetExpected,
          maxTargetsExpected: maxTargets * perTargetExpected,
        };
      }
      if (skill.zone) physical.zone = skill.zone;
      if (mode === 'mixed') {
        renderResults({
          mode, physical, wind: magic, attackCount, effectiveLv, baseLv, skillBonus, lvRow, singleHit,
          normal: physical.normal + magic.normal,
          expected: physical.expected + magic.expected,
          dps: null,
          windBladeDance: skill.mixedDamage?.windBladeDance,
          singleDance: singleWindDance(inputs, skill.mixedDamage?.windBladeDance),
        });
      } else {
        renderResults(physical);
      }
    } else {
      if (linkEnabled(skill) && !sampleCast) {
        try {
          magic.linked = waterLinks(skill,magic,effectiveLv);
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          magic.linkError = error.message;
        }
      }
      const inputsAdj = magic.inputs;
      const attackInterval = musketSpec && inputsAdj.musketDpsMode === 'reload'
        ? musketReloadSeconds(inputsAdj.attackSpd) / Math.max(1, inputsAdj.bulletCount || 1)
        : 1 / (1 + (inputsAdj.attackSpd / 100));
      const cooldown = Number(lvRow.cooldownSec) || 0;
      const cdReduce = Number($('dmg-in-skillCdReduce')?.value) || 0;
      const effectiveCooldownSec = effectiveSkillCooldown(cooldown, cdReduce, fixedCooldownReductionSec);
      const interval = skill.id === 1226
        ? Math.max(5,effectiveCooldownSec) / 10
        : inputsAdj.tickSeconds ?? Math.max(attackInterval, effectiveCooldownSec);
      const doomDayHit = skill.id === 1262;
      const singleHit = opticalistDirectHit || maidDirectHit || demonSorceressSingleHit || alchemistDirectHit ||
        skill.id === 1249 || skill.id === 1254 || skill.id === 1870 || doomDayHit;
      const dps = singleHit || demonSorceressDirectOnly ? null : magic.expected / Math.max(0.001, interval);
      const drainPercent = Number(lastEquipped?.magicHpDrainPercent) || 0;
      const drainsOnHit = (skill.id === 450 || skill.id === 1701) && (attackCount ?? 1) === 1;
      const magicHpDrainExpected = drainsOnHit && drainPercent > 0
        ? Math.max(0, magic.expected) * drainPercent / 100 : null;
      renderResults({
        mode: 'magic',
        ...magic, dps, singleHit, directHit, doomDayHit, demonSorceressDirectOnly,
        magicHpDrainExpected,
        attackCount, lvRow,
        skillId: skill.id,
        cooldown, effectiveCooldownSec, interval,
        musketSpec,
        musketBaseSkillDmg: musketSpec
          ? selectedWeaponMagicDamage(inputsAdj) * ((inputsAdj.atkApplyPct || 0) / 100) * (1 + (inputsAdj.weaponDmgPct || 0) / 100)
          : null,
        musketReloadSec: musketSpec ? musketReloadSeconds(inputsAdj.attackSpd) : null,
        musketInterval: interval,
        effectiveLv, baseLv, skillBonus,
      });
    }
  }

  function capitalize(s) {
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  
  function withGrace(r, main) {
    const grace = lastEquipped?.grace;
    const g = main?.inputs?.paired && grace?.common ? {...grace,common:false} : grace;
    if (!g || !main || g.excluded || excludesGrace(getSelectedSkill())) return r;
    const fire = g.id === 0 && g.attack;
    const shock = !initialStatus && g.id === 4 && g.hit;
    if (!g.common && !fire && !shock) return r;
    const phys = main.physical ?? (main.mode === 'phys' ? main : null);
    const magic = main.wind ?? (main.mode === 'magic' ? main : null);
    const hits = Math.max(1, main.attackCount || 1);
    const attr = ['fire','water','wind','earth','light','dark'][g.id];
    const resistance = graceResistance(g, attr, magic, activeStatus);
    const factor = Math.max(0, 1 - resistance / 100);
    const magicInputs = magic?.inputs ?? readMagicInputs();
    const cap = Math.max(0, (magicInputs.capBase || 20000) + magicInputs.limitFlat);
    const elemental = base => {
      const part = rate => Math.min(cap, Math.max(0, base * rate * (g.damageFactor ?? 1) * factor));
      return (g.common ? part(.3) : 0) + (fire ? part(g.plus ? .2 : .1) : 0);
    };
    const white = (phys?.normal || 0) / hits;
    const enchant = phys ? ((r.physical ?? r).expected - phys.expected) / hits : 0;
    const physicalBase = Math.max(white, enchant);
    const hitChance = magic ? magic.hitChance / 100 : 1;
    let normalExtra = 0, expectedExtra = 0;
    let lastBase = 0;
    function addHits(base, count) {
      if (count > 0) lastBase = base;
      const amount = elemental(Math.max(physicalBase, base)) * count;
      normalExtra += amount;
      expectedExtra += amount * hitChance + elemental(physicalBase) * count * (1 - hitChance);
    }
    if (magic) {
      const i = magic.inputs;
      const raw = { ...i, paired:undefined, resistFloor:undefined, magicDmgPct: 0, enemyWeaken: 0, enemyResist: 0, mysticWater: 0, bladeOil: 0 };
      if (i.secondElement) raw.secondElement = { ...i.secondElement, enhanceDelta:0, weaken:0, resist:0 };
      const pure = base => magicDamageFor('normal', raw, base, 1);
      if (magic.musketSpec) {
        addHits(pure(magic.musketBaseSkillDmg), i.mainHits);
        addHits(pure(magic.musketBaseSkillDmg * i.extraScalePct / 100), i.extraHits);
      } else addHits(pure(magic.baseSkillDmg), hits);
    } else addHits(0, hits);
    const extra = expectedExtra + (shock ? main.expected * .1 : 0);
    const out = { ...r, expected: r.expected + extra, graceExtra: extra, graceResistance: resistance,
      ...(lastEquipped.graceDamageBonus || lastEquipped.gracePhysicalCapMax ? {
        pvpGrace: { g, cap, white: (phys ?? magic).normal / hits,
          step: phys ? physicalCapStep(phys.inputs, phys.skillPct) : null },
      } : {}),
      beforeGraceExpected: r.expected, beforeGraceOnHit: r.expectedOnHit };
    const max = lastEquipped.gracePhysicalCapMax;
    if (phys && max > 0 && (g.common || fire)) {
      
      const stone = Math.max(0, 1 - (activeStatus?.stone || 0) / 100);
      const next = base => Math.min(max, stone * (elemental(Math.max(base, lastBase)) * hitChance
        + elemental(base) * (1 - hitChance)));
      out.nextGraceCap = next(physicalBase);
      if (sampleCast && firstCast) {
        
        const current = phys.inputs.graceCap || 0;
        let lo = out.nextGraceCap > current ? current : 0;
        let hi = out.nextGraceCap < current ? current : max;
        if (out.nextGraceCap === current) lo = hi = current;
        while (hi - lo > 1e-9) {
          const mid = (lo + hi) / 2;
          const normal = physDamageFor('normal', { ...phys.inputs, graceCap: mid }, phys.skillPct, 1)
            * (phys.transFinalMultiplier ?? 1);
          if (next(Math.max(normal, enchant)) > mid) lo = mid;
          else hi = mid;
        }
        out.steadyGraceCap = hi;
      }
    }
    if (r.expectedOnHit != null) out.expectedOnHit = r.expectedOnHit + normalExtra + (shock ? main.expectedOnHit * .1 : 0);
    for (const key of ['normal','crit','double','strong']) {
      if (r[key] != null) out[key] = r[key] + normalExtra + (shock ? main[key] * .1 : 0);
    }
    const interval = phys ? phys.timing.activationIntervalSec : Math.max(.001, magic.interval);
    for (const key of ['dps','dpsPerHit']) if (r[key] != null) out[key] = out.expected / interval;
    return out;
  }

  function applyEnemyStatus(r, main) {
    const s = activeStatus;
    if (!s || !main) return r;
    const g = lastEquipped?.grace;
    const alreadyShocked_min = g?.id === 4 && g.hit && !g.excluded && !excludesGrace(getSelectedSkill());
    const shock = Math.max(0, s.shock - (alreadyShocked_min ? 10 : 0)) / 100;
    const factor = Math.max(0, 1 - s.stone / 100);
    const out = { ...r };
    if (r.mode === 'magic') {
      const pvp = readAilments(undefined,undefined,undefined,true);
      out.statusMagicPower = pvp.res === s.res ? main.expectedOnHit
        : calculateMagicComponent(getSelectedSkill(),main.lvRow,main.attackCount,main.musketSpec,pvp).expectedOnHit;
    }
    for (const key of ['normal','crit','double','strong','expected','expectedOnHit']) {
      if (r[key] != null) out[key] = (r[key] + main[key] * shock) * factor;
    }
    if (r.graceExtra != null) out.graceExtra *= factor;
    const interval = r.timing?.activationIntervalSec ?? r.interval;
    for (const key of ['dps','dpsPerHit']) {
      if (r[key] != null && interval > 0) out[key] = out.expected / Math.max(.001, interval) + s.dot;
    }
    return out;
  }

  function statusSummary(r) {
    const s = readAilments();
    if (!r || r.na) return '';
    if (secondCast && (firstCast.nextGraceCap || secondCast.nextGraceCap)) {
      const describe = (label, cast) => label + ' ' + fmt(cast.expected)
        + (cast.dps == null ? '' : '（DPS ' + fmt(cast.dps) + '）');
      const cap = cast => ' 物理限界 +' + fmt((cast.physical ?? cast).inputs.graceCap || 0);
      const rows = [describe('初回', firstCast), describe('2回目', secondCast) + cap(secondCast),
        describe('継続', r) + cap(r)];
      if (activeStatus?.dot) rows.push('持続 ' + fmt(s.dot) + ' DPS');
      return rows.join('\n');
    }
    if (!s.phase) return '';
    const first = firstCast ?? r;
    const interval = (r.dps != null ? r.timing?.activationIntervalSec ?? r.interval : 0) || s.sec;
    const text = ['初回 ' + fmt(first.expected)];
    if (activeStatus) text.push('2回目以降 ' + fmt(r.expected));
    if (interval > 0) {
      text.push('初回DPS ' + fmt(first.expected / interval));
      if (activeStatus) text.push('継続DPS ' + fmt(r.expected / interval + s.dot));
    }
    if (activeStatus && s.dot) text.push('持続 ' + fmt(s.dot) + ' DPS');
    return text.join(' ／ ');
  }

  function renderResults(r) {
    const siegeResult = $('damage-siege-result');
    const siegeHtml = r?.rotation ? damageBreakdownTable(siegeRotationRows(r.rotation, r.effectiveLv)) : '';
    if (siegeResult.innerHTML !== siegeHtml) siegeResult.innerHTML = siegeHtml;
    const mainDamage = r && !r.na ? r : null;
    if (support && $('damage-auto-sync')?.checked) r = support.damage(r);
    r = withGrace(r, mainDamage);
    r = applyEnemyStatus(r, mainDamage);
    if (sampleCast) {
      sampleCast(r && !r.na ? r : null);
      return;
    }
    renderLinks(r);
    if (!seed && refreshCombatRows) refreshCombatRows(mainDamage);
    if (!seed && usesDistanceStage(Number($('damage-special')?.dataset?.skill))) renderFlareComparison(mainDamage);
    const summary = $('damage-ailment-result');
    if (summary) summary.textContent = statusSummary(r);
    const preview = $('debuff-result');
    if (preview) preview.textContent = summary?.textContent || '';
    const bonus = $('damage-grace-result');
    if (bonus) bonus.textContent = r?.graceExtra == null ? '' : '恩寵（期待値 +' + fmt(r.graceExtra)
      + (lastEquipped.grace.common || lastEquipped.grace.id === 0 ? '、敵抵抗 ' + r.graceResistance + '%' : '、感電') + '）';
    lastResult = (r && !r.na) ? r : null;
    if (!seed && typeof queueHuntReview === 'function') {
      renderDamageUnits($('damage-units'),lastResult,getHuntEnemy()?.hp);
      queueHuntReview();
    }
    renderScrollEffects(mainDamage);
    const drainBox = $('damage-hp-drain');
    if (drainBox) {
      const drain = lastResult?.magicHpDrainExpected;
      drainBox.hidden = drain == null;
      $('damage-hp-drain-value').textContent = drain == null ? '' : fmt(drain);
    }
    const expectedLabel = $('damage-expected-label');
    const expectedText = r?.linked ? '選択スキル単独の期待値' : r?.ammoProc ? '期待値 発動1回' : r?.singleHit ? '期待値 1発' : '期待値 1回';
    if (expectedLabel && expectedLabel.textContent !== expectedText) expectedLabel.textContent = expectedText;
    const singleColumn = $('damage-single-column');
    const singleColumnText = r?.directHit ? '1発のダメージ' : '1回の使用ダメージ（全HIT）';
    if (singleColumn.textContent !== singleColumnText) singleColumn.textContent = singleColumnText;
    const dpsLabel = r?.linked ? '選択スキル単独のDPS' : r?.dpsPerHit != null ? '1 HIT換算DPS' : 'DPS (1秒あたり)';
    if ($('damage-dps-label').textContent !== dpsLabel) $('damage-dps-label').textContent = dpsLabel;
    const set = (id, v) => { const n = $(id); if (n) n.textContent = (v == null) ? '-' : fmtInt(v); };
    if (currentMode === 'mixed') {
      const mixed = r?.mode === 'mixed' ? r : null;
      const singleHit = Boolean(mixed?.singleHit);
      const expectedColumn = singleHit ? '期待値1発' : '期待値1回';
      const classes = $('damage-result-mixed').classList;
      if (singleHit) classes.add('is-single-hit');
      else classes.remove('is-single-hit');
      const expectedHeader = $('damage-mixed-expected-column');
      if (expectedHeader.textContent !== expectedColumn) expectedHeader.textContent = expectedColumn;
      for (const [key, component] of [['phys', mixed?.physical], ['wind', mixed?.wind], ['total', mixed]]) {
        set('dmg-mix-' + key + '-hit', component ? component.normal / mixed.attackCount : null);
        set('dmg-mix-' + key + '-normal', component?.normal);
        set('dmg-mix-' + key + '-expected', component?.expected);
      }
      if (mixed) {
        const dance = mixed.windBladeDance;
        const rows = [
          ['実効Lv', mixed.effectiveLv],
          ...physicalCapRows(mixed.physical),
          ...(mixed.physical.danceExtra == null ? [] : [['分身による物理追加（通常命中）', fmtInt(mixed.physical.danceExtra)]]),
          [mixed.physical.danceExtra == null ? '直撃風の表記' : '風（スキル表）', `${fmt(mixed.wind.dmgRange.min)}〜${fmt(mixed.wind.dmgRange.max)}`],
          magicLimitBreakRow(mixed.wind.inputs.limitPct),
          ...(singleHit ? [] : [['攻撃回数', mixed.attackCount], ...physicalTimingRows(mixed.physical)]),
        ];
        if (mixed.singleDance) {
          const { basicAttack, perTick, ticks, total } = mixed.singleDance;
          rows.push(['風刃の舞', `命中後、${dance.tickIntervalSec}秒ごとに${dance.durationSec}秒間`]);
          rows.push(['基本物理攻撃力の試算（スキル倍率・敵防御を除く）', fmt(basicAttack)]);
          rows.push(['追撃1回（50％・風補正前）', fmt(perTick)]);
          rows.push([`単発${dance.durationSec}秒（${ticks}回・風補正前）`, fmt(total)]);
          rows.push(['追撃の集計', '直撃合計と別計算・再使用分を含めず']);
        }
        $('damage-warnings').textContent = '';
        if (mixed.enchantRows) rows.unshift(...mixed.enchantRows);
        $('damage-breakdown').innerHTML = damageBreakdownTable(rows);
        if (!applyingTarget) updatePvpCalculator();
        return;
      }
    }
    if (!r) {
      set('dmg-r-normal', null); set('dmg-r-crit', null); set('dmg-r-double', null); set('dmg-r-strong', null);
      $('damage-expected-value').textContent = '-';
      $('damage-dps-value').textContent = '-';
      $('damage-warnings').textContent = '';
      $('damage-breakdown').innerHTML = '';
      if (!applyingTarget) updatePvpCalculator();
      return;
    }
    if (r.na) {
      set('dmg-r-normal', null); set('dmg-r-crit', null); set('dmg-r-double', null); set('dmg-r-strong', null);
      $('damage-expected-value').textContent = '-';
      $('damage-dps-value').textContent = '-';
      $('damage-warnings').textContent = r.msg || '';
      $('damage-breakdown').innerHTML = '';
      if (!applyingTarget) updatePvpCalculator();
      return;
    }
    set('dmg-r-normal', r.normal);
    set('dmg-r-crit',   r.crit);
    set('dmg-r-double', r.double);
    set('dmg-r-strong', r.strong);
    $('damage-expected-value').textContent = fmtInt(r.expected);
    $('damage-dps-value').textContent = fmtInt(r.dps ?? r.dpsPerHit);

    const warns = [];
    const selectedSkill = getSelectedSkill();
    if (selectedSkill?.damageScopeNote) warns.push(selectedSkill.damageScopeNote);
    if (selectedSkill?.attackCountBySpeed) warns.push('攻撃回数は追加攻撃速度75%ごとに1回増加、最大12回です。');
    if (lastEquipped?.disablePhysCrit && r.mode === 'phys' && $('damage-auto-sync')?.checked) warns.push('装備効果により物理クリティカルは発動しません。');
    let rows;
    if (r.mode === 'magic') {
      const inp = r.inputs;
      if (r.musketSpec) {
        
      } else if (r.dmgRange && (r.dmgRange.min || r.dmgRange.max)) {
        
      } else {
        warns.push('定義済みのスキル表記ダメージは 0 です。');
      }
      if (inp.critRate > 100) warns.push('魔法致命打率% が 100 を超えています。');
      const second = inp.secondElement;
      if ((100 - inp.enemyResist + inp.enemyWeaken) <= 0 && (!second || second.resist-second.weaken>=100)) warns.push('属性抵抗 - 弱化 が 100% 以上のため、ダメージは 0 に張り付いています。');
      const attrLabelStr = r.skillAttr ? attrLabel(r.skillAttr) + (second ? '＋'+attrLabel(second.attr) : '') : '無';
      const intBonus = inp.intBonus ?? calcIntBonus(inp.int);
      const soulBurn = r.skillId === 1870;
      rows = [
        ['命中率', `${fmt(r.hitChance)}%`],
        ['渇きの増加率', `${fmt(r.thirstBonus)}%`],
        ['実効 Lv', `${r.effectiveLv} (= ベース ${r.baseLv}${r.skillBonus ? ' + スキル+' + r.skillBonus : ''})` +
          (r.effectiveLv > 50 ? ' ★Lv50 超え (ダメージは等差式／外挿)' : '')],
        ...(r.skillId===1226 ? [['攻撃周期','0.5秒ごとに1回（5秒間で10回）']] : r.doomDayHit
          ? [['クールタイム', `${fmt(r.cooldown)} 秒`]]
          : soulBurn || r.directHit || r.demonSorceressDirectOnly ? [] : [['HIT数 / 使用間隔', `${r.attackCount || 1} HIT / ${fmt(r.interval)} 秒 (表のCT ${r.cooldown || 0} 秒)`]]),
        ['スキル属性', attrLabelStr],
        ...(second ? [
          [attrLabel(r.skillAttr)+' 基礎ダメージ',fmt(r.baseSkillDmg)],
          [attrLabel(second.attr)+' 基礎ダメージ',fmt(second.base)],
          [attrLabel(second.attr)+' 強化・抵抗・弱化',fmt(r.attrPct+second.enhanceDelta)+'% ／ '+fmt(second.resist)+'% ／ '+fmt(second.weaken)+'%'],
        ] : [[inp.tickSeconds ? '基礎ダメージ（1回）' : '表記ダメ (採用)', r.musketSpec
          ? `${fmtInt(r.musketBaseSkillDmg)} (= 武器${fmt(inp.weaponMax || inp.weaponMin)} × 適用${fmt(inp.atkApplyPct)}% × ダメージ${(1 + (inp.weaponDmgPct || 0) / 100).toFixed(3)}倍)`
          : fmtInt(r.baseSkillDmg) + ` (range ${fmt(r.dmgRange.min)}〜${fmt(r.dmgRange.max)})`]]),
        ...(r.musketSpec ? [
          ['マスケHIT構成', `本体 ${fmt(inp.mainHits)} HIT + 追加 ${fmt(inp.extraHits)} HIT × ${fmt(inp.extraScalePct)}%`],
          ['マスケDPS方式', inp.musketDpsMode === 'reload'
            ? `魔力弾 ${fmt(inp.bulletCount)} 発 / リロード ${r.musketReloadSec.toFixed(3)} 秒 (= 1発あたり ${r.musketInterval.toFixed(3)} 秒)`
            : '単発間隔'],
        ] : []),
        ['知識', fmtInt(inp.int)],
        ['知識補正係数', intBonus.toFixed(2)],
        ['知識ダメ倍率', (1 + intBonus * (inp.int / 200)).toFixed(3) + ' 倍'],
        ...(inp.command != null ? [['ケルビーの炎強化', fmt(r.attrPct) + '%'], ['突撃命令', inp.command + '%'], ['火と風の祭', inp.festival + '%']] :
          [['属性強化 (一致属性)', r.attrPct
          ? manualIce(getSelectedSkill()) ? '+'+fmt(r.attrPct)+'%' : `+${fmt(r.attrPct)}% (装備の${attrLabel(r.skillAttr)}属性強化を反映)`
          : (r.skillAttr ? '+0% (該当属性%なし)' : '— (属性なし魔法)')]]),
        ...(inp.painField != null ? [['魔力フィールドによる闇抵抗低下', inp.painField + '%']] : []),
        ['魔法ダメ%関連 合算', `+${fmt(inp.magicDmgPct + inp.alchemyLv * 2 + inp.stoneStatue + inp.mysticWater + inp.bladeOil)}% ` +
          `(魔法ダメ${fmt(r.baseMagicDmgPct || 0)}（上限${fmt(r.magicEnhanceCap)}%） + 属性${fmt(r.attrPct || 0)}${inp.command == null ? '' : ' + 突撃命令' + inp.command + ' + 火と風の祭' + inp.festival} + 錬金×2=${fmt(inp.alchemyLv * 2)} + 石像${fmt(inp.stoneStatue)} + 神秘${fmt(inp.mysticWater)} + 刃油${fmt(inp.bladeOil)})`],
        ['属性通過率', `${passPercent(inp.enemyResist, inp.enemyWeaken, inp.resistFloor).toFixed(0)}%`],
        ['最終ダメ% 倍率', (1 + inp.finalDmg / 100).toFixed(3) + ' 倍'],
        ['ブラッドレコード最終ダメ% 倍率 (外側)', (1 + (inp.bloodFieldDmg || 0) / 100).toFixed(3) + ' 倍'],
        ['Mobカット 倍率', (1 - inp.mobCut / 100).toFixed(3) + ' 倍'],
        ...(inp.diseaseStacks == null ? [] : [['疾病による爆発倍率', (1 + 2.5 * inp.diseaseStacks) + '倍'],
          ['合併症の水抵抗低下', inp.complication + '%']]),
        ...(inp.flareRate == null ? [] : [['段階補正（限界突破前）', inp.flareRate + '%']]),
        ['魔法ダメ制限 (ベース)', fmtInt(inp.capBase || 20000)],
        ['魔法限界突破固定値', fmtInt(inp.limitFlat)],
        magicLimitBreakRow(inp.limitPct),
        ...(inp.paired ? [
          ['主攻撃', '補正 ×'+fmt(inp.paired.before)+' → ヒット倍率 → 限界突破 → ×'+fmt(inp.paired.after)],
          ['追加攻撃', '主攻撃の'+fmt(100*inp.paired.extra)+'% → 限界突破'],
          ['合算後', '×'+fmt(inp.paired.total)+' → ブラッドレコード'],
        ] : []),
        ['ヒット倍率', `通常×1 / 魔法致命×${fmt(magicHitMultiplier('crit', inp))} / 魔法強打×${fmt(magicHitMultiplier('strong', inp))}`],
        ...(r.doomDayHit || soulBurn || r.skillId===1226 ? [] : [
        ...(r.directHit ? [] : [
          ['攻撃回数', r.attackCount ? fmt(r.attackCount) : '—'],
          ...(r.demonSorceressDirectOnly ? [] :
            [['1発間隔 (1/(1+攻撃速度%))', (1 / (1 + inp.attackSpd / 100)).toFixed(3) + ' 秒']]),
        ]),
        ]),
      ];
    } else {
      const inp = r.inputs;
      if ((inp.weaponMin || 0) === 0 && (inp.weaponMax || 0) === 0) {
        warns.push('武器攻撃力が 0 のため、力 × 1 のみで算出されています。');
      }
      if (inp.critRate > 100) warns.push('致命打率% が 100 を超えています。');
      if (inp.doubleCritRate > 100) warns.push('ダブクリ率% が 100 を超えています。');
      rows = [
        ['実効 Lv', `${r.effectiveLv} (= ベース ${r.baseLv}${r.skillBonus ? ' + スキル+' + r.skillBonus : ''})` +
          (r.effectiveLv > 50 ? ' ★Lv50 超え (ダメ系のみ外挿、攻撃範囲等は Lv50 で打ち止め)' : '')],
        ['武器攻撃力 (最大採用)', fmtInt(inp.weaponMax || inp.weaponMin)],
        ['力補正', (1 + inp.str / 200).toFixed(3) + ' 倍'],
        inp.clonePercent != null ? ['分身の攻撃倍率', inp.clonePercent + '%']
          : [r.ammoProc ? '発動時の物理倍率' : 'スキル表記ダメ%', fmtSignedPercent(r.skillPct)],
        ['物理ダメ% (合計)', fmtSignedPercent(inp.physDmgPct)],
        ['合算倍率', ((100 + r.skillPct + inp.physDmgPct) / 100).toFixed(3) + ' 倍'],
        ['Mob防御 (減算)', fmtInt(inp.mobDef)],
        ['最終攻撃力 倍率', (1 + inp.finalAtkPct / 100).toFixed(3) + ' 倍'],
        ['vs型別 倍率', (1 + Math.min(inp.vsTypePct, 300) / 100).toFixed(3) + ' 倍'],
        ['限界突破% 倍率', (1 + inp.limitBreakPct / 100).toFixed(3) + ' 倍'],
        ['ダメ上限 (キャップ)', `${fmtInt(physicalCap(inp))} ` +
          `(= ベース ${fmtInt(inp.physCapBase || 20000)} + 称号 ${fmtInt(inp.limitBreakFlat || 0)}${inp.graceCap ? " + 熱狂的な " + fmt(inp.graceCap) : ""})`],
        ['致命打ダメ増 倍率', (1 + inp.critDmg / 100).toFixed(3) + ' 倍'],
        ['ダブクリダメ増 倍率', (1 + inp.doubleCritDmg / 100).toFixed(3) + ' 倍'],
        ['強打ダメ増 倍率', (1 + inp.strongDmg / 100).toFixed(3) + ' 倍'],
        ['最終物理ダメ% 倍率', (1 + inp.finalPhysPct / 100).toFixed(3) + ' 倍'],
        ...physicalCapRows(r),
        ['ブラッドレコード最終ダメ% 倍率 (外側)', (1 + (inp.bloodFieldDmg || 0) / 100).toFixed(3) + ' 倍'],
        ['Mobカット 倍率', (1 - (inp.mobCut || 0) / 100).toFixed(3) + ' 倍'],
        ...(r.singleHit ? [] : [
          ['攻撃回数', r.attackCount ? fmt(r.attackCount) : '—'],
          ...(r.ammoProc ? [] : physicalTimingRows(r)),
        ]),
      ];
    }
    if (r.enchantRows) rows.unshift(...r.enchantRows);
    if (r.transFinalMultiplier > 1) rows.push(['乱斬り改 最終ダメージ', fmtSignedPercent((r.transFinalMultiplier - 1) * 100)]);
    if (r.attackRangeM != null) rows.push(['オーサムフォートレス改 攻撃範囲', fmt(r.attackRangeM) + ' m']);
    if (r.barrelAttackPct) rows.push(['バレルチューニング', fmtSignedPercent(r.barrelAttackPct)]);
    if (r.shellMasteryPct) rows.push(['シェルマスタリー', fmtSignedPercent(r.shellMasteryPct)]);
    if (r.dragonTalonPct) rows.push(['ドラゴンタロン 最終攻撃力', fmtSignedPercent(r.dragonTalonPct)]);
    if (r.antiTank) {
      rows.push(['対戦車弾 防御無視', fmt(r.antiTank.defenseIgnorePct) + '%'],
        ['対戦車弾 物理限界突破', fmtSignedPercent(r.antiTank.limitBreakPct)]);
    }
    if (r.bleed) {
      rows.push(['出血持続時間', fmt(r.bleed.durationSec) + ' 秒'],
        ['出血の基準ダメージ（砲撃1 HIT）', fmtInt(r.bleed.damageBasis)]);
    }
    if (r.shot) {
      rows.push(['砲撃本体（' + r.shot.hits + '段）', fmtInt(r.shot.expected)]);
      if (r.shot.incendiary != null) rows.push(['焼夷弾爆発（1段）', fmtInt(r.shot.incendiary)]);
    }
    if (r.chain) {
      const chain = r.chain;
      rows.push(['連鎖爆発 範囲・打撃数', fmt(chain.rangeM) + ' m / ' + chain.hitsPerTarget + ' HIT'],
        ['連鎖爆発 期待値（中心の敵1体）', fmtInt(chain.perTargetExpected)],
        ['砲撃と連鎖爆発の合計（敵1体）', fmtInt(chain.shotAndChainExpected)],
        ['連鎖爆発のみ（同条件の敵' + chain.maxTargets + '体）', fmtInt(chain.maxTargetsExpected)]);
    }
    if (r.shockwave) {
      const wave = r.shockwave;
      rows.push(
        ['衝撃波範囲', fmt(wave.rangeM) + ' m'],
        ['衝撃波期待値（1体）', fmtInt(wave.perTargetExpected)],
        ['直撃＋衝撃波（同じ敵に両方命中）', fmtInt(wave.bothHitsExpected)],
        [`衝撃波合計（${wave.maxTargets}体に命中）`, fmtInt(wave.maxTargetsExpected)],
      );
    }
    if (r.zone) {
      rows.push(['設置範囲', fmt(r.zone.rangeM) + ' m'], ['設置持続時間', fmt(r.zone.durationSec) + ' 秒']);
    }
    $('damage-warnings').innerHTML = warns.map((w) => `・${esc(w)}`).join('<br>');
    $('damage-breakdown').innerHTML = damageBreakdownTable(rows);
    if (!applyingTarget) updatePvpCalculator();
  }

  function magicLimitBreakRow(appliedPct) {
    const percent = value => `${Number(value.toFixed(3))}%`;
    const rate = percent(appliedPct);
    const input = $('dmg-in-mLimitPct');
    const bonus = lastEquipped?.__magicLimitBreak;
    if (!$('damage-auto-sync')?.checked || !input?.classList.contains('is-auto')) {
      return ['限界突破 超過%', `${rate}（手入力）`];
    }
    if (!bonus || appliedPct !== Math.round(bonus.total * 1000) / 1000) return ['限界突破 超過%', rate];
    const contributions = [['称号', bonus.title], ['装備等', bonus.equipment],
      ['潜在能力', bonus.potential], ['セット', bonus.set]]
      .filter(([, value]) => value !== 0)
      .map(([label, value]) => `${label} ${percent(value)}`);
    return ['限界突破 超過%', contributions.length ? `${rate}（${contributions.join(' + ')}）` : rate];
  }

  function siegeRotationRows(rotation, effectiveLv) {
    const rows = [['公式表のCT短縮率', '共通Lv ' + effectiveLv]];
    const pair = get => rotation.map(get).join(' / ');
    rows.push(['比較時間', pair(run => run.durationSec + ' 秒')]);
    for (const [i, skill] of rotation[0].skills.entries()) {
      rows.push([skill.name + ' 使用回数', pair(run => run.skills[i].casts)]);
      if (skill.mainHits != null) {
        rows.push([skill.name + ' 直撃HIT換算', pair(run => run.skills[i].casts * skill.mainHits)]);
      } else {
        rows.push([skill.name + ' 範囲滞在（延べ秒）', pair(run => fmt(run.skills[i].occupiedSec))]);
      }
      if (skill.waveTargets) rows.push(['衝撃波HIT（範囲内の敵）', pair(run => run.skills[i].casts * skill.waveTargets)]);
      if (skill.reachesCap) rows.push([skill.name + ' 上限到達', 'あり']);
    }
    rows.push(['直撃・衝撃波のみの期待値', pair(run => fmtInt(run.skills.reduce(
      (sum, skill) => sum + skill.casts * ((skill.mainHits == null ? 0 : skill.mainExpected) + skill.waveExpected), 0)))]);
    rows.push(['消費CP', pair(run => fmt(run.spentCp))]);
    if (Number.isFinite(rotation[0].cp)) {
      rows.push(['CP補給回数', pair(run => run.refillCount)], ['残りCP', pair(run => fmt(run.cp))]);
      if (rotation.some(run => run.cpShortage)) rows.push(['CP不足', pair(run => run.cpShortage ? 'あり' : 'なし')]);
    }
    return rows;
  }

  function physicalTimingRows(result) {
    const { activationIntervalSec, cooldownSec, effectiveCooldownSec, durationSec, hitIntervalSec, overlapUnresolved } = result.timing;
    const seconds = value => Number.isFinite(value) ? fmt(value) + ' 秒' : '—';
    const rows = [];
    if (cooldownSec > 0) rows.push(['CT (短縮後)', seconds(effectiveCooldownSec)]);
    rows.push([overlapUnresolved ? '発動間隔の下限' : '発動間隔', seconds(activationIntervalSec)]);
    if (durationSec != null && !result.zone) rows.push(['持続時間', seconds(durationSec)]);
    if (hitIntervalSec != null) rows.push(['ヒット間隔', seconds(hitIntervalSec)]);
    return rows;
  }

  function damageBreakdownTable(rows) {
    return (
      '<table><tbody>' +
      rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td class="dbd-val">${esc(String(v))}</td></tr>`).join('') +
      '</tbody></table>'
    );
  }

  function syncFromCharacter(ch, finalStats, abilities, syncedBarrelPct = 0, scrolls = []) {
    if (!ch || !finalStats || !abilities) return;
    const eq = finalStats.equipped || {};
    
    lastEquipped = eq;
    displayWeapon = { weaponMin: abilities.atkBaseMin || 0, weaponMax: abilities.atkBaseMax || 0 };
    if (eq.__meleeAttack && [16,17].includes(Number(ch.job))) {
      displayWeapon.meleeMin = eq.__meleeAttack.atkMinFlat;
      displayWeapon.meleeMax = eq.__meleeAttack.atkMaxFlat;
      displayWeapon.weaponMin -= displayWeapon.meleeMin;
      displayWeapon.weaponMax -= displayWeapon.meleeMax;
    }
    if (Number(ch.job) === 11 && !abilities.weaponName) {
      const level = Number(ch.realLv) || Number($('ch-lv')?.value) || 1;
      const [,min,max] = fistAttack.findLast(([from]) => from <= level) || fistAttack[0];
      displayWeapon.weaponMin += Math.round(min);
      displayWeapon.weaponMax += Math.round(max);
    }
    activeScrollEffects = new Map(scrolls.filter(({ def, count }) =>
      supportedScrollEffects.has(def.id) && count >= (def.id.startsWith('college_') ? 4 : 5))
      .map(({ def }) => [def.id, def.name]));
    scrollSelfMaxHp = abilities.hpMax;
    lastSkillBonus = Number(eq.skillLv) || 0;
    const auto = $('damage-auto-sync');
    if (!auto || !auto.checked) { recalc(); return; }
    isSyncing = true;
    try {
      
      const isMusket = Number(ch.job) === 21;
      const useBaseWeaponAttack = isMusket || [16, 17, 18, 19].includes(Number(ch.job));
      setIfAuto('dmg-in-weaponMin', (useBaseWeaponAttack ? abilities.atkBaseMin : abilities.atkMin) || 0);
      setIfAuto('dmg-in-weaponMax', (useBaseWeaponAttack ? abilities.atkBaseMax : abilities.atkMax) || 0);
    setIfAuto('dmg-in-attackSpd', 20 + (Number(eq.atkspd) || 0));
      const wolfForm = Number(ch.job) === 5;
      const physicalStat = wolfForm ? 'int' : 'str';
      setIfAuto('dmg-in-str', Number(eq[physicalStat]) || Number(ch.stats?.base?.[physicalStat]) || 0);
      setIfAuto('dmg-in-physDmgPct', (Number(eq.physDamagePercent) || 0) - syncedBarrelPct);
      setIfAuto('dmg-in-critRate',   eq.disablePhysCrit ? 0 : (Number(eq.physCritRate) || 0));
      setIfAuto('dmg-in-finalAtkPct', Number(eq.finalAttackPercent) || 0);
      setIfAuto('dmg-in-strongRate', Number(eq.physStrongRate) || 0);
      setIfAuto('dmg-in-critDmg',    Number(eq.physCritDamage) || 0);
      setIfAuto('dmg-in-strongDmg',  Number(eq.physStrongDamage) || 0);
      setIfAuto('dmg-in-strongCapAmplify', Number(eq.physStrongCapAmplify) || 0);
      setIfAuto('dmg-in-doubleCritDmg', Number(eq.doubleCritDamage) || 0);
      setIfAuto('dmg-in-limitBreakPct',
        (eq.__withTitleLimitBreakPhysPct != null)
          ? eq.__withTitleLimitBreakPhysPct
          : (Number(eq.limitBreakPhysPercent) || 0));
      setIfAuto('dmg-in-limitBreakFlat',
        (eq.__withTitleLimitBreakPhysFlat != null)
          ? eq.__withTitleLimitBreakPhysFlat
          : (Number(eq.limitBreakPhysFlat) || 0));
      setIfAuto('dmg-in-finalPhysPct', (Number(eq.finalPhysDamage) || 0) + (Number(eq.finalDamagePercent) || 0));
      setIfAuto('dmg-in-bloodFieldDmg', Number(eq.bloodFieldFinalDmg) || 0);
      syncPhysicalRace(target?.physicalRaceStat ?? seed?.physicalRaceStat);
      setIfAuto('dmg-in-skillCdReduce', Number(eq.skillCooldownReduce) || 0);
      const mapDamageCutPct = getCurrentMapDamageCutPct();
      setIfAuto('dmg-in-mobCut', mapDamageCutPct);

      setIfAuto('dmg-in-mWeaponMin', (isMusket ? abilities.atkBaseMin : abilities.atkMin) || 0);
      setIfAuto('dmg-in-mWeaponMax', (isMusket ? abilities.atkBaseMax : abilities.atkMax) || 0);
      setIfAuto('dmg-in-mWeaponDamagePct', Number(eq.physDamagePercent) || 0);
      
      const magicStat = wolfForm ? 'str' : 'int';
      setIfAuto('dmg-in-mInt', Number(eq[magicStat]) || Number(ch.stats?.base?.[magicStat]) || 0);
      setIfAuto('dmg-in-mCharisma', Number(eq[wolfForm ? 'con' : 'chs']) || 0);
      setIfAuto('dmg-in-mAccuracy', Number(eq.magicAccuracy) || 0);
      setIfAuto('dmg-in-mThirst', Number(eq.setThirstMaxPercent) || 0);
      const cpInput = $('dmg-in-mCurrentCp');
      if (cpInput && currentCpAuto) cpInput.value = String(abilities.cpMax);
      setIfAuto('dmg-in-mMaxCp', abilities.cpMax);
      setIfAuto('dmg-in-mDmgPct',   Number(eq.attrMagic) || 0); 
      setIfAuto('dmg-in-mWindEnhance', Number(eq.attrWind) || 0);
      syncElementWeaken(getSelectedSkill());
      setIfAuto('dmg-in-mCritRate', Number(eq.magicCritRate) || 0);
      setIfAuto('dmg-in-mCritDmg', Number(eq.magicCritDamage) || 0);
      setIfAuto('dmg-in-mStrongRate', Number(eq.magicStrongRate) || 0);
      setIfAuto('dmg-in-mStrongDmg', Number(eq.magicStrongDamage) || 0);

      const titleBonus2 = Titles.computeBonus();
      const titleMagicPct = titleBonus2.magicPct || 0;
      setIfAuto('dmg-in-mLimitPct', eq.__withTitleLimitBreakMagicPct ?? (titleMagicPct + (Number(eq.limitBreakMagicPercent) || 0)));
      setIfAuto('dmg-in-mFinalDmg', (Number(eq.finalMagicDamage) || 0) + (Number(eq.finalDamagePercent) || 0));
      setIfAuto('dmg-in-mBloodFieldDmg', Number(eq.bloodFieldFinalDmg) || 0);
      setIfAuto('dmg-in-mMobCut', mapDamageCutPct);
      setIfAuto('dmg-in-mAttackSpd', Number(eq.atkspd) || 0);
      
      setIfAuto('dmg-in-mLimitFlat', eq.__withTitleLimitBreakMagicFlat
        ?? ((Number(eq.limitBreakMagicFlat) || 0) + (titleBonus2.magicFlat || 0)));
      setIfAuto('dmg-in-mAlchemy', titleBonus2.alchemyLv || 0);
    } finally {
      isSyncing = false;
    }

    const jobId = Number($('ch-job')?.value);
    if (jobId !== currentJobId) {
      loadForJob(jobId);
    } else {
      recalc();
    }
  }

  const automaticInputs = new Set();
  function setIfAuto(id, value) {
    const node = $(id);
    if (!node) return;
    node.value = Math.round(Number(value) * 1000) / 1000;
    node.classList.add('is-auto');
    automaticInputs.add(id);
  }

  function onUserEdit(ev) {
    const t = ev.target;
    if (t?.id?.startsWith('dmg-in-ail-')) refreshDuel?.();
    if (t?.id === 'dmg-in-mobDef') manualDef = true;
    if (t?.id === 'dmg-in-mEnemyResist') manualResist = true;
    if (t?.id === 'dmg-in-mCurrentCp') currentCpAuto = false;
    if (t?.id === 'dmg-in-mCurrentCp' || t?.id === 'dmg-in-mMaxCp') refreshDuel?.();
    if (t?.id === 'dmg-in-mEnemyWeaken') weakenAuto = false;
    if (t && t.classList) t.classList.remove('is-auto');
    if (isSyncing) return;
    if (t?.id === cannonBarrelInput) recalcAll();
    else recalc();
    scheduleAutosave();
  }

  function readDamageSkillLevel(value = $('damage-skill-lv')?.value) {
    return Math.max(1, Math.min(50, Math.trunc(Number(value || 50)) || 1));
  }

  function onSkillChange() {
    const skill = getSelectedSkill();
    syncElementWeaken(skill);
    const baseLv = readDamageSkillLevel();
    if (skill) {
      syncMusketWeaponMagicDefaults(skill, baseLv + equipmentSkillBonus(skill), true);
    }
    const lvRow = skill ? interpolateAtLv(skill, baseLv + equipmentSkillBonus(skill)) : null;
    renderSkillInfo(skill, lvRow);
    recalc();
    scheduleAutosave();
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function fmt(v) { return (Math.round(Number(v) * 100) / 100).toString(); }
  function fmtSignedPercent(v) {
    const value = fmt(v);
    return (value.startsWith('-') ? '' : '+') + value + '%';
  }
  function fmtInt(v) {
    if (v == null || isNaN(v)) return '-';
    const n = Math.round(Number(v));
    return n.toLocaleString('en-US');
  }

  function init({ loadSkills = true } = {}) {
    if (initialized) return;
    initialized = true;
    const inputIds = [
      ...ailmentKeys.map(key => 'dmg-in-ail-' + key),
      'dmg-in-weaponMin','dmg-in-weaponMax','dmg-in-nonWeapon','dmg-in-str',
      'dmg-in-physDmgPct','dmg-in-vsTypePct','dmg-in-finalAtkPct','dmg-in-finalPhysPct',
      'dmg-in-bloodFieldDmg',
      'dmg-in-critRate','dmg-in-doubleCritRate','dmg-in-strongRate',
      'dmg-in-critDmg','dmg-in-doubleCritDmg','dmg-in-strongDmg','dmg-in-strongCapAmplify',
      'dmg-in-limitBreakPct','dmg-in-limitBreakFlat','dmg-in-physCapBase',
      'dmg-in-attackSpd','dmg-in-skillCdReduce','dmg-in-mobDef','dmg-in-mobCut',
      'dmg-in-ranzanDistance',
      ...Object.keys(scrollInputRows),
      ...cannonInputs,
      ...Object.keys(siegeInputDefaults),
      
      'dmg-in-mWeaponMin','dmg-in-mWeaponMax','dmg-in-mWeaponDamagePct',
      'dmg-in-mAtkApplyPct','dmg-in-mMainHits','dmg-in-mExtraHits',
      'dmg-in-mExtraScalePct','dmg-in-mBulletCount','dmg-in-mMusketDpsMode',
      'dmg-in-mCharisma','dmg-in-mAccuracy','dmg-in-mEvasion',
      'dmg-in-mCurrentCp','dmg-in-mMaxCp','dmg-in-mThirst',
      'dmg-in-mInt','dmg-in-mDmgPct','dmg-in-mWindEnhance','dmg-in-mAlchemy','dmg-in-mStoneStatue',
      'dmg-in-mMysticWater','dmg-in-mBladeOil',
      'dmg-in-mEnemyResist','dmg-in-mEnemyWeaken',
      'dmg-in-mFinalDmg','dmg-in-mBloodFieldDmg','dmg-in-mMobCut',
      'dmg-in-mCritRate','dmg-in-mCritDmg','dmg-in-mStrongRate','dmg-in-mStrongDmg',
      'dmg-in-mLimitPct','dmg-in-mLimitFlat','dmg-in-mCapBase',
      ...pairedFields, ...iceFields, ...linkFields,
      'dmg-in-mAttackSpd','dmg-in-mDmgMode',
    ];
    for (const id of inputIds) {
      const node = $(id);
      if (!node) continue;
      const ev = (node.tagName === 'SELECT') ? 'change' : 'input';
      node.addEventListener(ev, onUserEdit);
    }
    $('mapmon-to-damage')?.addEventListener('click', () => transferTarget('damage'));
    $('mapmon-to-incoming')?.addEventListener('click', () => transferTarget('incoming'));
    $('damage-skill-select')?.addEventListener('change', onSkillChange);
    $('damage-skill-lv')?.addEventListener('input', onSkillChange);
    $('damage-skill-lv')?.addEventListener('change', e => {
      const raw = e.target.value;
      e.target.value = readDamageSkillLevel();
      showCorrection('基礎SLv', raw, Number(e.target.value), '1～50');
      onSkillChange();
    });
    $('damage-auto-sync')?.addEventListener('change', () => {
      if ($('damage-auto-sync').checked) weakenAuto = true;
      recalcAll();
      scheduleAutosave();
    });

    bindDebuffs();
    if (loadSkills) loadForJob(Number($('ch-job')?.value) || 0);
  }

  function getLastResult() {
    return lastResult;
  }

  function refresh() {
    recalc();
    return lastResult;
  }

  function getState() {
    const inputs = {};
    for (const node of document.querySelectorAll('[id^="dmg-in-"]')) {
      if (linkFields.includes(node.id) && node.value === (node.tagName === 'SELECT' ? node.options[0].value : node.defaultValue)) continue;
      if ((iceFields.includes(node.id) || pairedFields.includes(node.id)) &&
          node.closest('tr')?.hidden && node.value === node.defaultValue) continue;
      inputs[node.id] = node.value;
    }
    return { auto: !!$('damage-auto-sync')?.checked, currentCpAuto, weakenAuto, skill: $('damage-skill-select')?.value || '',
      ...(target ? { manualDef, manualResist } : {}),
      ...(debuffs.auto || debuffs.rate!==100 || Object.keys(debuffs.levels).length ? {debuffs:{...debuffs,levels:{...debuffs.levels}}} : {}),
      baseLv: readDamageSkillLevel(), inputs };
  }

  async function setState(state, preparedDb) {
    displayOverrides = null;
    if (!state) return; 
    init({ loadSkills: false });
    restoreDebuffs(state.debuffs);
    const job = Number($('ch-job')?.value) || 0;
    if (preparedDb === undefined) {
      await loadForJob(job);
    } else {
      ++sokominSkillLoadRevision;
      installSkillDb(job, preparedDb);
    }
    selectTarget(null);
    
    const wasManual = (flag, id) => typeof flag === 'boolean' ? flag
      : state.inputs?.[id] != null && String(state.inputs[id]) !== ($(id).defaultValue ?? '0');
    manualDef = wasManual(state.manualDef, 'dmg-in-mobDef');
    manualResist = wasManual(state.manualResist, 'dmg-in-mEnemyResist');
    if (typeof state.auto === 'boolean') $('damage-auto-sync').checked = state.auto;
    weakenAuto = typeof state.weakenAuto === 'boolean' ? state.weakenAuto : state.inputs?.['dmg-in-mEnemyWeaken'] == null;
    currentCpAuto = typeof state.currentCpAuto === 'boolean' ? state.currentCpAuto : state.inputs?.['dmg-in-mCurrentCp'] == null;
    $('damage-skill-lv').value = readDamageSkillLevel(state.baseLv);
    const select = $('damage-skill-select');
    if ([...select.options].some((option) => option.value === state.skill)) select.value = state.skill;
    for (const node of document.querySelectorAll('[id^="dmg-in-"]')) {
      const hasZeroDefault = ['dmg-in-critDmg', 'dmg-in-strongCapAmplify',
        'dmg-in-mCritDmg', 'dmg-in-mStrongDmg', 'dmg-in-mLimitFlat'].includes(node.id) || cannonInputs.includes(node.id);
      const initial = node.tagName === 'SELECT'
        ? ([...node.options].find((option) => option.defaultSelected) || node.options[0])?.value
        : node.defaultValue;
      const value = state.inputs?.[node.id] ?? (linkFields.includes(node.id) ? initial : undefined) ?? (node.id.startsWith('dmg-in-ail-') ? '0' : undefined) ?? siegeInputDefaults[node.id]
        ?? (node.id === 'dmg-in-ranzanDistance' || Object.hasOwn(scrollInputRows, node.id) || pairedFields.includes(node.id) || iceFields.includes(node.id) ? node.defaultValue : undefined)
        ?? (hasZeroDefault ? 0 : preparedDb !== undefined ? initial : undefined);
      if (value == null) continue;
      if (node.tagName === 'SELECT') {
        if ([...node.options].some((option) => option.value === String(value))) node.value = String(value);
      } else if (Number.isFinite(Number(value))) {
        node.value = String(value);
      }
    }
    recalc();
  }

  function compare(ch, f, ab, barrel, scrolls, enemy) {
    if (!$('damage-auto-sync').checked) return { skill: 'ダメージ計算の「左パネル自動取得」がオフです' };
    if (!skillDb || currentJobId !== Number(ch.job) || !(enemy?.skill || $('damage-skill-select').value)) return {};
    const fragment = document.createDocumentFragment();
    const pane = document.querySelector('[data-tab="damage"]');
    fragment.append(pane.cloneNode(true), $('ch-job').cloneNode(true));
    for (const select of fragment.querySelectorAll('select[id]')) select.value = $(select.id).value;
    const engine = createEngine(id => fragment.getElementById(id), fragment,
      { skillDb, currentJobId, currentCpAuto, weakenAuto, debuffs, ailments:manualAilments(),
        physicalRaceStat: enemy ? enemy.physicalRaceStat : target?.physicalRaceStat });
    engine.setModel(model);
    if (enemy) {
      fragment.getElementById('damage-skill-select').value = enemy.skill;
      if (enemy.soloBoss) {
      engine.syncFromCharacter(ch, f, ab, barrel, scrolls);
        for (const id of ['dmg-in-mobCut','dmg-in-mMobCut']) fragment.getElementById(id).value = enemy.cut;
        engine.selectTarget({label:'ソロ',def:enemy.def,resist:Object.fromEntries(
          ['fire','water','wind','earth','light','dark','magic'].map(k=>[k,enemy.res]))});
      const r = engine.getLastResult();
      if (r?.mode === 'mixed' && r.attackCount > 0 && !r.singleHit) {
        const timing = r.physical.timing;
        const interval = Math.max(timing.activationIntervalSec, timing.durationSec ?? 0);
        return {dps:r.expected / interval,interval,nonOverlap:true};
      }
      return {dps:r?.dps,interval:r?.timing?.activationIntervalSec ?? r?.interval};
    }
    engine.setSupport(support);
    engine.setSupplies(supplies);
      engine.syncFromCharacter(ch,f,ab,barrel,scrolls);
      const field=id=>fragment.getElementById('dmg-in-'+id);
      for (const id of ['mobCut','mMobCut']) field(id).value=enemy.cut;
      const min=field('weaponMin').valueAsNumber, max=field('weaponMax').valueAsNumber;
      function sample(mode,weapon) {
        field('mDmgMode').value=mode;
        field('weaponMax').value=weapon;
        engine.selectTarget(enemy);
        return engine.getLastResult();
      }
      return {skillLv:$('damage-skill-lv').value,r:sample('avg',(min+max)/2),low:sample('min',min)};
    }
    engine.syncFromCharacter(ch, f, ab, barrel, scrolls);
    const result = engine.getLastResult();
    const name = $('damage-skill-select').selectedOptions[0]?.textContent;
    return { skill: result ? name : name + '（ダメージ計算対象外）',
      context: result && JSON.stringify([currentJobId, getState(), target, getCurrentMapSubInfo()]),
      expected: result?.expected, dps: result?.dps ?? result?.dpsPerHit };
  }

  let sokominSkillLoadRevision = 0;
  return { init, compare, setModel, getModel: () => model, readAilments, resetAilments, getFirstCast: () => firstCast,
    duelCp: () => currentCpAuto || supplies?.active('heart') || !$('dmg-in-mCurrentCp').value.trim()
      ? undefined : Number($('dmg-in-mCurrentCp').value), selectTarget, setSupport: value => { support = value; }, setSupplies: value => { supplies = value; }, syncFromCharacter, loadForJob, getLastResult, refresh, getState, setState,
    getAutomaticInputs: () => [...automaticInputs].filter(id => $(id)?.classList.contains('is-auto')),
    graceExcluded: () => excludesGrace(getSelectedSkill()),
    skillStatus() {
      const skill = getSelectedSkill();
      if (!skill) return 'スキル選択なし';
      if (lastResult) return '選択スキルの期待値を計算（基礎SLv＋スキル補正）';
      if (standaloneRate(skill) || specialOnly(skill.id)) return '専用の効果欄で計算するため通常の期待値には含めません';
      if (!skill.hasPhysDmgPct && !skill.hasMagicDmgRange && !musketSpecForSkill(skill))
        return '物理・魔法ダメージの表記がないため計算対象外です';
      return '計算条件を満たしていません。ダメージ計算の表示をご覧ください。';
    },
    prepareState, fetchSkillDb, getSkillDb: () => skillDb, barrelAttackPct, resetCannonInputs, resetRanzanDistance, resetScrollInputs };
  }
}
