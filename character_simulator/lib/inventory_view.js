import { comparisonValues } from './equipment_presets.js';
import { resolveEquipSlot, resolveItemPart } from './slot_resolver.js';

const PAGE = 84;
const parts = { weapon:'武器', sub_weapon:'補助武器', neck:'首', head:'頭', back_ear:'背・耳',
  waist:'腰', hand:'手', body:'鎧', foot:'足', ring:'指', other:'その他' };
const normalize = text => text.normalize('NFKC').toLowerCase().trim();

export function visibleItems(items, groups, all) {
  const set = groups.sets[groups.active];
  if (all || (!set && !groups.favorites.length && items.length <= PAGE)) return items;
  const bySlot = new Map(items.map(item => [item.slotIndex, item]));
  const slots = new Set([
    ...items.filter(item => item.equippedSlot).map(item => item.slotIndex),
    ...(set?.slots || []), ...groups.favorites, ...groups.recent,
  ]);
  if (!set && !groups.favorites.length) {
    for (const item of items) {
      if (slots.size >= PAGE) break;
      slots.add(item.slotIndex);
    }
  }
  return [...slots].map(i => bySlot.get(i)).filter(Boolean);
}

function revealSelectedTab(tabs) {
  const active = tabs.querySelector('[aria-pressed=true]');
  if (!active || !tabs.clientWidth) return;
  const box = active.getBoundingClientRect(), area = tabs.getBoundingClientRect();
  if (box.right > area.right) tabs.scrollLeft += box.right - area.right;
  else if (box.left < area.left) tabs.scrollLeft += box.left - area.left;
}

const comparisonFields = [
  ['hpMax', 'HP', '', true], ['hit', '命中率', '%', true],
  ...['Fire','Water','Wind','Earth','Light','Dark'].map((attr, i) =>
    ['attr' + attr + 'Resist', '火水風土光闇'[i] + '抵抗', '%', true]),
  ['atkspd', '攻撃速度', '%'], ['frame', '攻撃フレーム', 'F'],
  ['expected', '期待値'], ['dps', 'DPS'], ['cpMax', 'CP'], ['atkMin', '最小攻撃'],
  ['atkMax', '最大攻撃'], ['def', '防御'], ['skillLv', 'スキル＋'],
  ['str','力'], ['agi','敏捷'], ['con','健康'], ['int','知識'], ['wiz','知恵'], ['chs','カリスマ'], ['luc','運'],
];

function previewFields(current, after) {
  const physical = [['physDamagePercent', '物理ダメージ', '%'], ['physCritRate', '物理致命打', '%']];
  return comparisonFields.concat(physical.filter(([key]) => {
    const a = current.values[key], b = after.values[key];
    return Number.isFinite(a) && Number.isFinite(b) && (a !== 0 || b !== 0);
  }));
}

function comparisonRow(body, headings, a, b, key, label, unit) {
  const row = body.insertRow();
  row.dataset.stat = key;
  row.insertCell().textContent = label;
  const cells = [row.insertCell(), row.insertCell(), row.insertCell()];
  cells.forEach((cell, i) => { cell.dataset.label = headings[i + 1].textContent; });
  const [x, y, delta] = comparisonValues(a, b, key, unit);
  const suffix = unit === '%' ? 'pt' : unit;
  const format = n => Number(n.toFixed(6)).toLocaleString('ja-JP', { maximumFractionDigits: 6 });
  cells[0].textContent = x == null ? '—' : format(x) + unit;
  cells[1].textContent = y == null ? '—' : format(y) + unit;
  cells[2].textContent = delta == null ? '—' : (delta > 0 ? '+' : '') + format(delta) + suffix;
  if (delta) cells[2].className = (key === 'frame' ? delta < 0 : delta > 0) ? 'gain' : 'loss';
  return { row, cells, suffix, format, delta };
}

