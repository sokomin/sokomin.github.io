import { calculateDisassemblyEstimate, resolveDisassemblyBaseItem, describeDisassemblyOption, disassemblyInputKey } from './potential_disassembly.js';

export function createDisassemblyView({
  $, loader, Item, inventory, resolveItemPart, getSelected, optionDisplayName,
  stripGameTags, esc, scheduleAutosave, document, fetch,
}) {
  let initialized = false;
  let rulesPromise = null;
  let renderToken = 0;
  function manualFor(inv) {
    return inv.disassemblyManual?.key === disassemblyInputKey(inv) ? inv.disassemblyManual.values : {};
  }

  function loadRules() {
    if (!rulesPromise) {
      rulesPromise = fetch('./lib/data/potential_disassembly.json')
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        }).catch((error) => { rulesPromise = null; throw error; });
    }
    return rulesPromise;
  }

  function describeOption(op) {
    const entry = describeDisassemblyOption(op, loader.optionPrefix);
    if (!entry) return null;
    const gradeLabels = {
      normal: '一般', set: 'セット', dx: 'DX', ult: 'ULT', npc: 'NPC', college: '協会',
    };
    return {
      name: optionDisplayName(entry.name || '', { familyId: op.familyId, rowId: entry.id, sortid: entry.sortid }),
      gradeClass: entry.gradeClass,
      gradeLabel: gradeLabels[entry.gradeClass] || entry.gradeClass,
    };
  }

  function renderManualControls(unknowns, manual) {
    if (!unknowns.length) return '';
    const controls = unknowns.map((unknown) => {
      let input;
      if (unknown.input === 'select') {
        const options = (unknown.options || []).map((option) => {
          const selected = String(manual[unknown.id] ?? '') === String(option.value) ? ' selected' : '';
          return `<option value="${esc(option.value)}"${selected}>${esc(option.label)}</option>`;
        }).join('');
        input = `<select data-disassembly-manual="${esc(unknown.id)}"><option value="">（等級を選択）</option>${options}</select>`;
      } else {
        const value = manual[unknown.id] ?? '';
        input = `<input type="number" min="${Number(unknown.min) || 0}" step="1" value="${esc(value)}" placeholder="ポイント" data-disassembly-manual="${esc(unknown.id)}">`;
      }
      return `<div>${esc(unknown.label)}<small>${esc(unknown.detail || '')}</small></div>${input}`;
    }).join('');
    return `<div class="potential-disassembly-manual"><div class="potential-disassembly-manual-title">分解条件</div>${controls}</div>`;
  }

  function renderEstimate(item, estimate, manual) {
    const result = $('potential-disassembly-result');
    if (!result) return;
    const itemName = stripGameTags(item.name || `itemId=${item.id}`);
    if (!estimate.eligible) {
      result.innerHTML = `
        <div class="potential-disassembly-item-name">${esc(itemName)}</div>
        <div class="potential-disassembly-total">
          <span>${esc(estimate.reason)}</span>
        </div>
      `;
      return;
    }

    const rows = estimate.rows.map((row) => {
      const points = row.points == null ? '未入力' : `+${row.points}`;
      const detail = row.detail ? `<small>（${esc(row.detail)}）</small>` : '';
      return `<tr class="${row.pending ? 'is-pending' : ''}"><td>${esc(row.label)} ${detail}</td><td class="col-points">${esc(points)}</td></tr>`;
    }).join('');

    result.innerHTML = `
      <div class="potential-disassembly-item-name">${esc(itemName)}</div>
      <div class="potential-disassembly-total">
        <span>分解ポイント: <strong>${estimate.complete ? estimate.cappedTotal : '—'}</strong> ${esc(estimate.currencyLabel)}</span>
      </div>
      <table class="potential-disassembly-breakdown">
        <thead><tr><th>加算項目</th><th class="col-points">ポイント</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="2">加算項目なし</td></tr>'}</tbody>
      </table>
      ${renderManualControls(estimate.inputs || estimate.unknowns, manual)}
    `;
  }

  async function renderSelected() {
    const token = ++renderToken;
    const select = $('potential-disassembly-item');
    const result = $('potential-disassembly-result');
    if (!select || !result) return;
    if (select.value === '') {
      result.innerHTML = '<span class="potential-disassembly-empty">インベントリの装備を選択してください。</span>';
      return;
    }
    const slotIndex = Number(select.value);
    if (!Number.isInteger(slotIndex) || slotIndex < 0) {
      result.innerHTML = '<span class="potential-disassembly-empty">インベントリの装備を選択してください。</span>';
      return;
    }
    const inv = inventory.get(slotIndex);
    if (!inv) {
      result.innerHTML = '<span class="potential-disassembly-empty">選択した装備が見つかりません。</span>';
      return;
    }
    try {
      const [item, rules] = await Promise.all([Item.get(inv.itemId), loadRules()]);
      if (token !== renderToken) return;
      if (!item) throw new Error('アイテムデータが見つかりません');
      const isRing = resolveItemPart(item) === 9;
      const baseItem = isRing ? item : await resolveDisassemblyBaseItem(item, (loader.itemsSearch ?? await loader.ensureSearch()).rows, id => Item.get(id));
      if (token !== renderToken || inventory.get(slotIndex) !== inv) return;
      const manual = manualFor(inv);
      const estimate = calculateDisassemblyEstimate({
        inv,
        item,
        rules,
        isRing,
        describeOption,
        manual,
        baseItem,
      });
      renderEstimate(item, estimate, manual);
    } catch (error) {
      if (token !== renderToken || inventory.get(slotIndex) !== inv) return;
      console.warn('[PotentialDisassembly] render failed:', error);
      result.innerHTML = `<span class="potential-disassembly-empty">分解見積もりを読み込めませんでした: ${esc(error.message || error)}</span>`;
    }
  }

  async function refresh({ preferSelected = false } = {}) {
    if (!initialized) return;
    const select = $('potential-disassembly-item');
    if (!select) return;
    const previous = select.value;
    const entries = [];
    for (const inv of inventory.items()) {
      const item = await Item.get(inv.itemId);
      entries.push({ inv, item });
    }
    select.innerHTML = '<option value="">（装備を選択）</option>';
    for (const { inv, item } of entries) {
      const option = document.createElement('option');
      option.value = String(inv.slotIndex);
      option.textContent = `所持枠 ${inv.slotIndex + 1}　${stripGameTags(item?.name || '')}${inv.equippedSlot ? '（装備中）' : ''}`;
      select.appendChild(option);
    }
    const preferred = preferSelected && getSelected()?.inv ? String(getSelected().inv.slotIndex) : previous;
    if ([...select.options].some((option) => option.value === preferred)) select.value = preferred;
    else if (entries.length === 1) select.value = String(entries[0].inv.slotIndex);
    else select.value = '';
    await renderSelected();
  }

  async function init() {
    if (initialized) return;
    initialized = true;
    $('potential-disassembly-item')?.addEventListener('change', () => renderSelected());
    $('potential-disassembly-refresh')?.addEventListener('click', () => refresh());
    $('potential-disassembly-result')?.addEventListener('change', (event) => {
      const input = event.target.closest('[data-disassembly-manual]');
      const selected = $('potential-disassembly-item')?.value;
      const slotIndex = selected === '' ? NaN : Number(selected);
      if (!input || !Number.isInteger(slotIndex) || slotIndex < 0) return;
      const inv = inventory.get(slotIndex);
      if (!inv) return;
      const manual = { ...manualFor(inv) };
      manual[input.getAttribute('data-disassembly-manual')] = input.value;
      inv.disassemblyManual = { key: disassemblyInputKey(inv), values: manual };
      scheduleAutosave();
      renderSelected();
    });
    await loadRules();
    await refresh({ preferSelected: true });
  }

  return { init, refresh, isInitialized: () => initialized };
}
