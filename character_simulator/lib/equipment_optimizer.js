export function createEquipmentOptimizer({
  $, inventory, isAreaBossRing, Item, readCharacter, updateEquipmentMetadata,
  resolveEquipSlot, resolveItemPart, recalcAll, DamageCalc, setAutosaveSuppressed,
}) {
  const BODY_SLOTS = ['weapon', 'sub_weapon', 'neck', 'head', 'back_ear', 'waist', 'hand', 'body', 'foot'];
  const RING_SLOTS = Array.from({ length: 10 }, (_, i) => 'ring_' + i);
  const ALL_SLOTS = [...BODY_SLOTS, ...RING_SLOTS];
  const SLOT_LABELS = {
    weapon: 'weapon',
    sub_weapon: 'sub weapon',
    neck: 'neck',
    head: 'head',
    back_ear: 'back/ear',
    waist: 'waist',
    hand: 'hand',
    body: 'body',
    foot: 'foot',
    ring_0: 'ring 1',
    ring_1: 'ring 2',
    ring_2: 'ring 3',
    ring_3: 'ring 4',
    ring_4: 'ring 5',
    ring_5: 'ring 6',
    ring_6: 'ring 7',
    ring_7: 'ring 8',
    ring_8: 'ring 9',
    ring_9: 'ring 10',
  };

  let running = false;
  let stopRequested = false;
  let originalSnapshot = null;
  let results = [];

  function html(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);
  }

  function num(id, fallback) {
    const v = Number($(id)?.value);
    return Number.isFinite(v) ? v : fallback;
  }

  function setStatus(text) {
    const el = $('optimizer-status');
    if (el) el.textContent = text || '';
  }

  function setRunningState(value) {
    running = value;
    const runBtn = $('optimizer-run');
    const stopBtn = $('optimizer-stop');
    if (runBtn) runBtn.disabled = value;
    if (stopBtn) stopBtn.disabled = !value;
  }

  function snapshotSlots() {
    const snap = new Map();
    for (const inv of inventory.items()) snap.set(inv, inv.equippedSlot || null);
    return snap;
  }

  function restoreSlots(snap) {
    if (!snap) return;
    for (const inv of inventory.items()) inv.equippedSlot = snap.get(inv) || null;
  }

  function readBuildFromInventory() {
    const build = Object.create(null);
    for (const slot of ALL_SLOTS) build[slot] = null;
    for (const inv of inventory.items()) {
      if (inv.equippedSlot && ALL_SLOTS.includes(inv.equippedSlot)) {
        build[inv.equippedSlot] = inv;
      }
    }
    return build;
  }

  function cloneBuild(build) {
    const out = Object.create(null);
    for (const slot of ALL_SLOTS) out[slot] = build?.[slot] || null;
    return out;
  }

  function buildSignature(build) {
    return ALL_SLOTS.map((slot) => build?.[slot]?.slotIndex ?? '-').join('|');
  }

  function applyBuild(build) {
    for (const inv of inventory.items()) inv.equippedSlot = null;
    const used = new Set();
    for (const slot of ALL_SLOTS) {
      const inv = build?.[slot] || null;
      if (!inv || used.has(inv)) continue;
      if (slot !== 'ring_9' && isAreaBossRing(inv.itemId)) continue;
      inv.equippedSlot = slot;
      used.add(inv);
    }
  }

  function assignChoice(build, slot, inv) {
    const next = cloneBuild(build);
    if (inv) {
      for (const s of ALL_SLOTS) {
        if (next[s] === inv) next[s] = null;
      }
      if (slot !== 'ring_9' && isAreaBossRing(inv.itemId)) return next;
    }
    next[slot] = inv || null;
    return next;
  }

  async function itemName(inv) {
    if (!inv) return '装備なし';
    const item = await Item.get(inv.itemId);
    return item?.name || '名称を取得できない装備';
  }

  async function buildDiffText(build, baseBuild) {
    const lines = [];
    for (const slot of ALL_SLOTS) {
      const before = baseBuild?.[slot] || null;
      const after = build?.[slot] || null;
      if (before === after) continue;
      const b = await itemName(before);
      const a = await itemName(after);
      lines.push(`${SLOT_LABELS[slot] || slot}: ${b} -> ${a}`);
    }
    return lines.length ? lines.join('\n') : '変更なし';
  }

  async function collectCandidates(limit) {
    const bySlot = Object.create(null);
    for (const slot of BODY_SLOTS) bySlot[slot] = [];
    bySlot.ring = [];

    const ch = readCharacter();
    for (const inv of inventory.items()) {
      const item = await Item.get(inv.itemId);
      if (!item) continue;
      updateEquipmentMetadata(inv, item, ch);
      if (!inv.canEquip && !inv.equippedSlot) continue;

      const slot = resolveEquipSlot(item, ch);
      if (slot && BODY_SLOTS.includes(slot)) {
        bySlot[slot].push(inv);
        continue;
      }
      if (resolveItemPart(item) === 9 || isAreaBossRing(inv.itemId)) {
        bySlot.ring.push(inv);
      }
    }

    for (const slot of Object.keys(bySlot)) {
      const seen = new Set();
      bySlot[slot] = bySlot[slot].filter((inv) => {
        const key = inv.slotIndex;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, limit);
    }
    return bySlot;
  }

  function scoreOf(result, metric) {
    if (result?.[metric] == null) return -Infinity;
    const v = Number(result[metric]);
    return Number.isFinite(v) ? v : -Infinity;
  }

  async function evaluateBuild(build, metric, baseBuild, tag) {
    if (stopRequested) throw new Error('stopped');
    applyBuild(build);
    await recalcAll();
    const damage = DamageCalc.getLastResult();
    if (!damage) return null;
    const actualBuild = readBuildFromInventory();
    const score = scoreOf(damage, metric);
    return {
      tag,
      score,
      metric,
      expected: Number(damage.expected) || 0,
      dps: damage.dps,
      normal: Number(damage.normal) || 0,
      build: cloneBuild(actualBuild),
      signature: buildSignature(actualBuild),
      diffText: await buildDiffText(actualBuild, baseBuild),
    };
  }

  function rememberResult(result, seenResults) {
    if (!result || !Number.isFinite(result.score)) return;
    if (seenResults.has(result.signature)) return;
    seenResults.add(result.signature);
    results.push(result);
    results.sort((a, b) => b.score - a.score);
    const topn = Math.max(1, Math.min(30, num('optimizer-topn', 10)));
    results = results.slice(0, Math.max(topn, 20));
  }

  async function renderResults() {
    const root = $('optimizer-results');
    if (!root) return;
    const topn = Math.max(1, Math.min(30, num('optimizer-topn', 10)));
    const rows = results.slice(0, topn);
    if (!rows.length) {
      root.className = 'damage-empty';
      root.textContent = '条件に合う装備がありません。';
      return;
    }
    root.className = '';
    root.innerHTML =
      '<table class="optimizer-result-table"><thead><tr>' +
      '<th>#</th><th>評価値</th><th>秒間ダメージ（DPS）</th><th>期待値</th><th>変更点</th><th>操作</th>' +
      '</tr></thead><tbody>' +
      rows.map((r, i) =>
        `<tr>` +
        `<th>${i + 1}</th>` +
        `<td class="num">${Math.round(r.score).toLocaleString('en-US')}</td>` +
        `<td class="num">${r.dps == null ? '-' : Math.round(r.dps).toLocaleString('en-US')}</td>` +
        `<td class="num">${Math.round(r.expected).toLocaleString('en-US')}</td>` +
        `<td class="diff">${html(r.diffText).replace(/\n/g, '<br>')}</td>` +
        `<td><button type="button" data-opt-preview="${i}">試着</button> ` +
        `<button type="button" data-opt-apply="${i}">適用</button></td>` +
        `</tr>`
      ).join('') +
      '</tbody></table>';
  }

  async function previewResult(index, persist) {
    const r = results[index];
    if (!r) return;
    setAutosaveSuppressed(!persist);
    try {
      applyBuild(r.build);
      await recalcAll();
    } finally {
      setAutosaveSuppressed(false);
    }
    setStatus(persist ? '選んだ装備を適用しました。' : '試着中です。「適用」または「元装備に戻す」を選んでください。');
  }

  async function restoreOriginal() {
    if (!originalSnapshot) {
      setStatus('元に戻せる装備がありません。');
      return;
    }
    restoreSlots(originalSnapshot);
    await recalcAll();
    setStatus('探索前の装備に戻しました。');
  }

  async function runSearch() {
    if (running) return;
    setRunningState(true);
    stopRequested = false;
    results = [];
    originalSnapshot = snapshotSlots();
    const seenBuilds = new Set();
    const seenResults = new Set();
    let evaluated = 0;

    setAutosaveSuppressed(true);
    try {
      DamageCalc.init();
      const selectedSkillValue = $('damage-skill-select')?.value || '';
      await DamageCalc.loadForJob(Number($('ch-job')?.value) || 0);
      if (selectedSkillValue && $('damage-skill-select')) {
        $('damage-skill-select').value = selectedSkillValue;
      }
      await recalcAll();
      const first = DamageCalc.getLastResult();
      if (!first) {
        setStatus('ダメージ計算で対象スキルを選んでください。');
        return;
      }

      const metric = $('optimizer-metric')?.value || 'dps';
      if (first.dps == null && metric === 'dps') {
        setStatus('評価に「期待値 1回」または「通常 1回」を選んでください。');
        return;
      }
      const limit = Math.max(1, Math.min(50, num('optimizer-limit', 8)));
      const passes = Math.max(1, Math.min(5, num('optimizer-passes', 2)));
      const candidates = await collectCandidates(limit);
      const baseBuild = readBuildFromInventory();
      let bestBuild = cloneBuild(baseBuild);
      let bestResult = await evaluateBuild(bestBuild, metric, baseBuild, 'current');
      rememberResult(bestResult, seenResults);
      await renderResults();

      const slotOrder = [...BODY_SLOTS, ...RING_SLOTS];
      for (let pass = 1; pass <= passes; pass++) {
        for (const slot of slotOrder) {
          if (stopRequested) throw new Error('stopped');
          const current = bestBuild[slot] || null;
          const pool = slot.startsWith('ring_') ? candidates.ring : candidates[slot];
          const choices = [current, null, ...(pool || [])].filter((v, i, arr) => arr.indexOf(v) === i);

          for (const inv of choices) {
            if (stopRequested) throw new Error('stopped');
            if (inv && slot !== 'ring_9' && isAreaBossRing(inv.itemId)) continue;
            const build = assignChoice(bestBuild, slot, inv);
            const sig = buildSignature(build);
            if (seenBuilds.has(sig)) continue;
            seenBuilds.add(sig);
            const result = await evaluateBuild(build, metric, baseBuild, `${slot}:${inv?.slotIndex ?? 'none'}`);
            evaluated++;
            rememberResult(result, seenResults);
            if (result && (!bestResult || result.score > bestResult.score)) {
              bestResult = result;
              bestBuild = cloneBuild(result.build);
            }
            if (evaluated % 10 === 0) {
              setStatus(`探索中（${pass}／${passes}周目）　${evaluated}通りを評価しました。`);
              await renderResults();
            }
          }
        }
      }

      await renderResults();
      setStatus(`${evaluated}通りの装備を評価しました。`);
    } catch (err) {
      if (err && err.message === 'stopped') {
        setStatus('探索を停止しました。評価済みの候補を表示します。');
      } else {
        console.warn('[EquipmentOptimizer] failed:', err);
        setStatus('探索できませんでした。装備と対象スキルを確認してください。');
      }
      await renderResults();
    } finally {
      restoreSlots(originalSnapshot);
      setAutosaveSuppressed(false);
      await recalcAll();
      setRunningState(false);
    }
  }

  function stop() {
    stopRequested = true;
    setStatus('現在の評価が終わると停止します。');
  }

  return { runSearch, stop, restoreOriginal, previewResult };
}
