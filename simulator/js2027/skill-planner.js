(() => {
  'use strict';
  const root = document.getElementById('sp-planner');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const all = (selector, node = root) => [...node.querySelectorAll(selector)];
  const fmt = n => n.toLocaleString('ja-JP');
  const normalize = text => text.normalize('NFKC').toLowerCase()
    .replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96));
  const slots = all('.sp-trans').map(row => {
    const [grade, lv] = all('select', row);
    return { grade, lv, cost: row.querySelector('.sp-cost') };
  });
  const transUnlock = [900, 1000, 1200, 1100, 900];
  const transSP = [
    [2000, 2100, 2300, 2500, 2700, 2900, 3100, 3300, 3500, 3700,
      3900, 4100, 4300, 4500, 4700, 4900, 5100, 5300, 5500, 5700],
    [30000],
    [2000, 2100, 2200, 2400, 2500, 3000, 3500, 4500, 5500, 6000,
      7000, 8000, 9000, 10000, 11000, 12000, 13000, 14000, 15000, 16000]
  ];
  const rows = all('.sp-row').map(row => {
    const d = row.dataset;
    const name = row.querySelector('.sp-name');
    const branch = row.closest('.sp-group').querySelector('h4');
    const search = [name.textContent, d.aliases, branch ? branch.textContent : ''].map(normalize).join(' ');
    return {
      row, key: +d.key, job: d.job, group: +d.group, kind: d.kind, rank: +d.rank, search, name,
      needs: d.needs ? d.needs.split(',').map(t => t.split(':').map(Number)) : [],
      max: row.querySelector('.sp-max'), lv: row.querySelector('.sp-level'),
      detail: row.querySelector('.sp-need'), info: row.querySelector('.sp-info'),
      auto: row.querySelector('.sp-auto'), cost: row.querySelector('.sp-cost'),
      reason: row.querySelector('.sp-reason'), passive: row.querySelector('.sp-passive-state')
    };
  });
  const byKey = new Map(rows.map(r => [r.key, r]));
  const jobs = [...$('sp-start').options].map(o => o.value);
  const url = new URLSearchParams(location.search);
  const given = url.get('job');
  const start = jobs.includes(given) ? given : jobs[0];
  const initial = job => rows.find(r => r.job === job && !r.group).key;
  const members = group => rows.filter(r => r.group === group && r.lv);
  const storageKey = 'redstone.skills.' + root.dataset.pair;
  const undo = [];
  const blank = job => ({job, branch:0, level:{}, rebirth:0, mq1:0, mq2:0, quest:0, goal:0,
    trans: slots.map(() => [0, 0])});
  let state = blank(start);
  const display = (id, value) => { $(id).textContent = value; };
  const notice = text => display('sp-note', text);
  const int = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
  const isObject = x => x && typeof x === 'object' && !Array.isArray(x);
  const signature = x => Object.keys(x).sort().join('|');

  function locked(r, s) {
    if (!r.group || !s.branch || r.group === s.branch) return '';
    if (byKey.get(s.branch).job !== r.job) return 'もう一方の職では同時に覚醒できません。';
    if (r.kind === 'exclusive') return 'この系統を選んだときだけ習得できます。';
    if (!members(s.branch).every(x => s.level[x.key])) return '選んだ系統の3種を先に習得してください。';
    return '';
  }

  function valid(s) {
    if (!isObject(s) || signature(s) !== signature(blank(start)) || !jobs.includes(s.job) ||
        (s.branch !== 0 && byKey.get(s.branch)?.kind !== 'passive') || !isObject(s.level) ||
        !int(s.rebirth, 0, 5) || !int(s.mq1, 0, 10) || !int(s.mq2, 0, 20) ||
        !int(s.quest, -99999999, 99999999) || !int(s.goal, 0, 999999) ||
        !Array.isArray(s.trans) || s.trans.length !== slots.length ||
        !s.trans.every(v => Array.isArray(v) && v.length === 2 && int(v[0], 0, 2) &&
          int(v[1], 0, transSP[v[0]].length))) return false;
    return Object.entries(s.level).every(([k, n]) => {
      const r = byKey.get(+k);
      return r && r.lv && k === String(r.key) && int(n, 1, r.group ? 1 : 50) &&
        (!r.group || (s.branch && !locked(r, s)));
    });
  }

  function calculate(s) {
    const level = new Map(), reasons = new Map(), cost = new Map();
    function need(k, n, reason) {
      if (reason) {
        if (!reasons.has(k)) reasons.set(k, []);
        reasons.get(k).push([reason, n]);
      }
      if ((level.get(k) || 0) >= n) return;
      level.set(k, n);
      for (const [base, lv] of byKey.get(k).needs) need(base, lv, byKey.get(k).name.textContent);
    }
    need(initial(s.job), 1, '初期スキル');
    if (s.branch) {
      need(s.branch, 1);
      for (const r of members(s.branch)) {
        if (r.kind === 'exclusive') {
          for (const [base, n] of r.needs) need(base, n, '覚醒条件');
        }
      }
    }
    for (const [k, n] of Object.entries(s.level)) need(+k, n);
    let normal = -1, awake = 0, bottles = 0, trans = 0, unlock = s.branch ? 300 : 1;
    for (const [key, n] of level) {
      const r = byKey.get(key);
      if (r.kind === 'normal') {
        const value = [0, 0, 1, 5, 20, 45][r.rank] + r.rank * n * (n + 1) / 2;
        normal += value;
        cost.set(key, value - Number(key === initial(s.job)));
      } else if (r.lv) {
        const own = r.group === s.branch;
        cost.set(key, own ? 3500 : 7000);
        awake += cost.get(key);
        if (r.kind !== 'exclusive') bottles += own ? 2 : 4;
      }
    }
    const perSlot = s.trans.map(([grade, n], i) => {
      if (n) unlock = Math.max(unlock, transUnlock[i]);
      const value = transSP[grade].slice(0, n).reduce((sum, sp) => sum + sp, 0);
      trans += value;
      return value;
    });
    const grant = 50 * s.rebirth * (s.rebirth + 1) + 100 * s.mq1 +
      1000 * s.mq2 + 4000 * Math.floor(s.mq2 / 5) + s.quest;
    const total = normal + awake + trans;
    const required = total + 1 - grant;
    const available = n => n < 100 ? n * (n + 3) / 2 : 5049 + 100 * (n - 99);
    let min = required > 5049 ? 99 + Math.ceil((required - 5049) / 100) : 1;
    while (available(min) < required) min++;
    return {level, cost, reasons, normal, awake, bottles, perSlot, trans, unlock, grant, total,
      min:Math.max(min, unlock), rest:available(s.goal) - required};
  }

  const groups = all('.sp-group, .sp-job, .sp-block');
  const search = $('sp-search'), filterJob = $('sp-job'), learned = $('sp-only');
  function filter() {
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    let hits = 0;
    for (const r of rows) {
      r.row.hidden = (filterJob.value && filterJob.value !== r.job) ||
        (learned.checked && !r.row.classList.contains('sp-picked')) ||
        !words.every(word => r.search.includes(word));
      if (!r.row.hidden) hits++;
    }
    for (const g of groups) g.hidden = !g.querySelector('.sp-row:not([hidden])');
    display('sp-hits', hits ? hits + ' / ' + rows.length + '件' : '該当なし');
    $('sp-clear').hidden = !words.length && !filterJob.value && !learned.checked;
  }
  function clearFilter() {
    search.value = filterJob.value = '';
    learned.checked = false;
    filter();
  }

  function show() {
    const result = calculate(state);
    const {normal, awake, bottles, trans, unlock, grant, total, min, rest} = result;
    for (const suffix of ['', '_M']) {
      display('SkillPointText' + suffix, fmt(total));
      display('SkillLvText' + suffix, fmt(min));
    }
    $('sp-undo').disabled = !undo.length;
    $('sp-rest').hidden = !state.goal;
    $('sp-rest').classList.toggle('sp-short', rest < 0 || state.goal < unlock);
    display('sp-rest', (rest < 0 ? '不足 ' : '残り ') + fmt(Math.abs(rest)) + ' SP' +
      (state.goal < unlock ? '（Lv' + unlock + 'で解放）' : ''));
    root.querySelector('.sp-summary').hidden = !total && !state.branch;
    display('sp-costs', '通常 ' + fmt(normal) + '　覚醒 ' + fmt(awake) + '　超越 ' + fmt(trans) + ' SP');
    display('sp-condition', [state.branch ? '硝子ビン ' + bottles + '個' : '',
      trans && state.rebirth < 3 ? '超越は3転以上で解放' : ''].filter(Boolean).join('　'));
    display('sp-trans-sum', fmt(trans) + ' SP');
    display('sp-rewards', (grant > 0 ? '＋' : '') + fmt(grant) + ' SP');
    $('sp-start').value = state.job;
    $('sp-type').value = String(state.branch);
    $('Rebirth').value = String(state.rebirth);
    $('MQ1Skill').value = String(state.mq1);
    $('MQ2Skill').value = String(state.mq2);
    $('sp-quest').value = String(state.quest);
    $('sp-goal').value = String(state.goal || '');
    for (const section of all('.sp-job')) {
      section.classList.toggle('sp-first', section.dataset.class === state.job);
    }
    for (const r of rows) {
      const n = result.level.get(r.key) || 0;
      r.row.classList.toggle('sp-picked', n > 0);
      if (!r.lv) {
        r.passive.textContent = n ? '習得済み' : '専用パッシブ';
        continue;
      }
      const message = locked(r, state);
      const mandatory = result.reasons.get(r.key) || [];
      const required = mandatory.reduce((m, pair) => Math.max(m, pair[1]), 0);
      r.lv.value = String(n);
      r.lv.disabled = r.max.disabled = Boolean(message);
      r.cost.textContent = fmt(result.cost.get(r.key) || 0);
      r.auto.hidden = n <= (state.level[r.key] || 0);
      r.auto.textContent = r.key === initial(state.job) && n === 1 ? '初期' : '自動';
      r.reason.textContent = message || (required ?
        '必要なSLv　' + mandatory.map(([why, lv]) => why + '［' + lv + '］').join('、') : '');
      r.detail.classList.toggle('sp-lock', Boolean(message));
    }
    slots.forEach((el, i) => {
      const [grade, n] = state.trans[i];
      el.grade.value = String(grade);
      setOptions(el.lv, transSP[grade].length);
      el.lv.value = String(n);
      el.cost.textContent = fmt(result.perSlot[i]);
    });
    filter();
    return result;
  }

  function commit(next, message = '') {
    if (!valid(next)) {
      show();
      notice('この組み合わせでは習得できません。各スキルの「条件」をご覧ください。');
      return;
    }
    if (JSON.stringify(next) !== JSON.stringify(state)) {
      undo.push(state);
      if (undo.length > 80) undo.shift();
      state = next;
    }
    notice(message);
    return show();
  }
  function change(r, n) {
    const next = {...state, level:{...state.level}};
    if (r.group && n && !next.branch) next.branch = r.group;
    if (n) next.level[r.key] = n;
    else delete next.level[r.key];
    let removed = false;
    if (r.group && !n) {
      for (const other of rows) {
        if (next.level[other.key] && locked(other, next)) {
          delete next.level[other.key];
          removed = true;
        }
      }
    }
    const result = commit(next, removed ? '条件を満たさなくなった別系統のスキルを外しました。' : '');
    if ((result?.level.get(r.key) || 0) > n) {
      detail(r, true);
      notice(r.name.textContent + 'は必要なSLvを維持します。');
    }
  }
  function detail(r, open) {
    r.info.hidden = !open;
    r.detail.setAttribute('aria-expanded', String(open));
  }
  function setOptions(select, max) {
    if (select.options.length === max + 1) return;
    const fragment = document.createDocumentFragment();
    for (let n = 0; n <= max; n++) fragment.append(new Option(String(n), String(n)));
    select.replaceChildren(fragment);
  }
  for (const r of rows) {
    if (!r.lv) continue;
    setOptions(r.lv, r.group ? 1 : 50);
    r.lv.onchange = () => change(r, +r.lv.value);
    r.max.onclick = () => change(r, r.group ? 1 : 50);
    r.detail.onclick = () => detail(r, r.info.hidden);
    detail(r, false);
    r.lv.hidden = r.detail.hidden = false;
    for (const link of all('a', r.info)) {
      link.addEventListener('click', () => {
        const target = byKey.get(+link.hash.slice(4));
        if (!target) return;
        if (target.row.hidden) clearFilter();
        detail(target, true);
        target.detail.focus({preventScroll:true});
      });
    }
  }
  slots.forEach((el, i) => {
    function update(reset) {
      const trans = state.trans.slice();
      trans[i] = [+el.grade.value, reset ? 0 : +el.lv.value];
      commit({...state, trans});
    }
    el.grade.onchange = () => update(true);
    el.lv.onchange = () => update(false);
  });
  $('sp-type').onchange = event => {
    const branch = +event.target.value;
    if (branch === state.branch) return;
    const level = Object.fromEntries(Object.entries(state.level).filter(([k]) => !byKey.get(+k).group));
    const dropped = Object.keys(level).length < Object.keys(state.level).length;
    commit({...state, branch, level}, dropped ? 'これまでの覚醒スキルを外しました。「元に戻す」で取り消せます。' : '');
  };
  $('sp-start').onchange = event => commit({...state, job:event.target.value});
  for (const [id, key] of [['Rebirth','rebirth'], ['MQ1Skill','mq1'], ['MQ2Skill','mq2']]) {
    $(id).onchange = event => commit({...state, [key]:+event.target.value});
  }
  for (const [id, key] of [['sp-goal','goal'], ['sp-quest','quest']]) {
    const field = $(id);
    field.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) field.blur();
    });
    field.onchange = () => {
      const text = normalize(field.value).replace('−', '-').trim();
      const n = Number(text);
      const good = key === 'goal' ? /^\d+$/.test(text) && int(n, 1, 999999) :
        /^[+-]?\d+$/.test(text) && int(n, -99999999, 99999999);
      if (text && !good) {
        field.value = String(state[key] || (key === 'goal' ? '' : 0));
        notice(key === 'goal' ? '目標Lvには1～999999の整数を入力してください。' :
          'クエスト補正は符号を除いて8桁までの整数で入力してください。');
        return;
      }
      commit({...state, [key]:n});
    };
  }
  $('sp-undo').onclick = () => {
    if (!undo.length) return;
    state = undo.pop();
    show();
    notice('直前の変更を取り消しました。');
  };
  $('sp-again').onclick = $('sp-reset').onclick = () => {
    commit({...blank(state.job), quest:state.quest, trans:state.trans, goal:state.goal},
      '通常・覚醒と転生・天上界・MQ2を初期化しました。超越とクエスト補正は残しています。');
  };
  $('sp-save').onclick = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({version:1, tree:root.dataset.tree, state}));
      notice('このブラウザーにスキル振りを保存しました。');
    } catch {
      notice('保存できません。ブラウザーの設定と空き容量をご確認ください。');
    }
  };
  $('sp-load').onclick = () => {
    let text;
    try {
      text = localStorage.getItem(storageKey);
    } catch {
      notice('ブラウザーの設定で保存したデータを読み込めません。');
      return;
    }
    if (text === null) return notice('このブラウザーには保存したスキル振りがありません。');
    let saved;
    try { saved = JSON.parse(text); } catch { saved = null; }
    if (!isObject(saved) || saved.version !== 1 || saved.tree !== root.dataset.tree || !valid(saved.state)) {
      return notice('現在のスキル構成に合わないデータです。今の振り分けを維持しました。');
    }
    commit(saved.state, 'スキル振りを読み込みました。');
  };
  search.oninput = filter;
  filterJob.onchange = learned.onchange = filter;
  $('sp-clear').onclick = () => {
    clearFilter();
    search.focus();
  };
  root.classList.add('sp-ready');
  for (const el of all('.sp-totals, .sp-controls, .sp-trans, #sp-foot')) el.hidden = false;
  function openSection(hash) {
    const id = hash.slice(1);
    if (id === 'sp-transcend' || id === 'sp-help') $(id).open = true;
    if (id === 'sp-normal' || id === 'sp-awake') {
      if ($(id).hidden) clearFilter();
    }
  }
  root.querySelector('.sp-nav').addEventListener('click', event => {
    if (event.target.hash) openSection(event.target.hash);
  });
  window.addEventListener('hashchange', () => openSection(location.hash));
  show();
  openSection(location.hash);
})();
