const CAP = 50;
const MAX_GOALS = 4;
const ROLES = ['main', 'sub1', 'sub2'];
const PVP_PASSIVES = ['69', '70'];
const CONFIRMED_HR_GENERAL = new Set(['0183', '0187']);

function compareLevels(left, right) {
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
}

export function creatureTrainingVariants(slot, creature, condition, rules) {
  const variants = [slot];
  if (!condition) return variants;
  const types = Object.fromEntries(ROLES.map(role => [role, rules.kind(creature[role]?.id)]));
  if (!ROLES.every(role => creature[role]?.lv > 0 &&
      rules.verifiedBase(creature.rank, role, types[role]) === creature[role].lv)) return variants;

  const confirmedHR = CONFIRMED_HR_GENERAL.has(creature.id);
  const currentRank = rules.effectiveRank(slot, creature);
  const knownLR = creature.rank === 'LR' || confirmedHR || ROLES.slice(1).every(role => types[role] === 'rare');
  const converted = ROLES.slice(1).filter(role => slot.override[role]);
  if ((currentRank === 'LR' && !knownLR) ||
      converted.some(role => rules.kind(slot.override[role]) !== types[role])) return variants;

  const cap = rules.awakenCap(creature);
  const awakening = { ...slot.awaken };
  for (const role of ROLES) {
    const max = role === 'main' ? cap.main :
      creature.rank === 'HR' && types[role] === 'normal' && !confirmedHR ? 4 : cap.sub;
    const additional = role === 'main' ? condition.main : condition.sub;
    awakening[role] = Math.max(awakening[role], Math.min(max, awakening[role] + additional));
  }
  const awakenChanged = ROLES.some(role => awakening[role] !== slot.awaken[role]);
  const ranks = [currentRank, ...rules.rankOptions(creature).filter(rank =>
    rules.ranks.indexOf(rank) > rules.ranks.indexOf(currentRank) &&
    rules.ranks.indexOf(rank) <= rules.ranks.indexOf(condition.rank) &&
    (rank !== 'LR' || knownLR))];

  for (const rank of ranks) {
    const planned = { ...slot, baseRank: rank === creature.rank ? null : rank, awaken: awakening };
    if (!creature.sub3 && !rules.sub3Unlocked(slot, creature) && slot.override.sub3) {
      planned.override = { ...slot.override, sub3: null };
    }
    if (rank !== currentRank || awakenChanged) variants.push(planned);
    if (!condition.convert || (rank !== 'HR' && rank !== 'SR') || converted.length || slot.override.sub3) continue;
    for (const role of ROLES.slice(1)) {
      if (types[role] !== 'rare') continue;
      const other = role === 'sub1' ? 'sub2' : 'sub1';
      for (const id of PVP_PASSIVES) {
        if (id === String(creature[role].id) || id === String(creature[other].id) || rules.kind(id) !== 'rare') continue;
        if (awakening[role] < 1) continue;
        variants.push({ ...planned, override: { ...slot.override, [role]: id } });
      }
    }
  }
  return variants;
}

function pruneEntries(entries, isMain) {
  entries.sort((a, b) => compareLevels(b.score, a.score));
  const retained = [];
  for (const entry of entries) {
    const alternatives = new Set();
    const replaceable = retained.some(other => {
      if (!entry.score.every((value, i) => other.score[i] >= value)) return false;
      if (other.key === entry.key || (isMain && other.allowSame)) return true;
      alternatives.add(other.id);
      return alternatives.size === 4;
    });
    if (!replaceable) retained.push(entry);
  }
  return retained;
}