export function bindTryOn(grid, inventory, prepare, shortcutsEnabled, logWork) {
  let press, active = false;
  function candidate(target) {
    const action = target.closest('.inv-action');
    if (!action) return;
    const inv = inventory.get(Number(action.parentElement.dataset.slotIndex));
    if (inv && !inv.equippedSlot) return { action, inv };
  }
  async function open({action, inv}) {
    if (active || candidate(action)?.inv !== inv) return;
    active = true;
    try {
      const items = [...grid.querySelectorAll('.inv-action')].map(candidate).filter(Boolean);
      const index = items.findIndex(item => item.inv === inv);
      if (index >= 0) await trialDialog(items, index, prepare, candidate, shortcutsEnabled, logWork);
    } finally {
      active = false;
    }
  }
  function cancel() {
    clearTimeout(press?.timer);
    press = null;
  }
  grid.addEventListener('contextmenu', e => {
    const item = candidate(e.target);
    if (!item) return;
    e.preventDefault();
    if (!press && e.pointerType !== 'touch') open(item);
  });
  let keyboardTarget = false;
  grid.addEventListener('focusin', () => { keyboardTarget = true; });
  grid.addEventListener('pointermove', () => { keyboardTarget = false; });
  document.addEventListener('keydown', e => {
    if ((e.key !== 't' && e.key !== 'T') || e.defaultPrevented || e.repeat || e.isComposing ||
        e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || active || press ||
        e.target.isContentEditable || e.target.closest?.('input, textarea, select, [role="textbox"]') ||
        document.querySelector('dialog[open]')) return;
    const cell = keyboardTarget && grid.contains(e.target) ? null : grid.querySelector('.inv-cell:hover');
    const action = cell ? cell.querySelector('.inv-action') :
      grid.contains(e.target) && e.target.closest?.('.inv-action');
    const item = action && candidate(action);
    if (item) { e.preventDefault(); open(item); }
  });
  grid.addEventListener('keydown', e => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
    const item = candidate(e.target);
    if (item) { e.preventDefault(); open(item); }
  });
  grid.addEventListener('touchstart', e => {
    cancel();
    const item = candidate(e.target);
    if (!item || e.touches.length !== 1) return;
    const {clientX:x, clientY:y} = e.touches[0];
    press = { x, y, timer:setTimeout(() => {
      press.fired = true;
      open(item);
    }, 500) };
  }, {passive:true});
  document.addEventListener('touchstart', e => {
    if (e.touches.length > 1) cancel();
  }, {capture:true, passive:true});
  grid.addEventListener('touchmove', e => {
    if (!press || press.fired) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - press.x, t.clientY - press.y) > 10) cancel();
  }, {passive:true});
  grid.addEventListener('touchend', e => {
    if (press?.fired && e.cancelable) e.preventDefault();
    cancel();
  }, {passive:false});
  grid.addEventListener('touchcancel', cancel);
  window.addEventListener('blur', cancel);
  document.addEventListener('scroll', () => { if (press && !press.fired) cancel(); }, true);
}

