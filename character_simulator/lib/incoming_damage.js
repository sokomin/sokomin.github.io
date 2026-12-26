export const INCOMING_ELEMENTS = ['Fire', 'Water', 'Wind', 'Earth', 'Light', 'Dark'];

const otherAttacks = ['Physical', 'Poison', 'Bleed'];
const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const percent = (value) => Math.max(0, Math.min(100, finite(value)));

export function calculateIncomingMagicDamage(input) {
  const rawMin = finite(input.rawMin, NaN);
  const rawMax = finite(input.rawMax, NaN);
  if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax) || rawMin < 0 || rawMax < rawMin) {
    throw new RangeError('素ダメージは 0 以上で、最大値を最小値以上にしてください。');
  }
  const resist = finite(input.resist) - Math.max(0, finite(input.weaken));
  const absorb = Math.max(0, finite(input.elementAbsorb) + finite(input.magicAbsorb));
  const reduction = percent(input.reduction);
  const miss = absorb >= 100;
  const resistFactor = Math.max(0, 1 - resist / 100);
  const g = input.grace;
  const evade = g?.hit && g.id === 1;
  const one = (raw, high) => {
    if (evade) return { afterResistance: 0, damage: 0, healing: 0, hpLoss: 0 };
    const afterResistance = miss ? raw : raw * resistFactor;
    const recovery = g?.hit && g.id === 2
      ? finite(input.hpMax) * ((high ? 31 : 9) + Math.floor(g.lv / 100)) / 100 : 0;
    const absorbed = afterResistance * absorb / 100;
    const healing = absorbed + recovery;
    const damage = miss ? 0 : afterResistance * (1 - absorb / 100) * (1 - reduction / 100);
    return { afterResistance, damage, healing, hpLoss: damage - healing, ...(recovery ? { absorbed, recovery } : {}) };
  };
  const result = { min: one(rawMin, false), max: one(rawMax, true), resist, absorb, reduction, miss };
  if (!g?.hit) return result;
  if (evade) result.evade = true;
  if (g.id === 0 || g.id === 3) {
    const factor = Math.max(0, 1 - finite(g.resistance) / 100);
    const counter = (hit, offset) => factor * (g.id === 0 ? g.lv + offset : hit.damage * (g.plus ? .5 : .3));
    result.counter = [counter(result.min, 5), counter(result.max, 19)];
  }
  
  if (g.id === 2) {
    result.endpoints = [result.min, result.max, one(rawMin, true), one(rawMax, false)];
  }
  return result;
}

export function incomingDefenseFromStats(stats, wisdomBonus, resistCap) {
  return {
    elements: Object.fromEntries(INCOMING_ELEMENTS.map((element) => [element, {
      resist: Math.min(resistCap, Math.floor(finite(stats['attr' + element + 'Resist']) + wisdomBonus)),
      elementAbsorb: Math.floor(Math.max(0, finite(stats['attr' + element + 'Absorb']) - finite(stats['attr' + element + 'AbsorbShared']))),
    }])),
    physicalAbsorb: finite(stats.physicalAbsorb),
    poisonBleedReduction: finite(stats.poisonBleedReduction),
    magicAbsorb: finite(stats.attrMagicAbsorb),
    reduction: finite(stats.damageReducePercent),
  };
}

const DEFAULT_STATE = Object.freeze({
  auto: true, element: 'Fire', rawMin: 2000, rawMax: 2000, weaken: 0,
  resist: 0, elementAbsorb: 0, magicAbsorb: 0, reduction: 0,
});
const NUMERIC_FIELDS = ['rawMin', 'rawMax', 'weaken', 'resist', 'elementAbsorb', 'magicAbsorb', 'reduction'];
const DEFENSE_FIELDS = ['resist', 'elementAbsorb', 'magicAbsorb', 'reduction'];