export function findCreatureTargetBuild(roster, goals, passivesFor, variantsFor = entry => [entry.slot]) {
  const ceilings = goals.map(goal => goal.level ?? CAP);
  const zero = ceilings.map(() => 0);
  const clamp = (value, i) => Math.min(value, ceilings[i]);
  const mainEntries = [];
  const subEntries = [];
  for (const entry of roster) {
    for (const slot of variantsFor(entry)) {
      const contribution = new Map(passivesFor(slot).map(passive => [passive.passiveId, passive.contributions]));
      const sub = goals.map(goal => (contribution.get(goal.id) ?? []).reduce(
        (total, part) => total + (part.role === 'main' ? 0 : part.baseLv + part.awakenLv + part.transcendLv), 0));
      const main = goals.map((goal, i) => sub[i] + (contribution.get(goal.id) ?? []).reduce(
        (total, part) => total + (part.role === 'main' ? part.baseLv + part.awakenLv + part.transcendLv : 0), 0));
      if (main.some(Boolean)) mainEntries.push({ ...entry, slot, levels: main, score: main.map(clamp) });
      if (sub.some(Boolean)) subEntries.push({ ...entry, slot, levels: sub, score: sub.map(clamp) });
    }
  }
  const subs = pruneEntries(subEntries, false);
  const remaining = new Array(subs.length + 1);
  remaining[subs.length] = [zero, zero, zero, zero];
  for (let i = subs.length - 1; i >= 0; i--) {
    const next = remaining[i + 1];
    remaining[i] = [zero, ...[1, 2, 3].map(slots => next[slots].map((value, goal) =>
      Math.max(value, subs[i].score[goal] + next[slots - 1][goal])))];
  }

  let best = { main: null, subs: [], score: zero, size: 0 };
  const chosen = [];
  function search(main, index, score) {
    const size = Number(Boolean(main)) + chosen.length;
    const priority = compareLevels(score, best.score);
    if (priority > 0 || (priority === 0 && size < best.size)) {
      best = { main, subs: chosen.slice(), score, size };
    }
    const free = 3 - chosen.length;
    if (!free || index === subs.length) return;
    const upper = compareLevels(score.map((value, i) => clamp(value + remaining[index][free][i], i)), best.score);
    if (upper < 0 || (upper === 0 && size + 1 >= best.size)) return;
    for (let i = index; i < subs.length; i++) {
      const sub = subs[i];
      if ((main?.key === sub.key && !main.allowSame) || chosen.some(other => other.id === sub.id)) continue;
      const next = score.map((value, j) => clamp(value + sub.score[j], j));
      if (compareLevels(next, score) === 0) continue;
      chosen.push(sub);
      search(main, i + 1, next);
      chosen.pop();
    }
  }
  for (const main of pruneEntries(mainEntries, true)) search(main, 0, main.score);
  search(null, 0, zero);

  const team = [best.main, ...best.subs];
  while (team.length < 4) team.push(null);
  return {
    team,
    goals: goals.map((goal, i) => {
      const total = team.reduce((sum, member) => sum + (member?.levels[i] ?? 0), 0);
      const applied = Math.min(total, CAP);
      return { ...goal, total, applied, missing: goal.level === null ? null : Math.max(0, goal.level - applied) };
    }),
  };
}