async function trialDialog(items, index, prepare, candidate, shortcutsEnabled, logWork) {
  const modal = document.createElement('dialog');
  modal.className = 'inv-compare inv-trial';
  modal.setAttribute('aria-label', '装備の試着');
  modal.innerHTML = `<header><span>試着</span><button type="button">閉じる</button></header>
    <div class="trial-nav"><button type="button" data-prev>前の装備</button>
      <output></output><button type="button" data-next>次の装備</button></div>
    <section><fieldset hidden><legend>交換先</legend><div></div></fieldset>
    <article><strong></strong><p role="status">読込中…</p>
    <table hidden><thead><tr><th>項目</th><th>現在</th><th>試着後</th><th>差</th></tr></thead><tbody class="inv-trial-body"></tbody></table>
    <button type="button" data-more hidden>全項目を表示</button></article></section>
    <footer><button type="button">取消</button><button type="button" data-apply disabled>装着</button></footer>`;
  const find = s => modal.querySelector(s);
  const status = find('p'), table = find('table'), body = table.tBodies[0];
  const apply = find('[data-apply]'), more = find('[data-more]'), choices = find('fieldset');
  let revision = 0, busy = false, result;
  const done = new Promise(resolve => modal.addEventListener('close', () => {
    revision++;
    modal.remove();
    const {action, inv} = items[index];
    logWork('試着終了・所持枠' + (inv.slotIndex + 1));
    if (action.isConnected && candidate(action)?.inv === inv) action.focus();
    else (action.closest('.inventory-grid')?.querySelector('.inv-action') ||
      document.querySelector('.sim-tab-btn.is-active'))?.focus();
    resolve();
  }, {once:true}));
  modal.oncancel = e => { if (busy) e.preventDefault(); };
  find('header button').onclick = find('footer button').onclick = () => { if (!busy) modal.close(); };
  document.body.append(modal);
  modal.showModal();
  function fail(error) {
    status.textContent = error.message || '試着できませんでした';
    apply.disabled = table.hidden = more.hidden = true;
  }
  async function select(option) {
    const run = ++revision;
    apply.disabled = table.hidden = more.hidden = true;
    apply.textContent = option.label + 'に装着';
    find('strong').textContent = option.label + '　' + option.name;
    status.textContent = '計算中…';
    body.replaceChildren();
    try {
      const pair = await option.preview(() => modal.open && run === revision);
      if (!modal.open || run !== revision) return;
      result = pair;
      const {current, after} = pair;
      const rows = previewFields(current, after).map(([key,label,unit = '']) =>
        comparisonRow(body, table.rows[0].cells, current, after, key, label, unit));
      const unchanged = rows.filter(({cells}) => !cells[2].className);
      const count = rows.length - unchanged.length;
      for (const {row} of unchanged) { body.append(row); row.hidden = !!count; }
      more.hidden = !count || !unchanged.length;
      more.textContent = '全項目を表示';
      more.onclick = () => {
        const hide = !unchanged[0].row.hidden;
        for (const {row} of unchanged) row.hidden = hide;
        more.textContent = hide ? '全項目を表示' : '変化した項目のみ';
      };
      status.textContent = count ? '' : '変化なし';
      if (!current.context || current.context !== after.context)
        status.textContent += current.context ? ' スキル・対象の条件が異なります' : ' ' + (current.skill || 'スキル未選択（期待値・DPSなし）');
      table.hidden = apply.disabled = false;
    } catch (e) {
      if (modal.open && run === revision) fail(e);
    }
  }
  apply.onclick = async () => {
    if (busy || apply.disabled) return;
    busy = choices.disabled = apply.disabled = true;
    prev.disabled = next.disabled = true;
    status.textContent = '装着中…';
    try {
      await result.commit();
      modal.close();
    } catch (e) { fail(e); }
    finally { busy = choices.disabled = false; updateNav(); }
  };
  const prev = find('[data-prev]'), next = find('[data-next]');
  const keys = shortcutsEnabled();
  find('.trial-nav').hidden = items.length < 2;
  if (keys) {
    prev.textContent += ' (P)';
    next.textContent += ' (N)';
  }
  function updateNav() {
    prev.disabled = index === 0;
    next.disabled = index === items.length - 1;
    find('output').textContent = (index + 1) + ' / ' + items.length;
  }
  prev.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  modal.addEventListener('keydown', e => {
    if (!keys || e.defaultPrevented || e.repeat || e.isComposing || e.keyCode === 229 ||
        e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target.closest('input,textarea,select,[contenteditable]')) return;
    const key = e.key.toLowerCase();
    if (key !== 'n' && key !== 'p') return;
    e.preventDefault();
    show(index + (key === 'n' ? 1 : -1));
  });
  async function show(to) {
    if (busy || !items[to]) return;
    const run = ++revision;
    if (index !== to) logWork('試着終了・所持枠' + (items[index].inv.slotIndex + 1));
    index = to;
    const {action, inv} = items[index];
    logWork('試着開始・所持枠' + (inv.slotIndex + 1));
    updateNav();
    result = null;
    apply.disabled = choices.hidden = table.hidden = more.hidden = true;
    apply.textContent = '装着';
    find('fieldset div').replaceChildren();
    body.replaceChildren();
    find('strong').textContent = '';
    find('header span').textContent = '試着';
    status.textContent = '読込中…';
    find('section').scrollTop = 0;
    if (![prev, next].includes(document.activeElement) || document.activeElement.disabled)
      find('header button').focus({preventScroll:true});
    try {
      if (candidate(action)?.inv !== inv) throw Error('所持品が変更されました');
      const {name, options} = await prepare(inv);
      if (!modal.open || run !== revision) return;
      find('header span').textContent = '試着　' + name;
      if (options.length === 1) select(options[0]);
      else {
        choices.hidden = false;
        status.textContent = '交換する指を選んでください';
        for (const option of options) {
          const label = document.createElement('label'), input = document.createElement('input');
          input.type = 'radio';
          input.name = 'trial-slot';
          input.value = option.slot;
          input.disabled = option.disabled;
          input.onchange = () => select(option);
          label.append(input, option.label + '　' + (option.disabled ? '指10専用' : option.name));
          find('fieldset div').append(label);
        }
        find('input:enabled')?.focus({preventScroll:true});
      }
    } catch (e) { if (modal.open && run === revision) fail(e); }
  }
  show(index);
  return done;
}

