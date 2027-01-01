(() => {
  'use strict';
  const root = document.querySelector('.rs27-skills[data-mode]');
  if (!root) return;
  const awake = root.dataset.mode === 'awake';
  const jobId = Number(root.dataset.jobId || '7');
  const jobLabel = root.dataset.jobLabel || '追放天使';
  const pageJob = root.dataset.pageJob || 'angel';
  const first = awake ? 0 : 1;
  const maximum = 999999;
  const panels = new Map();
  const index = root.querySelector('.rs27-index');
  const decimal = new Intl.NumberFormat('ja-JP', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const signed = new Intl.NumberFormat('ja-JP', { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });
  const range = pair => pair.map(x => decimal.format(x)).join('～');
  const asLevel = n => awake ? n + 1 : n;
  const labelFor = n => (awake ? '補正＋' : 'SLv') + n;
  let selected = first;
  let active = null;
  let pairing = null;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(text, act, cls, label) {
    const b = el('button', cls, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', act);
    return b;
  }

  function input(label, mode = 'numeric') {
    const field = el('input');
    field.type = 'text';
    field.inputMode = mode;
    field.autocomplete = 'off';
    field.setAttribute('aria-label', label);
    return field;
  }

  function watch(field, fn) {
    field.addEventListener('input', e => { if (!e.isComposing) fn(); });
    field.addEventListener('compositionend', fn);
  }

  function numeric(value, kind) {
    const raw = value.normalize('NFKC').trim().replace(/−/g, '-');
    if (kind === 'level') return /^\+?\d{1,6}$/.test(raw) && +raw >= first ? +raw : null;
    if (kind === 'delta') return /^[+-]?\d{1,6}$/.test(raw) ? +raw : null;
    if (!/^\+?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw)) return null;
    const n = Number(raw.replace(/,/g, ''));
    return Number.isFinite(n) && n < Number.MAX_SAFE_INTEGER ? n : null;
  }

  function formula(rule, n) {
    if (rule.length === 1) return null;
    const [, base, step, scale, cap, high, add, digits, floor, through] = rule;
    if (through != null && n > through) return null;
    function one(a, b) {
      let v = a + b * n;
      if (cap != null) v = Math.min(v, cap);
      if (floor != null) v = Math.max(v, floor);
      if (digits == null) return v / scale;
      const unit = 10 ** digits;
      return Math.floor((2 * v * unit + scale) / (2 * scale)) / unit;
    }
    return high == null ? [one(base, step)] : [one(base, step), one(high, add)];
  }

  function fieldFor(row) {
    const rule = JSON.parse(row.dataset.curve);
    const label = row.cells[0].textContent.trim().replace(/\s*\((?:秒|m|px|%)\)$/, '');
    const item = el('span', 'rs27-stat');
    const caption = el('span', '', label);
    if (row.cells[0].querySelector('.color-shine')) caption.className = 'rs27-light';
    const value = el('b');
    item.append(caption, value);
    const plus = row.cells[1].textContent.trim().startsWith('+') ? '+' : '';
    function show(n, column) {
      let next = null;
      if (column && row.cells.length > 2) {
        next = row.cells[column].textContent.trim().replace(/[~〜]/g, '～');
        if (rule[0] && !next.endsWith(rule[0])) next += rule[0];
      } else {
        const computed = formula(rule, n);
        if (computed) next = plus + computed.join('～') + rule[0];
      }
      if (item.hidden !== (next == null)) item.hidden = next == null;
      if (value.textContent !== (next ?? '')) value.textContent = next ?? '';
    }
    return { row, label, rule, item, show };
  }

  function reveal(p) {
    if (!p.col) return;
    const heading = p.tracked[0];
    const strip = heading.parentElement;
    if (strip.scrollWidth <= strip.clientWidth) return;
    const col = heading.cells[p.col].getBoundingClientRect();
    const fixed = heading.cells[0].getBoundingClientRect().right;
    const end = strip.getBoundingClientRect().right;
    if (col.left < fixed || col.right > end) strip.scrollLeft += col.left - fixed;
  }

  function setLevel(value, sender) {
    // Keep the other skills at the last valid value while the reader is typing.
    const invalid = value == null;
    const changed = value !== selected;
    if (!invalid) selected = value;
    let edited;
    for (const p of panels.values()) {
      if (invalid && p.level !== sender) continue;
      if (p.level !== sender && p.level.value !== String(value)) p.level.value = value;
      if (p.level === sender) edited = p;
      if (p.ready && !changed && !p.out.hidden) continue;
      p.level.setAttribute('aria-invalid', String(invalid));
      p.error.hidden = !invalid;
      p.out.hidden = invalid;
      p.minus.disabled = !invalid && value <= first;
      p.plus.disabled = !invalid && value >= maximum;
      const col = p.columns.get(value);
      if (p.col !== col) {
        const cols = p.tracked[0].cells;
        for (const row of p.tracked) {
          if (p.col) row.cells[p.col].classList.remove('rs27-chosen');
          if (col) row.cells[col].classList.add('rs27-chosen');
        }
        if (p.col) cols[p.col].firstChild.setAttribute('aria-pressed', 'false');
        if (col) cols[col].firstChild.setAttribute('aria-pressed', 'true');
        p.col = col;
      }
      if (invalid) {
        p.hint.textContent = '';
        continue;
      }
      p.ready = true;
      const n = asLevel(value);
      if (awake) p.hint.textContent = '表記SLv' + n;
      for (const f of p.fields) f.show(n, col);
      if (p.balance) {
        const cp = Math.round((formula(p.gain, n)[0] - formula(p.cost, n)[0]) * 100) / 100;
        const text = (cp > 0 ? '+' : '') + cp;
        if (p.balance.textContent !== text) p.balance.textContent = text;
      }
    }
    if (pairing && (!invalid || pairing.level === sender)) pairing.show(value, sender);
    if (active) {
      if (sender && !invalid && changed) {
        delete active.restore;
        active.edited = true;
      }
      renderComparison();
    }
    if (edited?.col) requestAnimationFrame(() => reveal(edited));
  }

  function attach(table) {
    const key = Number(table.dataset.skillKey);
    const name = table.rows[0].textContent.trim().replace(/^\[専用覚醒\]\s*/, '');
    const heading = table.querySelector('[data-axis]');
    const columns = new Map();
    for (const cell of [...heading.cells].slice(1)) {
      const val = numeric(cell.textContent, 'level');
      if (val != null) columns.set(val, cell.cellIndex);
    }
    const fields = [...table.querySelectorAll('[data-curve]')].map(fieldFor);
    const tracked = [heading, ...fields.filter(f => f.row.cells.length > 2).map(f => f.row)];
    const rule = label => fields.find(f => f.label === label)?.rule;
    const section = el('tbody', 'rs27-calc');
    const full = el('td');
    full.colSpan = heading.cells.length;
    section.insertRow().append(full);
    const bar = el('div', 'rs27-bar');
    const levelLabel = awake ? 'スキル補正' : 'スキルLv';
    const level = input(name + ' ' + levelLabel);
    level.id = 'level-' + key;
    const label = el('label', '', awake ? '補正 ＋' : 'SLv');
    label.htmlFor = level.id;
    const adjust = n => {
      level.value = Math.max(first, Math.min(maximum, selected + n));
      setLevel(Number(level.value), level);
    };
    const minus = button('−', () => adjust(-1), 'rs27-step', name + ' ' + levelLabel + 'を1下げる');
    const plus = button('＋', () => adjust(1), 'rs27-step', name + ' ' + levelLabel + 'を1上げる');
    const group = el('div', 'rs27-stepper');
    group.append(minus, level, plus);
    const hint = el('span', 'rs27-hint');
    const error = el('span', 'rs27-error', first + '～999999の整数を入力してください。');
    error.id = 'level-error-' + key;
    error.setAttribute('role', 'alert');
    level.setAttribute('aria-errormessage', error.id);
    const out = el('output', 'rs27-stats');
    out.setAttribute('for', level.id);
    out.setAttribute('aria-label', name + 'の基礎値');
    out.setAttribute('aria-live', 'off');
    const cost = rule('消費CP');
    const gain = rule('獲得CP');
    const model = { key, name, table, fields, tracked, columns, level, minus, plus, hint, error, out,
      cost, gain, full, physical: rule('◆物理ダメージ'), light: rule('◆光ダメージ') };
    panels.set(key, model);
    for (const f of fields) {
      out.append(f.item);
      if (cost && gain && f.label === '獲得CP') {
        const item = el('span', 'rs27-stat rs27-balance');
        model.balance = el('b');
        item.append(el('span', '', '差引CP'), model.balance);
        out.append(item);
      }
    }
    bar.append(label, group, hint);
    if (table.dataset.damage) {
      const open = button('表記ダメを比較', () => toggle(model), 'rs27-action');
      open.setAttribute('aria-expanded', 'false');
      open.setAttribute('aria-label', name + 'の表記ダメを比較');
      model.open = open;
      bar.append(open);
    }
    const top = el('a', 'rs27-top', '目次へ');
    top.href = '#rs27-index';
    bar.append(top);
    full.append(bar, error, out);
    table.insertBefore(section, heading.parentElement);
    watch(level, () => setLevel(numeric(level.value, 'level'), level));
    level.addEventListener('change', () => {
      if (numeric(level.value, 'level') != null) level.value = selected;
    });
    level.addEventListener('keydown', e => {
      if (!e.isComposing && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        adjust(e.key === 'ArrowUp' ? 1 : -1);
      }
    });
    for (const [val, col] of columns) {
      const cell = heading.cells[col];
      const select = button(cell.textContent, () => {
        level.value = val;
        setLevel(val, level);
      }, 'rs27-pick', name + ' ' + labelFor(val) + 'を選択');
      select.setAttribute('aria-pressed', 'false');
      cell.replaceChildren(select);
    }
  }


  const knowledgeSteps = [99,131,173,229,303,401,530,701,927,1226,1576,1926,2276,2676,
    2976,3326,3676,4026,4376,4726,5126,5526,5926,6326,6726,7126];

  function estimate(p, v, level) {
    const result = {};
    if (p.physical) {
      const amount = formula(p.physical, level)[0];
      const flat = p.key === 125 ? Math.round(amount * 100) : 0;
      const pct = p.key === 125 ? 0 : Math.floor(amount);
      result.physical = [v.min, v.max].map(w =>
        Math.floor(((w + 1) * (100 + v.physical + pct) + flat) * (200 + v.strength) / 200) / 100);
    }
    if (p.light) {
      const bracket = knowledgeSteps.findIndex(limit => v.knowledge <= limit);
      const bonus = p.physical ? 100 : bracket < 0
        ? 150 + 2 * Math.floor((v.knowledge - 7126) / 400) : 100 + 2 * bracket;
      result.magic = formula(p.light, level).map(base => {
        const raw = Math.round(base * 100);
        const gain = Math.fround(Math.fround(raw * v.knowledge) * Math.fround(bonus / 20000));
        const scaled = Math.floor(Math.fround(raw + gain));
        return (scaled + Math.floor(Math.fround(Math.fround(scaled * v.enhance) / 100))) / 100;
      });
    }
    return result;
  }

  const labels = { min: '武器最小', max: '武器最大', physical: '物理増加(%)',
    strength: '力', knowledge: '知識', enhance: '光＋魔法強化(%)', delta: 'SLv補正の増減' };
  function keys(p) {
    return [...(p.physical ? ['min', 'max', 'physical', 'strength'] : []),
      ...(p.light ? ['knowledge', 'enhance'] : [])];
  }

  function validValues(p, v) {
    return keys(p).every(name => Number.isFinite(v[name]) && v[name] >= 0 && v[name] < Number.MAX_SAFE_INTEGER)
      && (!p.physical || (v.min <= v.max && v.max > 0));
  }

  function readSaved(requested) {
    let raw, data;
    try {
      raw = localStorage.getItem('sokomin.skill2027.preview.v1');
    } catch {
      return 'ブラウザーで保存データを読み取れません。手入力でも比較できます。';
    }
    if (!raw) return 'キャラシミュの「ダメージ計算」で「表記用の数値を調整」を開き、「条件を保存・上書き」を押してください。';
    const bad = '保存した条件を読み込めません。キャラシミュで条件を保存し直してください。';
    try { data = JSON.parse(raw); } catch { return bad; }
    if (!data || data.version !== 1 || typeof data.awake !== 'boolean') return bad;
    if (data.job !== jobId) return jobLabel + 'のスキルを選んで、キャラシミュで条件を保存してください。';
    if (data.awake !== awake) {
      const link = el('a', '', (awake ? '通常' : '覚醒') + 'スキルを開く');
      link.href = pageJob + (awake ? '_n_skill2027.html' : '_awake_skill2027.html');
      return link;
    }
    const p = panels.get(data.skill);
    if (!p?.open) return 'このページで表記ダメを比較できるスキルを保存してください。';
    if (requested && p !== requested) return '保存されているのは「' + p.name + '」です。目次の読込ボタンから移動できます。';
    const {values: v, delta, element} = data;
    if (element !== (p.light ? 'light' : undefined) || !v || typeof v !== 'object' || Array.isArray(v)
        || Object.keys(v).length !== keys(p).length + 1 || !validValues(p, v)
        || !Number.isSafeInteger(v.level) || !Number.isSafeInteger(delta)
        || v.level < 1 || v.level > asLevel(maximum) || v.level + delta < 1
        || v.level + delta > asLevel(maximum)) return bad;
    return {p, v, delta};
  }

  function importSaved(requested, status) {
    const result = readSaved(requested);
    if (typeof result === 'string' || result instanceof HTMLAnchorElement) {
      if (active?.restore != null && !active.edited) resetComparison();
      if (typeof result === 'string') status.textContent = result;
      else status.replaceChildren('保存した条件は対応するページで読み込めます。', result);
      return;
    }
    const {p, v, delta} = result;
    status.textContent = '';
    if (active?.p !== p) toggle(p);
    active.restore ??= selected;
    fill(v, delta, 'ここでの変更はキャラシミュに反映されません。');
    reveal(p);
    if (!requested) p.table.closest('section').scrollIntoView({block:'start'});
    if (!requested) p.open.focus({preventScroll:true});
  }

  function fill(v, delta, note) {
    for (const name of keys(active.p)) active.fields[name].value = v[name];
    active.fields.delta.value = delta;
    active.status.textContent = note;
    active.edited = false;
    setLevel(v.level - Number(awake));
  }

  function resetComparison() {
    const previous = active.restore;
    delete active.restore;
    for (const field of Object.values(active.fields)) field.value = '';
    active.fields.delta.value = '1';
    for (const field of active.box.querySelectorAll('.rs27-recoil input')) field.value = '';
    const recoil = active.box.querySelector('.rs27-recoil output');
    if (recoil) recoil.textContent = '';
    if (previous != null) setLevel(previous);
    active.status.textContent = '';
    active.results.replaceChildren();
    active.message.textContent = '';
    for (const field of Object.values(active.fields)) field.removeAttribute('aria-invalid');
  }

  function sample(p) {
    const level = asLevel(selected);
    fill({level, min:100, max:150, physical:100, strength:1000, knowledge:2000,
      enhance:100}, selected === maximum ? -1 : 1, '');
    active.edited = true;
  }

  function renderComparison() {
    const {p, fields, results, message} = active;
    const values = {};
    results.replaceChildren();
    let missing = false;
    for (const [key, field] of Object.entries(fields)) {
      const n = numeric(field.value, key);
      const blank = !field.value.trim();
      field.setAttribute('aria-invalid', String(!blank && n == null));
      if (blank) missing = true;
      values[key] = n;
    }
    const current = p.level.getAttribute('aria-invalid') === 'true' ? null : asLevel(selected);
    const next = current + values.delta;
    let error = '';
    if (current == null) error = '上のスキルレベルを確認してください。';
    else if (values.delta == null || next < 1 || next > asLevel(maximum)) {
      error = '変更後の表記SLvが1～' + asLevel(maximum) + 'になる整数を入力してください。';
      fields.delta.setAttribute('aria-invalid', 'true');
    } else if (keys(p).some(k => values[k] == null && fields[k].value.trim())) {
      error = '能力値と強化は0以上の数値を入力してください。';
    } else if (!missing && !validValues(p, values)) {
      error = '武器最大は0より大きく、武器最小以上の値を入力してください。';
      fields.max.setAttribute('aria-invalid', 'true');
    }
    message.textContent = error;
    if (error || missing) return;
    const a = estimate(p, values, current);
    const b = estimate(p, values, next);
    if ([...Object.values(a), ...Object.values(b)].flat().some(x => !Number.isSafeInteger(Math.round(x * 100)))) {
      message.textContent = '数値が大きすぎます。入力値を確認してください。';
      return;
    }
    for (const [type, pair] of Object.entries(a)) {
      const diff = b[type].map((v, i) => (Math.round(v*100) - Math.round(pair[i]*100)) / 100);
      const row = el('div', 'rs27-range');
      row.dataset.type = type;
      row.append(el('strong', type === 'physical' ? '' : 'rs27-light',
        type === 'physical' ? '◆物理ダメージ' : '◆光ダメージ'));
      for (const [title, value] of [['現在 SLv' + current, range(pair)], ['変更後 SLv' + next, range(b[type])],
        ['差（最小 / 最大）', diff.map(x => signed.format(x)).join(' / ')]]) {
        const line = el('span');
        line.append(el('span', '', title), el('b', '', value));
        row.append(line);
      }
      results.append(row);
    }
  }


  function addRecoil(box) {
    const fold = el('details', 'rs27-recoil');
    fold.append(el('summary', '', '反動の被ダメを計算'));
    const grid = el('div', 'rs27-fields');
    const fields = ['初撃の光実ダメ', '自分の最大HP'].map(name => {
      const label = el('label', '', name);
      const field = input(name, 'decimal');
      watch(field, () => { active.edited = true; update(); });
      label.append(field);
      grid.append(label);
      return field;
    });
    const answer = el('output');
    function update() {
      const [damage, hp] = fields.map(field => numeric(field.value));
      if (damage == null || hp == null || hp < 1) {
        answer.textContent = fields.every(f => f.value.trim()) ? '光実ダメは0以上、最大HPは1以上で入力してください。' : '';
        return;
      }
      const cap = hp / 50;
      answer.textContent = '反動の被ダメの目安 ' + decimal.format(Math.min(Math.floor(damage / 5) / 100, cap))
        + '（上限 ' + decimal.format(cap) + '）';
    }
    fold.append(el('p', '', '初撃で敵に与えた光の実ダメを使います。追加4打は含めません。'), grid, answer);
    box.append(fold);
  }

  function toggle(p) {
    if (active) {
      const previous = active.p;
      previous.open.setAttribute('aria-expanded', 'false');
      previous.open.textContent = '表記ダメを比較';
      previous.open.setAttribute('aria-label', previous.name + 'の表記ダメを比較');
      active.box.remove();
      // Keep hand-entered values for this skill in the current page only.
      delete active.restore;
      active.status.textContent = '';
      previous.draft = active.edited ? active : null;
      active = null;
      if (previous === p) {
        p.open.focus({preventScroll:true});
        return;
      }
    }
    active = p.draft ?? comparison(p);
    p.draft = null;
    p.open.setAttribute('aria-expanded', 'true');
    p.open.textContent = '比較を閉じる';
    p.open.setAttribute('aria-label', p.name + 'の比較を閉じる');
    p.full.append(active.box);
    renderComparison();
  }

  function comparison(p) {
    const box = el('div', 'rs27-compare');
    const title = el('strong', '', '表記ダメの目安（1打）');
    const status = el('div', 'rs27-notice');
    const message = el('div', 'rs27-error');
    const results = el('div', 'rs27-results');
    for (const item of [status, message, results]) item.setAttribute('role', 'status');
    const actions = el('div', 'rs27-actions');
    actions.append(title, button('条件を読み込む', () => importSaved(p, status), '', 'キャラシミュからこのスキルの条件を読み込む'),
      button('入力例', () => sample(p)), button('入力をクリア', resetComparison));
    const grid = el('div', 'rs27-fields');
    const fields = {};
    for (const key of [...keys(p), 'delta']) {
      const label = el('label', '', labels[key]);
      const field = input(labels[key], key === 'delta' ? 'text' : 'decimal');
      field.name = key;
      fields[key] = field;
      if (key === 'delta') field.value = '1';
      watch(field, () => { active.edited = true; status.textContent = ''; renderComparison(); });
      label.append(field);
      grid.append(label);
    }
    box.append(actions, grid, message, results, status);
    if (p.light) {
      const note = p.physical ? '光＋魔法強化は錬金術を除いた合計です。' :
        '光＋魔法強化は錬金術を含む合計です。';
      box.append(el('p', '', note + (p.key === 1262 ? '「双翼の光」による最小攻撃力の固定は含みません。' : '')));
    }
    if (p.key === 130) addRecoil(box);
    return {p, fields, box, status, message, results};
  }

  function compareAwakening() {
    const fold = root.querySelector('#rs27-differences');
    const box = el('div', 'rs27-pair');
    const controls = el('div', 'rs27-bar');
    const pick = el('select');
    pick.setAttribute('aria-label', '比較する覚醒スキル');
    const level = input('通常と覚醒に加えるスキル補正');
    level.id = 'pair-level';
    const label = el('label', '', '補正 ＋');
    label.htmlFor = level.id;
    const error = el('span', 'rs27-error', '補正は0～999999の整数を入力してください。');
    error.setAttribute('role', 'alert');
    error.id = 'pair-error';
    level.setAttribute('aria-errormessage', error.id);
    const out = el('div', 'rs27-pair-output');
    out.setAttribute('aria-live', 'polite');
    const rows = new Map();
    for (const dt of fold.querySelectorAll('dt[data-pair]')) {
      const [normal, raised] = dt.querySelectorAll('a');
      const key = dt.dataset.awakened;
      pick.add(new Option(raised.textContent, key));
      rows.set(key, {normal, raised, curves:JSON.parse(dt.dataset.pair)});
    }
    function draw() {
      const bonus = numeric(level.value, 'level');
      out.replaceChildren();
      if (bonus == null || !fold.open) return;
      const {normal, raised, curves} = rows.get(pick.value);
      const a = 50 + bonus, b = 1 + bonus;
      const names = el('p');
      names.append(normal.cloneNode(true), ' → ', raised.cloneNode(true));
      const table = el('table');
      const header = table.createTHead().insertRow();
      for (const title of ['基礎値', '通常 SLv' + a, '覚醒 SLv' + b]) {
        const th = el('th', '', title);
        th.scope = 'col';
        header.append(th);
      }
      const body = table.createTBody();
      for (const [title, left, right] of curves) {
        const x = formula(left, a), y = formula(right, b);
        if (!x || !y) continue;
        const plus = title === '◆物理ダメージ' ? '+' : '';
        const th = el('th', title === '◆光ダメージ' ? 'rs27-light' : '', title);
        th.scope = 'row';
        body.insertRow().append(th, el('td', '', plus + x.join('～') + left[0]),
          el('td', '', plus + y.join('～') + right[0]));
      }
      out.append(names, table);
    }
    function show(value, sender) {
      if (level !== sender) level.value = value;
      error.hidden = value != null;
      level.setAttribute('aria-invalid', String(value == null));
      draw();
    }
    watch(level, () => setLevel(numeric(level.value, 'level'), level));
    level.addEventListener('change', () => {
      if (numeric(level.value, 'level') != null) level.value = selected;
    });
    pick.addEventListener('change', draw);
    fold.addEventListener('toggle', draw);
    function openLinked() {
      if (location.hash === '#rs27-differences') fold.open = true;
    }
    window.addEventListener('hashchange', openLinked);
    controls.append(pick, label, level);
    box.append(el('h2', '', '同じ補正で基礎値を比較'), controls, error, out);
    fold.querySelector('h2').before(box);
    openLinked();
    return {level, show};
  }

  // Reuse the same links in both views, including the result of the current search.
  function orderTabs(groups, links, refresh) {
    const tabs = el('div', 'rs27-order');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '目次の並び順');
    const grouped = el('div', 'rs27-classified');
    const ordered = el('div', 'rs27-group rs27-ordered');
    const list = el('ul');
    grouped.append(...groups);
    ordered.append(list);
    index.append(tabs, grouped, ordered);
    const panels = [grouped, ordered];
    const bySlot = [...links].sort((x, y) => +x.a.dataset.slot - +y.a.dataset.slot);
    const controls = ['分類別', 'ゲーム内順'].map((name, i) => {
      const tab = button(name, () => select(i));
      const panel = panels[i];
      tab.id = 'rs27-order-' + i;
      panel.id = 'rs27-list-' + i;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('keydown', e => {
        const to = {ArrowLeft:1-i, ArrowRight:1-i, Home:0, End:1}[e.key];
        if (typeof to !== 'number') return;
        e.preventDefault();
        select(to);
        controls[to].focus();
      });
      tabs.append(tab);
      return tab;
    });
    function select(active) {
      controls.forEach((tab, i) => {
        tab.tabIndex = i === active ? 0 : -1;
        tab.setAttribute('aria-selected', String(i === active));
        panels[i].hidden = i !== active;
      });
      if (active === 1) list.append(...bySlot.map(item => item.a.parentElement));
      else for (const {a, original} of links) original.append(a.parentElement);
      refresh();
    }
    select(0);
  }

  function navigation() {
    const search = el('div', 'rs27-search');
    const find = input('スキル名・略称・効果・表記ダメで絞り込み', 'search');
    find.type = 'search';
    find.placeholder = 'スキル名・略称・効果・表記ダメ';
    find.inputMode = 'search';
    const count = el('span', 'rs27-hint');
    const status = el('div', 'rs27-notice');
    status.setAttribute('role', 'status');
    count.setAttribute('role', 'status');
    const read = button('キャラシミュから読み込む', () => importSaved(null, status), 'rs27-action');
    const groups = [...index.querySelectorAll('.rs27-group')];
    const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s/g, '')
      .replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 96));
    const links = [...index.querySelectorAll('li a')].map(a => {
      const target = document.getElementById(a.hash.slice(1));
      const text = [...target.querySelectorAll('tr')].filter(r =>
        !r.hasAttribute('data-axis') && !['必要スキル', 'スキル難易度'].includes(r.cells[0].textContent.trim()))
        .map(r => r.hasAttribute('data-curve') ? r.cells[0].textContent : r.textContent).join(' ');
      const aliases = (a.dataset.aliases || '').split(' ');
      const compare = target.querySelector('table[data-damage]') ? '表記ダメを比較 表記ダメージ' : '';
      const group = a.closest('.rs27-group').querySelector('strong').textContent;
      const source = [a.textContent, group, text, compare, ...aliases].map(normalize).join(' ');
      return {a, source, original:a.parentElement.parentElement};
    });
    const empty = el('div', 'rs27-empty', '該当するスキルがありません。');
    empty.append(button('絞り込みを解除', () => {
      find.value = '';
      filter();
      find.focus();
    }));
    function filter() {
      const words = find.value.trim().split(/\s+/).map(normalize);
      let n = 0;
      for (const {a, source} of links) {
        const show = words.every(w => source.includes(w));
        a.parentElement.hidden = !show;
        if (show) n++;
      }
      for (const group of groups) group.hidden = !group.querySelector('li:not([hidden])');
      empty.hidden = n !== 0;
      count.textContent = (find.value.trim() ? n + ' / ' : '') + links.length + '件';
    }
    watch(find, filter);
    find.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        index.querySelector('li:not([hidden]) a')?.click();
      }
    });
    const help = el('span', 'rs27-hint rs27-help', awake
      ? '覚醒直後は補正＋0（表記SLv1）。補正は全ての表に反映されます。'
      : 'SLvを入力するか表のレベルを選ぶと、全スキルに反映されます。');
    search.append(find, count, help, read, status);
    index.prepend(search);
    if (!awake) orderTabs(groups, links, filter);
    else filter();
    index.append(empty);
  }

  navigation();
  for (const table of root.querySelectorAll('table[data-skill-key]')) attach(table);
  if (awake) pairing = compareAwakening();
  setLevel(first);
  window.addEventListener('hashchange', () => {
    const match = location.hash.match(/^#(?:guide-|skill-detail-)?([0-9]+)$/);
    const p = match && panels.get(+match[1]);
    if (p?.col) requestAnimationFrame(() => reveal(p));
  });
})();