export function mountCreatureTargets(panel, db, simulator) {
  const find = id => panel.querySelector('#creature-goal-' + id);
  const form = find('form');
  const targets = find('rows');
  const scoped = find('owned');
  const trained = find('trained');
  const training = find('training');
  const status = find('status');
  const current = find('current');
  const pinned = find('pinned');
  const add = find('add');
  const rows = [];
  const options = Object.entries(db.passives).filter(([, passive]) => passive.name);
  let signature = null;

  function button(text, action) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = text;
    control.addEventListener('click', action);
    return control;
  }

  function label(text, control) {
    const wrapper = document.createElement('label');
    wrapper.append(text, control);
    return wrapper;
  }

  function clearResult() {
    current.replaceChildren();
    current.hidden = true;
    signature = null;
    status.textContent = '';
  }

  function refreshOrder() {
    rows.forEach(({ wrapper, passiveLabel, up, down, remove }, i) => {
      passiveLabel.firstChild.nodeValue = '優先 ' + (i + 1);
      up.setAttribute('aria-label', '目標' + (i + 1) + 'を上へ');
      down.setAttribute('aria-label', '目標' + (i + 1) + 'を下へ');
      remove.setAttribute('aria-label', '目標' + (i + 1) + 'を削除');
      up.disabled = i === 0;
      down.disabled = i === rows.length - 1;
      remove.disabled = rows.length === 1;
      targets.append(wrapper);
    });
    add.disabled = rows.length >= MAX_GOALS;
  }

  function addRow() {
    const wrapper = document.createElement('div');
    wrapper.className = 'creature-goal-row';
    const passive = document.createElement('select');
    passive.required = true;
    passive.append(new Option('効果を選択', ''), ...options.map(([id, item]) => new Option(item.name, id)));
    const level = document.createElement('input');
    Object.assign(level, { type: 'number', min: 1, max: CAP });
    const passiveLabel = label('優先', passive);
    const up = button('上へ', () => move(-1));
    const down = button('下へ', () => move(1));
    const remove = button('削除', () => {
      const i = rows.indexOf(row);
      rows.splice(i, 1);
      wrapper.remove();
      clearResult();
      refreshOrder();
      rows[Math.min(i, rows.length - 1)].passive.focus();
    });
    const row = { wrapper, passiveLabel, passive, level, up, down, remove };
    wrapper.append(passiveLabel, label('目標SLv（空欄で最大）', level), up, down, remove);
    rows.push(row);
    clearResult();
    refreshOrder();
    return passive;

    function move(displacement) {
      const from = rows.indexOf(row);
      rows.splice(from + displacement, 0, ...rows.splice(from, 1));
      clearResult();
      refreshOrder();
      passive.focus();
    }
  }

  function rosterSignature() {
    return JSON.stringify(simulator.inventory().map(slot => slot?.id
      ? [slot.id, slot.baseRank, slot.transcend, slot.awaken, slot.override] : null));
  }

  function getRoster(owned) {
    if (owned) return simulator.inventory().flatMap((slot, key) => slot?.id
      ? [{ slot, key, id: slot.id, allowSame: false, creature: db.creatures[slot.id] }] : []);
    return Object.values(db.creatures).filter(creature => creature.name).map(creature =>
      ({ slot: simulator.blankSlot(creature.id), id: creature.id, key: creature.id, allowSame: true, creature }));
  }

  function describeSlot(member) {
    const { slot, original, creature, key, allowSame } = member;
    const rank = simulator.rules.effectiveRank(slot, creature);
    const grade = rank === creature.rank ? rank : creature.rank + ' → ' + rank;
    const result = [creature.name + '（' + (allowSame ? 'ID ' + key : '保管 ' + (key + 1)) + '）', grade];
    if (rank !== simulator.rules.effectiveRank(original, creature)) result.push('昇格');
    if (slot.transcend) result.push('超越Lv' + slot.transcend);
    for (const [role, name] of [['main', 'メイン'], ['sub1', 'サブ1'], ['sub2', 'サブ2'], ['sub3', 'サブ3']]) {
      const delta = slot.awaken[role] - original.awaken[role];
      if (slot.override[role]) result.push(name + (slot.override[role] !== original.override[role] ? '変換 ' : ' ') +
        db.passives[slot.override[role]].name);
      if (slot.awaken[role]) result.push(name + '覚醒+' + slot.awaken[role] + (delta ? '（追加+' + delta + '）' : ''));
    }
    return result.join(' ／ ');
  }

  function render(result, condition) {
    const body = document.createElement('div');
    const make = (tag, text) => {
      const node = document.createElement(tag);
      node.textContent = text;
      return node;
    };
    const category = condition ? '育成・変換後' : '実在個体';
    body.append(make('div', category + ' ／ ' + (scoped.checked ? 'インベントリ' : '全個体') + (condition
      ? ' ／ 昇格 ' + (condition.rank || 'なし') + ' ／ 追加覚醒 ' + condition.main + '・' +
        condition.sub + (condition.convert ? ' ／ 対人変換あり' : '') :
      scoped.checked ? ' ／ 現在のパッシブ' : ' ／ 基礎パッシブ')));
    const levels = document.createElement('ol');
    for (const goal of result.goals) {
      const target = goal.level === null ? '最大' : '目標SLv ' + goal.level;
      const progress = goal.missing === null ? '' : goal.missing ? ' ／ あと ' + goal.missing : ' ／ 達成';
      const item = make('li', db.passives[goal.id].name + ' ／ ' + target +
        ' ／ 適用SLv ' + goal.applied + (goal.total > CAP ? '（合計 ' + goal.total + '）' : '') + progress);
      if (goal.applied > 0) {
        for (const html of simulator.effectLines(db.passives[goal.id], goal.applied)) {
          const line = document.createElement('div');
          line.className = 'passive-op-line';
          line.innerHTML = html;
          item.append(line);
        }
      }
      levels.append(item);
    }
    const team = document.createElement('ul');
    result.team.forEach((member, i) => team.append(
      make('li', simulator.slotLabels[i] + '　' + (member ? describeSlot(member) : '空欄'))));
    body.append(levels, team);
    current.replaceChildren(make('strong', '今回の結果'), body, button('比較に残す', () => {
      const remove = button('比較から外す', () => {
        pinned.replaceChildren();
        pinned.hidden = true;
        panel.querySelector('summary').focus();
      });
      pinned.replaceChildren(make('strong', '比較に残した結果'), body.cloneNode(true), remove);
      pinned.hidden = false;
      remove.focus();
    }));
    current.hidden = false;
    current.focus();
  }

  scoped.checked = true;
  trained.checked = false;
  const updateTraining = () => {
    training.hidden = !trained.checked;
    training.disabled = !trained.checked;
  };
  trained.addEventListener('change', updateTraining);
  updateTraining();
  add.addEventListener('click', () => addRow().focus());
  form.addEventListener('input', clearResult);
  form.addEventListener('submit', event => {
    event.preventDefault();
    clearResult();
    const goals = rows.map(row => ({ id: row.passive.value, level: row.level.value === '' ? null : row.level.valueAsNumber }));
    if (new Set(goals.map(goal => goal.id)).size !== goals.length) {
      status.textContent = '目標ごとに異なる効果を選んでください。';
      return;
    }
    const roster = getRoster(scoped.checked);
    if (!roster.length || roster.some(entry => !entry.creature ||
        ['sub1', 'sub2', 'sub3'].some(role => entry.slot.override[role] && !db.passives[entry.slot.override[role]]))) {
      status.textContent = roster.length ? 'インベントリの個体データを確認してください。' :
        'インベントリに個体を登録してください。';
      return;
    }
    const condition = trained.checked ? {
      rank: find('rank').value, main: find('main').valueAsNumber, sub: find('sub').valueAsNumber,
      convert: find('convert').checked,
    } : null;
    const result = findCreatureTargetBuild(roster.map(entry => ({ ...entry, original: entry.slot })),
      goals, simulator.passivesFor, entry => creatureTrainingVariants(entry.slot, entry.creature, condition, simulator.rules));
    if (scoped.checked) signature = rosterSignature();
    render(result, condition);
  });
  addRow();
  form.hidden = false;
  return {
    invalidate() {
      if (signature !== null && signature !== rosterSignature()) clearResult();
    },
  };
}