export function createIncomingDamageCalculator({ document, onChange, firstAid, showTarget }) {
  const node = (key) => document.getElementById('incoming-' + key);
  let defense = null, grace;
  let initialized = false;

  function getState() {
    return {
      auto: node('auto').checked,
      element: node('element').value,
      ...Object.fromEntries(NUMERIC_FIELDS.map((key) => [key, (key === 'rawMin' || key === 'rawMax') && node(key).value === ''
        ? '' : finite(node(key).value, DEFAULT_STATE[key])])),
      ...(firstAid ? { firstAid: firstAid.getState() } : {}),
    };
  }

  function syncInputs() {
    const auto = node('auto').checked;
    const kind = node('element').value;
    const elemental = !otherAttacks.includes(kind);
    const dot = kind === 'Poison' || kind === 'Bleed';
    const unused = elemental ? [] : ['weaken', 'resist', 'magicAbsorb', ...(dot ? ['elementAbsorb'] : [])];
    for (const key of ['weaken', 'resist', 'magicAbsorb', 'elementAbsorb']) {
      const row = node(key).closest?.('tr');
      if (row) row.hidden = unused.includes(key);
    }
    if (auto && defense && kind) {
      const values = elemental
        ? { ...defense.elements[kind], magicAbsorb: defense.magicAbsorb, reduction: defense.reduction }
        : { resist: 0, magicAbsorb: 0, elementAbsorb: dot ? 0 : defense.physicalAbsorb,
            reduction: percent(defense.reduction + (dot ? defense.poisonBleedReduction : 0)) };
      for (const key of DEFENSE_FIELDS) node(key).value = String(values[key]);
    }
    for (const key of DEFENSE_FIELDS) {
      node(key).readOnly = auto;
      node(key).classList.toggle('is-auto', auto);
    }
    return unused;
  }

  function render() {
    const unused = syncInputs();
    const input = getState();
    for (const key of unused) input[key] = 0;
    
    const invalid = NUMERIC_FIELDS.some((key) => !unused.includes(key) && (node(key).value.trim() === '' || !Number.isFinite(Number(node(key).value))));
    const error = !input.element ? '攻撃属性を選択し、素ダメージを入力してください。' : invalid ? '計算条件に数値を入力してください。'
      : input.rawMin < 0 || input.rawMax < input.rawMin ? '素ダメージは 0 以上で、最大値を最小値以上にしてください。'
      : input.weaken < 0 || input.elementAbsorb < 0 || input.magicAbsorb < 0 || input.reduction < 0 || input.reduction > 100
        ? '弱化・吸収は 0 以上、被ダメージ減少は 0〜100% にしてください。' : '';
    node('error').textContent = error;
    const format = (value) => value.toLocaleString('ja-JP', { maximumFractionDigits: 2 });
    if (error) {
      firstAid?.setDamage(null);
      for (const key of ['damage', 'healing', 'hpLoss', 'basis']) node(key).textContent = '—';
      return;
    }
    const result = calculateIncomingMagicDamage({ ...input, grace, hpMax: grace?.hpMax });
    firstAid?.setDamage(result);
    const range = (key) => {
      const rolls = (result.endpoints ?? [result.min, result.max]).map(hit => hit[key]);
      const values = [Math.min(...rolls), Math.max(...rolls)];
      return values[0] === values[1] ? format(values[0]) : format(values[0]) + ' 〜 ' + format(values[1]);
    };
    node('damage').textContent = result.evade ? '0（無効）' : result.miss ? '0（MISS!!）' : range('damage');
    if (result.counter) {
      const [lo, hi] = result.counter;
      node('damage').textContent += (grace.id === 0 ? ' ／ 火反撃 ' : ' ／ 大地反射 ')
        + format(lo) + (lo === hi ? '' : ' 〜 ' + format(hi)) + '（敵抵抗 ' + (grace.resistance ?? 0) + '%）';
    }
    node('healing').textContent = result.min.recovery
      ? range('absorbed') + ' ／ 風の回復 ' + range('recovery') : range('healing');
    node('hpLoss').textContent = range('hpLoss');
    node('basis').textContent = range('afterResistance');
  }

  function setState(raw) {
    const state = raw && typeof raw === 'object' ? raw : {};
    node('auto').checked = typeof state.auto === 'boolean' ? state.auto : DEFAULT_STATE.auto;
    showTarget?.('');
    node('element').value = state.element === '' || INCOMING_ELEMENTS.includes(state.element) || otherAttacks.includes(state.element) ? state.element : DEFAULT_STATE.element;
    for (const key of NUMERIC_FIELDS) {
      node(key).value = (key === 'rawMin' || key === 'rawMax') && state[key] === ''
        ? '' : String(finite(state[key] ?? DEFAULT_STATE[key], DEFAULT_STATE[key]));
    }
    firstAid?.setState(state.firstAid);
    render();
  }

  function init() {
    if (initialized) return;
    initialized = true;
    firstAid?.init();
    for (const key of ['auto', 'element', ...NUMERIC_FIELDS]) {
      node(key).addEventListener(key === 'auto' || key === 'element' ? 'change' : 'input', () => {
        render();
        onChange();
      });
    }
    node('reset').addEventListener('click', () => { setState(null); onChange(); });
    render();
  }

  return {
    init, getState, setState, reset: () => setState(null),
    selectTarget(label) {
      
      showTarget?.(label);
      for (const key of ['element', 'rawMin', 'rawMax']) node(key).value = '';
      render();
    },
    syncFromCharacter(stats, wisdomBonus, resistCap) {
      grace = stats.grace;
      defense = incomingDefenseFromStats(stats, wisdomBonus, resistCap);
      render();
    },
  };
}
