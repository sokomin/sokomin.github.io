'use strict';

// All percentage inputs are integral. Keep six decimal places until comparison.
function survival({low, high, hp, resist, cap, weak, element, magic, reduce}) {
  const absorb = element + magic;
  const factor = Math.max(0, 100 - absorb) * (100 - reduce);
  const before = Math.min(resist, cap);
  const damage = (raw, r) => raw * (100 - r + weak) * factor;
  const maximum = damage(high, before);
  const target = hp * 1000000;
  const atCap = damage(high, cap);
  // Seek the first surviving integer, including negative resistances.
  let left = before, right = cap;
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (damage(high, mid) < target) right = mid;
    else left = mid + 1;
  }
  return {
    before, effective: before - weak, absorb, atCap,
    minimum: damage(low, before), maximum,
    remaining: Math.max(0, target - maximum),
    requiredHP: Math.floor(maximum / 1000000) + 1,
    requiredResist: atCap >= target ? null : left
  };
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('form');
  const fields = [...form.querySelectorAll('input')];
  const byId = id => document.getElementById(id);
  const number = n => n.toLocaleString('ja-JP', {maximumFractionDigits:6});
  const value = n => number(n / 1000000);
  function render() {
    const invalid = fields.find(f => !f.validity.valid);
    const data = Object.fromEntries(fields.map(f => [f.id, f.valueAsNumber]));
    const message = invalid
      ? invalid.parentElement.firstChild.textContent + 'は' + invalid.min + '～' + invalid.max + 'の整数で入力してください。'
      : data.low > data.high ? '素ダメージの最大値を最小値以上にしてください。' : '';
    byId('error').textContent = message;
    byId('results').hidden = !!message;
    if (message) return;
    const r = survival(data);
    const needed = r.requiredResist;
    byId('verdict').textContent = r.remaining ? '最大の一撃に耐えられます' : '最大の一撃でHPが0になります';
    byId('results').classList.toggle('danger', !r.remaining);
    byId('max').textContent = value(r.maximum);
    byId('rest').textContent = value(r.remaining);
    byId('need').textContent = number(r.requiredHP);
    byId('goal').textContent = needed === null ? '上限でも生存不可'
      : needed === r.before ? '追加不要' : needed + '%（あと' + (needed - r.before) + 'ポイント）';
    byId('range').textContent = '被ダメージ ' + value(r.minimum) + ' ～ ' + value(r.maximum)
      + '　上限時の最大 ' + value(r.atCap);
    byId('stats').textContent = '弱化前 ' + r.before + '% → 実効抵抗 ' + r.effective
      + '%　合計吸収 ' + r.absorb + '%' + (r.absorb >= 100 ? '（完全吸収）' : '');
  }
  form.addEventListener('input', render);
  form.querySelector('button').addEventListener('click', () => { form.reset(); render(); });
  window.addEventListener('pageshow', e => { if (e.persisted) render(); });
  form.addEventListener('submit', e => e.preventDefault());
  render();
}
