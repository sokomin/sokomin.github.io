const SOKOMIN_BASE = 'https://sokomin.github.io/';
const KNIGHT_SKILL_NAMES = `
<script>
  if (typeof SS !== 'undefined') {
    if (SS[5]?.[0] === 'ストレートクラッカー') SS[5][0] = 'ミラージュストライク';
    if (SS[58]?.[0] === 'クロスクラッカー') SS[58][0] = 'ミラージュバースト';
  }
<\/script>`;
const MAID_SKILL_NAMES = `
<script>
  if (typeof SS !== 'undefined') {
    if (SS[14]?.[0] === 'ブルームスパイラル') SS[14][0] = '燃える心';
    if (SS[52]?.[0] === 'サイクロンブルーム') SS[52][0] = '燃え上がる心';
  }
<\/script>`;
const MUSKET_AWAKENING_ROWS = `
<script>
  JN[5] = 'アルティメットインフォサー';
  SS[6][0] = 'ロープアクション';
  SS[14][0] = 'チップフォーユー';
  Object.assign(SS, {
    51: ["フォーカシングアラウンド", 6, 5, 50, 0, 50, 0, 1, 0, 1, 0, 1, 627],
    52: ["キングメイト", 6, 11, 50, 0, 50, 0, 1, 0, 1, 0, 1, 608],
    53: ["クロスレンジ", 6, 12, 50, 0, 50, 0, 1, 0, 1, 0, 1, 609],
    54: ["エクスプローシブデバイス", 6, 15, 50, 0, 50, 0, 1, 0, 1, 0, 1, 885],
    55: ["カーテンタイム", 6, 7, 50, 0, 50, 0, 1, 0, 1, 0, 1, 765],
    56: ["ヘビーバミングオプレス", 6, 9, 50, 0, 50, 0, 1, 0, 1, 0, 1, 886],
    57: ["ターゲットマーク", 6, 3, 50, 0, 50, 0, 1, 0, 1, 0, 1, 624],
    58: ["グラインディングポイント", 6, 18, 50, 0, 50, 0, 1, 0, 1, 0, 1, 615],
    59: ["ドゥームズデー", 6, 20, 50, 0, 50, 0, 1, 0, 1, 0, 1, 618]
  });
<\/script>`;
const NECRO_AWAKENING_ROWS = `
<script>
  Object.assign(SS, {
    2: ["恐怖の幻影", 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    3: ["死霊術", 3, 2, 6, 0, 0, 0, 0, 0, 0, 0, 0],
    4: ["不淨な力", 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    5: ["死の香り", 5, 37, 12, 12, 12, 0, 0, 0, 0, 0, 0],
    9: ["奇妙な裁縫", 4, 8, 6, 14, 3, 0, 0, 0, 0, 0, 0],
    10: ["吸血の呪い", 5, 4, 6, 7, 18, 0, 0, 0, 0, 0, 0],
    11: ["嫌み", 2, 1, 3, 2, 3, 0, 0, 0, 0, 0, 0],
    14: ["悪言", 4, 12, 6, 48, 6, 0, 0, 0, 0, 0, 0],
    15: ["無気力化", 5, 24, 12, 19, 6, 0, 0, 0, 0, 0, 0],
    16: ["苦痛の呪い", 2, 1, 6, 0, 0, 0, 0, 0, 0, 0, 0],
    17: ["呪われた球体", 3, 16, 6, 11, 3, 0, 0, 0, 0, 0, 0],
    20: ["荒廃化", 5, 37, 12, 12, 12, 0, 0, 0, 0, 0, 0],
    21: ["ライフスティール", 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    22: ["怨霊捕食", 1, 2, 3, 6, 3, 0, 0, 0, 0, 0, 0],
    24: ["烈火の怒り", 4, 8, 6, 23, 12, 17, 6, 0, 0, 0, 0],
    51: ["古代死霊術", 6, 3, 50, 0, 50, 0, 1, 0, 1, 0, 1],
    52: ["不淨な冒涜", 6, 4, 50, 0, 50, 0, 1, 0, 1, 0, 1],
    53: ["パフュームオブデス", 6, 5, 50, 0, 50, 0, 1, 0, 1, 0, 1],
    54: ["苦痛の円陣", 6, 16, 50, 0, 50, 0, 1, 0, 1, 0, 1],
    55: ["呪われた宝珠", 6, 17, 50, 0, 50, 0, 1, 0, 1, 0, 1],
    56: ["不淨な荒廃化", 6, 20, 50, 0, 50, 0, 1, 0, 1, 0, 1],
    57: ["デビルミラージュ", 6, 6, 50, 0, 50, 0, 1, 0, 1, 0, 1],
    58: ["ダメージリンク", 6, 7, 50, 0, 50, 0, 1, 0, 1, 0, 1],
    59: ["闇よりの使徒", 6, 8, 50, 0, 50, 0, 1, 0, 1, 0, 1]
  });
<\/script>`;
const CANONNER_AWAKENINGS = [
  { name: 'デマイズモンガー', ids: [2074, 2075, 2076] },
  { name: 'ソリタリィフォース', ids: [2078, 2079, 2080] },
  { name: 'スィージブロッサム', ids: [2082, 2083, 2084] },
];
const CANONNER_AWAKENING_START = 60;
const CANONNER_NORMAL_START = 26;

