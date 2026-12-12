(() => {
  'use strict';
  const panels = [];
  const normal = document.querySelector('table[data-skill-key="1329"]') !== null;
  const start = normal ? 1 : 0;
  let last = String(start);

  function calculated(rule, n) {
    const [, first, step, scale, cap, unit, mode, high, delta] = rule;
    const raw = first + n * step;
    let num = (cap ? Math.min(raw, cap) : raw) / scale;
    if (mode === 'round') num = Math.round(num);
    if (mode === 'floor') num = Math.floor(num);
    if (mode === 'range') return num + '～' + (high + delta * n) / scale;
    return num + unit;
  }

  // Keep the values from the table for rows without a verified formula.
  function listed(table, row, unit) {
    const heading = [...table.rows].find(r => ['スキル補正','レベル'].includes(r.cells[0]?.textContent.trim()));
    const values = new Map();
    for (let i = 1; i < row.cells.length; i++) {
      const label = heading.cells[i].textContent.trim().replace(/^＋/,'');
      let value = row.cells[i].textContent.trim();
      const single = value.match(/^Lv(\d+)：(.+)$/);
      if (single) { values.set(+single[1], single[2]); continue; }
      if (!/^\d+$/.test(label) || !value) continue;
      if (unit && /^[+-]?[\d,.]+$/.test(value)) value += unit;
      values.set(+label, value.replace(/\s*[~〜]\s*/g,'～'));
    }
    return values;
  }

  function update(active) {
    const text = active.value.normalize('NFKC').trim().replace(/^\+/, '');
    const valid = /^\d{1,6}$/.test(text) && Number(text) >= start;
    active.setAttribute('aria-invalid', String(!valid));
    for (const { input, output, fields, hint } of panels) {
      if (!valid) {
        if (input === active) {
          output.hidden = true;
          input.parentElement.nextElementSibling.hidden = false;
        }
        continue;
      }
      input.parentElement.nextElementSibling.hidden = true;
      output.hidden = false;
      if (input !== active) {
        input.value = text;
        input.removeAttribute('aria-invalid');
      }
      if (text !== last || !output.hasAttribute('data-ready')) {
        let count = 0;
        for (const { value, item, get } of fields) {
          const next = get(Number(text));
          item.hidden = next == null;
          if (next != null) {
            count++;
            if (value.textContent !== next) value.textContent = next;
          }
        }
        hint.hidden = count !== 0;
        output.dataset.ready = '';
      }
    }
    if (valid) last = text;
  }

  for (const table of document.querySelectorAll('table[data-awake]')) {
    const box = document.createElement('div');
    box.className = 'awake-bonus';
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.value = last;
    const title = table.rows[0].textContent.trim().replace(/^\[専用覚醒\]\s*/, '');
    input.setAttribute('aria-label', title + (normal ? ' スキルLv' : ' スキル補正'));
    label.append(normal ? 'スキルLv ' : 'スキル補正 ＋', input);
    const message = document.createElement('span');
    message.setAttribute('role', 'alert');
    message.textContent = start + '～999999の整数を入力してください';
    message.hidden = true;
    const output = document.createElement('output');
    output.setAttribute('aria-live', 'off');
    const fields = [];
    function add(name, get) {
      const item = document.createElement('span');
      const value = document.createElement('b');
      item.append(name + ' ', value);
      output.append(item);
      fields.push({ item, value, get });
    }
    for (const rule of JSON.parse(table.dataset.awake)) {
      add(rule[0], n => calculated(rule, n));
    }
    const series = JSON.parse(table.dataset.series);
    const choices = new Set();
    for (const row of table.querySelectorAll('tr[data-list]')) {
      const [name, unit] = series[Number(row.dataset.list)];
      const values = listed(table, row, unit);
      for (const n of values.keys()) choices.add(n);
      add(name, n => values.get(n));
    }
    const hint = document.createElement('span');
    hint.hidden = true;
    if (!table.dataset.awake || table.dataset.awake === '[]') {
      hint.textContent = '表の値を表示 ';
      for (const n of choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = '＋' + n;
        button.addEventListener('click', () => { input.value = String(n); update(input); });
        hint.append(button);
      }
    }
    output.append(hint);
    box.append(label, message, output);
    const scroll = table.parentElement;
    const anchor = [...scroll.classList].some(c => c.endsWith('-table-scroll')) ? scroll : table;
    anchor.before(box);
    panels.push({ input, output, fields, hint });
    input.addEventListener('focus', () => { input.select(); output.setAttribute('aria-live','polite'); });
    input.addEventListener('input', event => { if (!event.isComposing) update(input); });
    input.addEventListener('compositionend', () => update(input));
    input.addEventListener('blur', () => {
      output.setAttribute('aria-live','off');
      input.value = String(Number(last));
      update(input);
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing && input.getAttribute('aria-invalid') !== 'true') input.blur();
    });
  }
  if (panels.length) update(panels[0].input);
})();