async function upgradeDialog(upgrades, opener) {
  const modal = document.createElement('dialog');
  modal.className = 'inv-compare inv-upgrades';
  modal.setAttribute('aria-label', '更新候補');
  modal.innerHTML = `<header>更新候補
    <button data-key="expected">期待値</button><button data-key="dps">DPS</button>
    <button data-key="hpMax">HP</button><button data-close>閉じる</button></header>
    <p role="status">計算中…</p><table hidden><thead><tr><th>更新候補</th>
    <th>期待値差</th><th>DPS差</th><th>HP差</th></tr></thead><tbody></tbody></table>`;
  const status = modal.querySelector('p'), table = modal.querySelector('table');
  const buttons = [...modal.querySelectorAll('[data-key]')];
  for (const button of buttons) button.disabled = true;
  modal.querySelector('[data-close]').onclick = () => modal.close();
  modal.onclose = () => { modal.remove(); if (opener.isConnected) opener.focus(); };
  document.body.append(modal);
  modal.showModal();
  try {
    const {current, rows, spare} = await upgrades();
    if (!modal.open) return;
    const fmt = new Intl.NumberFormat('ja-JP', {maximumFractionDigits:1, signDisplay:'exceptZero'});
    const body = table.tBodies[0];
    function render(key) {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.key === key));
      rows.sort((a,b) => (b[key] ?? -Infinity) - (a[key] ?? -Infinity));
      body.replaceChildren();
      let rank = 0;
      for (const [i,row] of rows.entries()) {
        const tr = body.insertRow();
        if (row[key] !== rows[i-1]?.[key]) rank = i + 1;
        tr.insertCell().textContent = (row[key] > 0 ? rank + '位 ' : '— ') + row.label;
        for (const [j,b] of buttons.entries()) {
          const value = row.delta[b.dataset.key], cell = tr.insertCell();
          cell.dataset.label = table.tHead.rows[0].cells[j+1].textContent;
          cell.textContent = value == null ? '—' : fmt.format(value);
          cell.className = value > 0 ? 'gain' : value < 0 ? 'loss' : '';
        }
      }
      status.textContent = [current.skill || 'スキル未選択', spare < 1 && '配分残りなし',
        !rows.length ? '更新候補なし' : !rows.some(row => row[key] > 0) && '増加なし'].filter(Boolean).join('・');
      table.hidden = !rows.length;
      modal.scrollTop = 0;
    }
    for (const b of buttons) {
      b.disabled = !rows.some(row => row[b.dataset.key] != null);
      b.onclick = () => render(b.dataset.key);
    }
    render(buttons.find(b => !b.disabled)?.dataset.key || 'hpMax');
  } catch (error) {
    status.textContent = '試算できません。' + error.message;
  }
}

function enhancementDialog(enhance, opener, notify) {
  const modal = document.createElement('dialog');
  modal.className = 'inv-compare';
  modal.setAttribute('aria-label', '装着中の装備の一括試算');
  modal.innerHTML = `<header>装着中の装備の一括試算<button type="button">閉じる</button></header>
    <div><label><span></span><select autofocus aria-label="製錬段階"></select></label>
    <label><span></span><select aria-label="封印解放数"></select></label></div>
    <p role="status"></p><table hidden><thead><tr><th>項目</th><th>現状</th><th>試算後</th><th>差</th></tr></thead><tbody></tbody></table>`;
  const [stage, count] = modal.querySelectorAll('select');
  const status = modal.querySelector('p'), table = modal.querySelector('table');
  const body = table.tBodies[0];
  let revision = 0;
  async function update() {
    const run = ++revision;
    modal.querySelector('.sim-notice')?.remove();
    for (const select of [stage, count]) {
      select.previousElementSibling.textContent = select.getAttribute('aria-label') + ' ' + select.selectedOptions[0].text;
    }
    table.hidden = true;
    body.replaceChildren();
    if (!stage.value && !count.value) {
      status.textContent = '製錬段階か封印解放数を選択してください';
      return;
    }
    status.textContent = '計算中…';
    try {
      const { current, after, notes, empty, noSeirenOps } = await enhance({
        stage: stage.value ? Number(stage.value) : null,
        count: count.value ? Number(count.value) : null,
      });
      if (run !== revision || !modal.open) return;
      if (empty) {
        status.textContent = '装着中の装備がありません';
        return;
      }
      status.textContent = [...notes, current.skill || 'ダメージ計算でスキルを選択してください'].join('\n');
      const priority = ['expected', 'dps', 'physDamagePercent', 'physCritRate', 'hpMax', 'atkMin', 'atkMax', 'def'];
      const rank = ([key]) => priority.includes(key) ? priority.indexOf(key) : priority.length;
      const deltas = [];
      for (const [key, label, unit = ''] of previewFields(current, after).sort((a,b) => rank(a) - rank(b))) {
        const { delta } = comparisonRow(body, table.tHead.rows[0].cells, current, after, key, label, unit);
        if (delta != null) deltas.push(delta);
      }
      table.hidden = false;
      if (noSeirenOps && deltas.length && deltas.every(delta => delta === 0)) {
        notify('製錬OPが未選択のため変化なし', 'warning', modal);
      }
    } catch {
      if (run === revision) status.textContent = '試算できませんでした。装着中の装備と指定値を確認してください';
    }
  }
  for (const [select, limit] of [[stage, 15], [count, 4]]) {
    select.add(new Option('変更なし', ''));
    for (let i = 0; i <= limit; i++) select.add(new Option(String(i), String(i)));
    select.onchange = update;
  }
  modal.querySelector('button').onclick = () => modal.close();
  modal.onclose = () => {
    modal.remove();
    if (opener.isConnected) opener.focus();
  };
  document.body.append(modal);
  modal.showModal();
  update();
}