async function buildCannonerSkillRows(DamageCalc) {
  const current = DamageCalc.getSkillDb();
  const db = current?.jobId === 25 && current.normal && current.awake
    ? current : await DamageCalc.fetchSkillDb(25);
  const normal = new Map(db?.normal?.skills.map((skill) => [skill.id, skill]));
  const awake = new Map(db?.awake?.skills.map((skill) => [skill.id, skill]));
  const normalRows = Array.from({ length: 25 }, (_, index) => normal.get(2048 + index));
  const awakeRows = CANONNER_AWAKENINGS.flatMap(({ ids }) => ids.map((id) => awake.get(id)));
  if ([...normalRows, ...awakeRows].some((skill) => !skill)) throw Error('スキルデータを読み込めません');
  const indices = new Map(normalRows.map(({ name }, index) => [name, CANONNER_NORMAL_START + index]));
  const makeRow = (skill, isAwake) => {
    const row = [skill.name, isAwake ? 6 : skill.difficulty, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const requirements = [...skill.prerequisites.matchAll(/([^\[\]]+)\[(\d+)\]/g)];
    requirements.forEach(([, name, level], index) => {
      const prerequisite = indices.get(name.trim());
      if (prerequisite == null || index > 4) throw Error('スキルの前提を読み込めません');
      row[2 + index * 2] = prerequisite;
      row[3 + index * 2] = Number(level);
    });
    return row;
  };
  const rows = Object.fromEntries([
    ...normalRows.map((skill, index) => [CANONNER_NORMAL_START + index, makeRow(skill, false)]),
    ...awakeRows.map((skill, index) => [CANONNER_AWAKENING_START + index, makeRow(skill, true)]),
  ]);
  const names = CANONNER_AWAKENINGS.map(({ name }) => name);
  return `<script>Object.assign(SS, ${JSON.stringify(rows).replaceAll('<', '\\u003c')});
    JN.splice(6, 3, ...${JSON.stringify(names)});<\/script>`;
}

export async function buildSkillSrcdoc(m, layout, {
  DamageCalc, SKILL_SIM_BASE, SKILL_LAYOUTS, SKILL_BRIDGE_CHANNEL, SKILL_TRANS_TYPE_IDS, SKILL_TRANS_LEVEL_IDS,
}) {

  const baseUrl = `${SKILL_SIM_BASE}skill_${m.file}2023.html`;
  const fullUrl = baseUrl + (m.isBack ? '?' : '');
  const canonner = m.stateKey === 'canonner';
  const necro = layout === SKILL_LAYOUTS.get('necro');
  const pairedAwakenings = necro || ['priest', 'lancer', 'wizard', 'tamer', 'musket'].includes(m.file)
    || (m.file === 'captain' && !m.isBack);
  const layoutRows = necro ? NECRO_AWAKENING_ROWS : layout ? MUSKET_AWAKENING_ROWS : '';
  const [res, canonnerRows] = await Promise.all([
    fetch(fullUrl, { signal: AbortSignal.timeout(20000) }),
    canonner ? buildCannonerSkillRows(DamageCalc) : '',
  ]);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${fullUrl}`);
  const html = await res.text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const mb  = doc.querySelector('.main-background');
  if (!mb) throw new Error('.main-background not found in ' + fullUrl);
  const fruit = mb.querySelector('#MQ1Skill');
  if (fruit?.options.length === 11) {
    fruit.setAttribute('aria-label', '天上界スキル報酬・技術の実');
    fruit.options[10].textContent = '10（技術の実 +1000）';
  }
  for (const result of mb.querySelectorAll('#SkillLvText, #SkillLvText_M')) {
    const label = result.previousSibling;
    if (label?.nodeType === Node.TEXT_NODE) label.textContent = label.textContent.replace('レベル:', '必要Lv:');
  }

  const backFix = m.isBack ? `
<script>
  (function () {
    var i1 = document.getElementById('id1');
    var i26 = document.getElementById('id26');
    if (i1)  { i1.selectedIndex = 0; if (i1.options[0])  i1.options[0].disabled = false; }
    if (i26) { i26.selectedIndex = 1; if (i26.options[0]) i26.options[0].disabled = true; }
    if (typeof SkillRefresh === 'function') SkillRefresh();
  })();
<\/script>` : '';

  const skillBridge = `
<script>
  (function () {
    var CHANNEL = ${JSON.stringify(SKILL_BRIDGE_CHANNEL)};
    var FILE = ${JSON.stringify(m.stateKey ?? m.file)};
    if (window.skillScriptFailed || typeof JN === 'undefined' || typeof SS === 'undefined' ||
        typeof SkillRefresh !== 'function' || typeof jQuery !== 'function') {
      send('load-error');
      return;
    }
    var LAYOUT = ${JSON.stringify(layout)};
    var TRANS_TYPES = ${JSON.stringify(SKILL_TRANS_TYPE_IDS)};
    var TRANS_LEVELS = ${JSON.stringify(SKILL_TRANS_LEVEL_IDS)};
    var awakeningIds = ${JSON.stringify(canonner
      ? CANONNER_AWAKENINGS.map((_, index) => CANONNER_AWAKENING_START + 3 * index)
      : pairedAwakenings ? [51, 54, 57, 60, 63, 66]
      : m.file === 'opticalist' && m.isBack ? [60, 63, 66] : [])};
    var sendTimer = null;
    var initialState;
    var lastState;

    function selectedIndex(id) {
      var el = document.getElementById(id);
      return el ? el.selectedIndex : 0;
    }
    function capture() {
      var state = {
        rebirth: selectedIndex('Rebirth'),
        mq1: selectedIndex('MQ1Skill'),
        mq2: selectedIndex('MQ2Skill'),
        questBonus: '', ids: {}, trans: {}
      };
      if (LAYOUT) state.layout = LAYOUT;
      var a21 = document.querySelector('input[name="a21"]');
      if (a21) state.questBonus = String(a21.value || '').slice(0, 64);
      for (var n = 1; n <= 68; n++) {
        var skill = document.getElementById('id' + n);
        if (skill) state.ids[n] = skill.selectedIndex;
      }
      TRANS_TYPES.concat(TRANS_LEVELS).forEach(function (id) {
        var el = document.getElementById('id' + id);
        if (el) state.trans[id] = el.selectedIndex;
      });
      return state;
    }
    function setIndex(id, value) {
      var el = document.getElementById(id);
      if (!el || !el.options || !el.options.length) return;
      var index = Math.max(0, Math.min(el.options.length - 1, Math.floor(Number(value) || 0)));
      el.selectedIndex = index;
    }
    function restore(state) {
      state = state && typeof state === 'object' ? state : {};
      if (awakeningIds.length && typeof SkillReset === 'function') SkillReset();
      setIndex('Rebirth', state.rebirth);
      setIndex('MQ1Skill', state.mq1);
      setIndex('MQ2Skill', state.mq2);
      var a21 = document.querySelector('input[name="a21"]');
      if (a21) a21.value = String(state.questBonus || '').slice(0, 64);
      for (var n = 1; n <= 68; n++) setIndex('id' + n, state.ids && state.ids[n]);
      if (awakeningIds.length && typeof Awake === 'function') {
        var exclusiveSkills = awakeningIds.filter(function (id) {
          return selectedIndex('id' + id) === 1;
        });
        if (exclusiveSkills.length === 1) Awake(exclusiveSkills[0]);
      }
      TRANS_TYPES.forEach(function (id) {
        setIndex('id' + id, state.trans && state.trans[id]);
        try { if (typeof CalcTransType === 'function') CalcTransType(id); } catch (e) {}
      });
      TRANS_LEVELS.forEach(function (id) {
        setIndex('id' + id, state.trans && state.trans[id]);
        try { if (typeof CalcTransPoint === 'function') CalcTransPoint(id); } catch (e) {}
      });
      try { if (typeof SkillRefresh === 'function') SkillRefresh(); } catch (e) {}
    }
    function send(type, state) {
      parent.postMessage({ channel: CHANNEL, type: type, file: FILE, state: state }, '*');
    }
    function sendStateSoon() {
      clearTimeout(sendTimer);
      sendTimer = setTimeout(function () {
        var state = capture();
        var value = JSON.stringify(state);
        if (value === lastState) return;
        lastState = value;
        send('state', state);
      }, 0);
    }
    window.addEventListener('message', function (event) {
      if (event.source !== parent) return;
      var msg = event.data;
      if (!msg || msg.channel !== CHANNEL || msg.file !== FILE) return;
      if (msg.type === 'mq2-limit') {
        var select = document.getElementById('MQ2Skill');
        if (select) Array.from(select.options).forEach(function (option, index) {
          option.disabled = index > msg.limit;
        });
        return;
      }
      if (msg.type !== 'restore') return;
      if (msg.state?.layout !== LAYOUT) return;
      clearTimeout(sendTimer);
      restore(msg.state ?? initialState);
      lastState = JSON.stringify(capture());
    });
    document.addEventListener('change', sendStateSoon);
    document.addEventListener('input', sendStateSoon);
    document.addEventListener('click', sendStateSoon);
    function ready() {
      var bonus = document.querySelector('input[name="a21"]');
      if (bonus) {
        bonus.type = 'number';
        bonus.step = '1';
        bonus.addEventListener('change', function () {
          if (!Number.isSafeInteger(bonus.valueAsNumber)) bonus.value = '';
        });
      }
      initialState = capture();
      lastState = JSON.stringify(initialState);
      send('ready', initialState);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
    else ready();
  })();
<\/script>`;

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=960">
<base href="${baseUrl}">
<link rel="stylesheet" href="https://fonts.googleapis.com/icon?family=Material+Icons">
<link rel="stylesheet" href="${SOKOMIN_BASE}material.indigo-pink.min.css">
<link rel="stylesheet" href="${SOKOMIN_BASE}styles.css">
<script>
  window.addEventListener('error', function (event) {
    if (event.target instanceof HTMLScriptElement) window.skillScriptFailed = true;
  }, true);
<\/script>
<script src="${SOKOMIN_BASE}design/jquery-3.4.1.min.js"><\/script>
<script>var rswitch = true;<\/script>
<script src="js2023/skill_${m.file}.js"><\/script>${m.isBack ? '' : ({ knight: KNIGHT_SKILL_NAMES, maid: MAID_SKILL_NAMES })[m.file] ?? ''}${layoutRows}${canonnerRows}
<style>
  html, body { margin: 0; padding: 0; background: #f7f3ea; }
  .main-background {
    background: url("${SOKOMIN_BASE}design/bg-base-01.png") repeat top left !important;
    background-size: auto !important;
    padding: 12px 8px 24px; min-height: 0;
  }
</style>
</head>
<body>
${mb.outerHTML}${backFix}${skillBridge}
</body>
</html>`;
}