export function summarizeCreatureTheory(team) {
  const totals = new Map();
  team.forEach((member, index) => {
    for (const { id, level, role } of member?.passives ?? []) {
      if (level <= 0 || (index !== 0 && role === 'main')) continue;
      totals.set(id, (totals.get(id) ?? 0) + level);
    }
  });
  return Array.from(totals, ([id, total]) => ({ id, total, applied: Math.min(total, CAP) }));
}

export function mountCreatureTheory(panel, db, simulator) {
  const find = name => panel.querySelector('#creature-theory-' + name);
  const form = find('form');
  const selector = find('slot');
  const status = find('status');
  const result = find('result');
  const team = simulator.slotLabels.map(() => null);
  const choices = Object.entries(db.passives).filter(([, passive]) => passive.name);
  const index = () => selector.selectedIndex;

  function make(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  selector.append(...simulator.slotLabels.map((label, i) => new Option(label, i)));
  const rows = ROLES.map((role, i) => {
    const label = simulator.slotLabels[i];
    const row = make('div');
    row.className = 'creature-goal-row';
    const effect = make('select');
    effect.append(new Option('なし', ''), ...choices.map(([id, passive]) => new Option(passive.name, id)));
    const level = make('input');
    Object.assign(level, { type: 'number', min: 0, max: CAP, step: 1 });
    const effectLabel = make('label', label + 'パッシブ');
    const levelLabel = make('label', label + ' SLv');
    effectLabel.append(effect);
    levelLabel.append(level);
    row.append(effectLabel, levelLabel);
    find('rows').append(row);
    return { role, row, effect, level };
  });

  function syncEditor() {
    const member = team[index()];
    for (const { role, row, effect, level } of rows) {
      const value = member?.name ? null : member?.passives.find(passive => passive.role === role);
      row.hidden = effect.disabled = level.disabled = index() !== 0 && role === 'main';
      effect.value = value?.id ?? '';
      level.value = value?.level ?? '';
    }
    status.textContent = '';
  }

  function setMember(member) {
    team[index()] = member;
    syncEditor();
    const totals = summarizeCreatureTheory(team);
    result.hidden = !team.some(Boolean);
    if (result.hidden) {
      result.replaceChildren();
      return;
    }
    const members = make('ul');
    team.forEach((entry, i) => {
      if (entry) members.append(make('li', simulator.slotLabels[i] + '　' + (entry.name || '任意')));
    });
    const levels = make('ul');
    for (const { id, total, applied } of totals) {
      const info = db.passives[id];
      const item = make('li', info.name + ' ／ 適用SLv ' + applied + (total > applied ? '（合計 ' + total + '）' : ''));
      for (const html of simulator.effectLines(info, applied)) {
        const line = make('div');
        line.className = 'passive-op-line';
        line.innerHTML = html;
        item.append(line);
      }
      levels.append(item);
    }
    result.replaceChildren(make('strong', '理論編成の結果'), members, levels);
  }

  selector.addEventListener('change', syncEditor);
  form.addEventListener('input', () => { status.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const passives = [];
    for (const { role, effect, level } of rows) {
      if (effect.disabled) continue;
      const amount = level.value === '' ? 0 : level.valueAsNumber;
      if (!level.validity.valid || (amount > 0 && !Object.hasOwn(db.passives, effect.value))) {
        status.textContent = 'パッシブとSLvを確認してください。';
        return;
      }
      if (effect.value) passives.push({ role, id: effect.value, level: amount });
    }
    setMember(passives.length ? { name: '', passives } : null);
  });
  form.querySelector('[data-theory-action="equipped"]').addEventListener('click', () => {
    const member = simulator.equipped(index());
    if (member) setMember(member);
    else status.textContent = 'この枠に個体が装着されていません。';
  });
  form.querySelector('[data-theory-action="clear"]').addEventListener('click', () => setMember(null));
  syncEditor();
  form.hidden = false;
}