function comparisonDialog(sets, active, compare, opener) {
  const modal = document.createElement('dialog');
  modal.className = 'inv-compare';
  modal.setAttribute('aria-label', '装備セット比較');
  modal.innerHTML = `<header>装備セット比較<button autofocus>閉じる</button></header>
    <div><label><span></span><select aria-label="比較元"></select></label> → <label><span></span><select aria-label="比較先"></select></label></div>
    <label class="inv-compare-mode"><input type="checkbox"> 条件を満たす装備だけで比較</label>
    <p role="status"></p><table><thead><tr><th>項目</th><th>比較元</th><th>比較先</th><th>差</th><th>目標</th></tr></thead><tbody></tbody></table>`;
  const [left, right] = modal.querySelectorAll('select');
  const validOnly = modal.querySelector('input');
  const status = modal.querySelector('p'), body = modal.querySelector('tbody');
  const headings = modal.querySelector('thead tr').cells;
  const goals = new Map();
  let revision = 0;
  async function update() {
    const run = ++revision;
    for (const select of [left, right]) select.previousElementSibling.textContent = select.selectedOptions[0].textContent;
    body.replaceChildren();
    body.closest('table').hidden = true;
    status.textContent = '計算中…';
    try {
      const results = await Promise.allSettled([left, right].map(select => compare(sets[Number(select.value)], validOnly.checked)));
      if (run !== revision || !modal.open) return;
      const [a, b] = results.map(result => result.value);
      const notes = results.flatMap((result, i) => {
        const side = i ? '比較先' : '比較元';
        if (result.status === 'rejected') return [`${side}：${result.reason.message}`];
        const { excluded, total, values } = result.value;
        return excluded?.length ? [
          `${side}：${values ? `有効 ${total - excluded.length}/${total}件` : `有効 0/${total}件（条件を満たす装備なし）`}。除外 ${excluded.join('、')}`,
        ] : [];
      });
      if (a?.values || b?.values) notes.push(a?.skill || b?.skill || 'ダメージ計算でスキルを選択してください');
      status.textContent = notes.join('\n');
      const rows = a?.values || b?.values;
      if (!rows) return;
      body.closest('table').hidden = false;
      for (const [key, label, unit = '', editable] of comparisonFields) {
        const { row, cells, suffix, format } = comparisonRow(body, headings, a, b, key, label, unit);
        if (!editable) {
          row.insertCell();
          continue;
        }
        const input = document.createElement('input');
        input.type = 'number';
        input.step = unit ? 'any' : '1';
        input.setAttribute('aria-label', label + 'の目標' + unit);
        input.value = goals.get(key) ?? '';
        const target = row.insertCell();
        target.dataset.label = headings[4].textContent;
        target.append(input);
        function updateGoal() {
          const goal = input.validity.valid ? input.valueAsNumber : NaN;
          goals.set(key, input.value);
          const gaps = comparisonValues(a, b, key, unit, goal).slice(3);
          gaps.forEach((gap, i) => {
            cells[i].querySelector('small')?.remove();
            if (gap == null) return;
            const note = document.createElement('small');
            const n = Number(gap.toFixed(6));
            note.className = n < 0 ? 'loss' : 'gain';
            note.textContent = n === 0 ? '達成' : (n < 0 ? '不足' : '超過') + format(Math.abs(n)) + suffix;
            cells[i].append(note);
          });
        }
        input.oninput = updateGoal;
        updateGoal();
      }
    } catch (error) {
      if (run === revision) status.textContent = error.message;
    }
  }
  for (const select of [left, right]) {
    select.add(new Option('現在の装備', -1));
    sets.forEach((set, i) => select.add(new Option(set.name, i)));
    select.onchange = update;
  }
  right.value = active;
  validOnly.onchange = update;
  modal.querySelector('button').onclick = () => modal.close();
  modal.onclose = () => {
    modal.remove();
    if (opener.isConnected) opener.focus();
  };
  document.body.append(modal);
  modal.showModal();
  update();
}

export function inventoryView({ inventory, capacity, getItem, iconUrl, clean, save, target, status,
  getJob, equip, compare, enhance, upgrades, notify, logWork }) {
  let busy = false;
  let page = 0, all = false, query = '', part = '', starred = false, revision = 0;
  const cache = new WeakMap();
  const painted_sokomin = new WeakMap();
  async function record(inv) {
    if (!cache.has(inv)) {
      const item = await getItem(inv.itemId);
      if (!item) return null;
      const name = clean(item.name || '');
      cache.set(inv, { name, search: normalize(name), icon: iconUrl(item.imgId),
        part: resolveItemPart(item) === 9 ? 'ring' : resolveEquipSlot(item) || 'other' });
    }
    return cache.get(inv);
  }

  const panels = ['inv-grid', 'inv-grid-edit'].map(id => {
    const grid = document.getElementById(id);
    const bar = document.createElement('div');
    bar.className = 'inv-tools';
    bar.innerHTML = `
      <div><button data-mode="usual">よく使う装備</button><button data-mode="all">すべて</button>
        <button data-set="equip">一括装着</button><button data-set="compare">比較</button><button type="button" data-enhance>強化試算</button><button type="button" data-upgrades>更新候補</button>
        <span class="inv-total"></span><span class="inv-pages"><button aria-label="前のページ">‹</button>
        <select aria-label="ページ"></select><button aria-label="次のページ">›</button></span></div>
      <div class="inv-tabs" role="group" aria-label="装備セット切替"></div>
      <div><select class="inv-sets" aria-label="装備セット"></select>
        <button data-action="new">＋作成</button><button data-set="copy">複製</button><button data-action="rename">改名</button>
        <button data-action="delete">削除</button>
        <input type="search" placeholder="装備名" aria-label="装備名">
        <select class="inv-part" aria-label="部位"><option value="">全部位</option></select>
        <button class="inv-star" aria-label="職業別お気に入りのみ">★</button></div>
      <output role="status"></output>`;
    grid.before(bar);
    const find = sel => bar.querySelector(sel);
    const search = find('input'), filter = find('.inv-part'), sets = find('.inv-sets');
    const pages = find('.inv-pages'), jump = pages.querySelector('select');
    for (const [value, label] of Object.entries(parts)) filter.add(new Option(label, value));
    const refresh = (nextPage = 0) => {
      page = nextPage;
      for (const panel of panels) panel.grid.scrollTop = 0;
      render().catch(fail);
    };
    function mode(showAll) {
      all = showAll;
      query = part = '';
      starred = false;
      refresh();
    }
    find('[data-mode=usual]').onclick = () => mode(false);
    find('[data-mode=all]').onclick = () => mode(true);
    search.oninput = () => { query = search.value; all = true; refresh(); };
    filter.onchange = () => { part = filter.value; all = true; refresh(); };
    find('.inv-star').onclick = () => { starred = !starred; all = true; refresh(); };
    jump.onchange = () => refresh(Number(jump.value));
    pages.firstElementChild.onclick = () => refresh(page - 1);
    pages.lastElementChild.onclick = () => refresh(page + 1);
    const message = find('output');
    find('[data-set=copy]').onclick = () => {
      if (!inventory.duplicateSet()) return alert('装備セットは100件までです');
      save();
      mode(false);
    };
    const rank = find('[data-upgrades]');
    rank.onclick = () => upgradeDialog(upgrades, rank);
    const trial = find('[data-enhance]');
    trial.onclick = () => enhancementDialog(enhance, trial, notify);
    find('[data-set=compare]').onclick = () => {
      const { sets, active } = inventory.groups;
      comparisonDialog(sets, active, compare, find('[data-set=compare]'));
    };
    find('[data-set=equip]').onclick = async () => {
      if (busy) return;
      busy = true;
      message.textContent = '装着中…';
      try {
        const set = inventory.groups.sets[inventory.groups.active];
        await equip(set);
        message.textContent = set.name + ' を装着しました';
      } catch (error) {
        message.textContent = '';
        notify(error.message, 'error', message);
      }
      finally { busy = false; }
    };
    const choose = index => {
      if (index !== inventory.groups.active) logWork('セット切替・' + (inventory.groups.sets[index]?.name ?? 'セットなし'));
      inventory.groups.active = index;
      save();
      mode(false);
    };
    sets.onchange = () => choose(Number(sets.value));
    const tabs = find('.inv-tabs');
    new ResizeObserver(() => revealSelectedTab(tabs)).observe(tabs);
    tabs.onclick = event => {
      const button = event.target.closest('button');
      if (button) choose(Number(button.dataset.index));
    };
    for (const button of bar.querySelectorAll('[data-action]')) button.onclick = () => {
      const groups = inventory.groups;
      const current = groups.sets[groups.active];
      const action = button.dataset.action;
      if (action === 'delete') {
        if (!current || !confirm('「' + current.name + '」のセットだけを削除しますか？')) return;
        groups.sets.splice(groups.active, 1);
        groups.active = -1;
      } else {
        const create = action === 'new';
        if (create && groups.sets.length >= 100) return alert('装備セットは100件までです');
        const name = prompt('セット名（32文字まで）', create ? '' : current.name)?.trim();
        if (!name) return;
        if (name.length > 32 || groups.sets.some(s => (create || s !== current) && s.name === name))
          return alert('重複しない32文字以内の名前を入力してください');
        if (create) {
          const slots = [...inventory.items()].filter(i => i.equippedSlot).map(i => i.slotIndex);
          groups.active = groups.sets.push({ name, slots }) - 1;
        } else current.name = name;
      }
      save();
      if (action === 'new') mode(true);
      else refresh();
    };
    grid.addEventListener('click', event => {
      const button = event.target.closest('button[data-mark]');
      if (!button) return;
      event.stopImmediatePropagation();
      const idx = Number(button.parentElement.dataset.slotIndex);
      const groups = inventory.groups;
      const list = button.dataset.mark === 'star' ? inventory.favoritesFor(getJob(), true) : groups.sets[groups.active]?.slots;
      if (!inventory.get(idx) || !list) return;
      const at = list.indexOf(idx);
      if (at < 0) list.push(idx);
      else list.splice(at, 1);
      if (button.dataset.mark !== 'star') {
        logWork('所持枠' + (idx + 1) + 'を「' + groups.sets[groups.active].name + (at < 0 ? '」に追加' : '」から除外'));
      }
      save();
      render().catch(fail);
    }, true);
    for (let i = 0; i < PAGE; i++) {
      const cell = document.createElement('div');
      cell.className = 'inv-cell is-empty';
      grid.append(cell);
    }
    return { grid, find, search, filter, sets, pages, jump };
  });

  function fail(error) { console.warn(error); status('装備を表示できません'); }
  async function render() {
    const run = ++revision;
    const items = [...inventory.items()], groups = inventory.groups;
    const job = getJob();
    const starredSlots = inventory.favoritesFor(job);
    const current = groups.sets[groups.active], favorites = new Set(starredSlots);
    const members_min = new Set(current?.slots);
    let list = visibleItems(items, { ...groups, favorites: starredSlots }, all);
    if (starred) list = list.filter(i => favorites.has(i.slotIndex));
    const term = normalize(query);
    if (term || part) {
      const records = await Promise.all(list.map(record));
      if (run !== revision) return;
      list = list.filter((_, i) => (!term || records[i]?.search.includes(term)) && (!part || records[i]?.part === part));
    }
    const count = Math.max(1, Math.ceil(list.length / PAGE));
    page = Math.max(0, Math.min(count - 1, page));
    const slice = list.slice(page * PAGE, (page + 1) * PAGE);
    const records = await Promise.all(slice.map(record));
    if (run !== revision || slice.some(inv => inventory.get(inv.slotIndex) !== inv)) return;
    for (const { grid, find, search, filter, sets, pages, jump } of panels) {
      find('[data-mode=usual]').setAttribute('aria-pressed', !all);
      find('[data-mode=all]').setAttribute('aria-pressed', all);
      find('output').textContent = '';
      find('[data-set=copy]').disabled = !current;
      find('[data-set=equip]').disabled = !current?.slots.length;
      find('[data-set=compare]').disabled = !current;
      find('.inv-star').title = 'この職業のお気に入りのみ';
      find('.inv-star').setAttribute('aria-pressed', starred);
      find('.inv-total').textContent = (list.length !== items.length ? list.length + '件 · ' : '') + items.length + '/' + capacity;
      if (search.value !== query) search.value = query;
      filter.value = part;
      const labels = ['セットなし', ...groups.sets.map(s => s.name)];
      const tabs = find('.inv-tabs');
      const changed = sets.length !== labels.length || labels.some((s,i) => sets.options[i].textContent !== s);
      if (changed) {
        sets.replaceChildren(...labels.map((s,i) => new Option(s, i - 1)));
        tabs.replaceChildren(...groups.sets.map(({ name }, index) => {
          const tab = document.createElement('button');
          tab.type = 'button';
          tab.dataset.index = index;
          tab.textContent = name;
          return tab;
        }));
      }
      if (changed || sets.value !== String(groups.active)) {
        sets.value = groups.active;
        for (const tab of tabs.children) {
          tab.setAttribute('aria-pressed', Number(tab.dataset.index) === groups.active);
        }
        revealSelectedTab(tabs);
      }
      find('[data-action=rename]').disabled = find('[data-action=delete]').disabled = !current;
      pages.hidden = count === 1;
      if (jump.length !== count) jump.replaceChildren(...Array.from({length:count}, (_,i) => new Option((i+1)+'/'+count,i)));
      jump.value = page;
      pages.firstElementChild.disabled = !page;
      pages.lastElementChild.disabled = page === count - 1;
      Array.from(grid.children).forEach((cell,i) => {
        const inv = slice[i], rec = records[i];
        if (!inv) {
          painted_sokomin.delete(cell);
          if (cell.hasAttribute('data-inv-id')) {
            cell.replaceChildren();
            cell.className = 'inv-cell is-empty';
            cell.removeAttribute('tabindex');
            cell.removeAttribute('aria-label');
            delete cell.dataset.invId;
            delete cell.dataset.slotIndex;
          }
          return;
        }
        const idx = inv.slotIndex;
        const editing = grid.id === 'inv-grid-edit' && target() === idx;
        const state = [idx, !!inv.equippedSlot, !!inv.canEquip, editing, members_min.has(idx),
          favorites.has(idx), current?.name].join('|');
        const last = painted_sokomin.get(cell);
        if (rec && last?.record === rec && last.state === state) return;
        painted_sokomin.set(cell, { record: rec, state });
        cell.className = 'inv-cell';
        cell.classList.toggle('is-equipped', !!inv.equippedSlot);
        cell.classList.toggle('is-ng', grid.id === 'inv-grid' && !inv.canEquip && !inv.equippedSlot);
        cell.classList.toggle('is-edit-target', editing);
        cell.classList.toggle('inv-member', members_min.has(idx));
        cell.dataset.slotIndex = cell.dataset.invId = idx;
        if (!cell.firstChild) cell.innerHTML = '<button type="button" class="inv-action"><img class="inv-icon" alt=""></button><button data-mark="star"></button><button data-mark="set"></button>';
        const [action, star, set] = cell.children;
        const img = action.firstElementChild;
        if (rec?.icon && img.getAttribute('src') !== rec.icon) {
          img.onerror = () => { img.style.visibility = 'hidden'; };
          img.style.visibility = '';
          img.src = rec.icon;
        }
        img.style.display = rec?.icon ? '' : 'none';
        img.alt = rec?.name || '';
        cell.tabIndex = -1;
        action.setAttribute('aria-label', img.alt + (grid.id === 'inv-grid-edit' ? 'を編集' : inv.equippedSlot ? 'を外す' : 'を装備'));
        star.textContent = favorites.has(idx) ? '★' : '☆';
        star.setAttribute('aria-pressed', favorites.has(idx));
        star.title = favorites.has(idx) ? 'この職業のお気に入りから外す' : 'この職業のお気に入りに追加';
        set.hidden = !current;
        set.textContent = members_min.has(idx) ? '✓' : '＋';
        set.title = current ? current.name + (members_min.has(idx) ? 'から外す' : 'に追加') : '';
      });
    }
  }
  return { render, reset() { page = 0; all = starred = false; query = part = ''; revision++; } };
}

