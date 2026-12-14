'use strict';
const element = id => document.getElementById(id);
const form = document.querySelector('#potential-app form');
const enhance = form.querySelector('button');
const readyText = enhance.textContent;
const results = element('actual').closest('section');
const fields = ['stage','order','chaos'].map(element);
const key = 'sokomin.potential.v1';
const values = () => fields.map(field => field.valueAsNumber);
const valid = data => Array.isArray(data) && data.length === fields.length &&
  fields.every((field,i) => Number.isInteger(data[i]) && data[i]>=0 && data[i]<=Number(field.max));
const label = s => s ? 'No.' + s.no + ' ' + s.name + ' Lv' + s.lv : '未取得';
let revision = 0, cached;
const ability = element('currentAbility'), level = element('level');
const starts = [0];
for (const [i,s] of stages.entries()) {
  if (s.lv !== 1) continue;
  starts.push(i+1);
  ability.add(new Option('No.' + s.no + ' ' + s.name, s.no));
}
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (valid(saved)) fields.forEach((field,i) => field.value = saved[i]);
} catch {
  element('warning').textContent = '保存した入力を読み込めません。';
}

function syncSelection(stage) {
  const current = stages[stage-1];
  const no = current?.no ?? 0;
  ability.value = no;
  if (level.dataset.no !== String(no)) {
    level.dataset.no = no;
    level.replaceChildren();
    level.disabled = !no;
    if (!no) level.add(new Option('—', 0));
    else for (let lv=1; lv<=potentialData.levels[no-1].length; lv++) {
      level.add(new Option('Lv' + lv, lv));
    }
  }
  level.value = current?.lv ?? 0;
  element('totals').href = 'potential-totals.html#stage-' + stage;
}

function refresh() {
  revision++;
  const [stage] = values();
  const finished = stage === stages.length;
  enhance.disabled = finished;
  enhance.textContent = finished ? '最終段階に到達済み（No.' + stages[stage-1].no + ' Lv' + stages[stage-1].lv + '）' : readyText;
  results.hidden = finished;
  element('actual').textContent = element('mean').textContent = '—';
  for (const id of ['detail','ability','method','next']) element(id).textContent = '';
  if (!fields[0].validity.valid) {
    ability.selectedIndex = -1;
    level.disabled = true;
    level.selectedIndex = -1;
    delete level.dataset.no;
    element('totals').href = 'potential-totals.html';
    return;
  }
  syncSelection(stage);
  const target = stages[stage];
  element('next').textContent = target ?
    '次は ' + label(target) + '（' + target.rate + '%）　秩序 ' + target.order + '個・混沌 ' + target.chaos + '個' : '';
}
function save() {
  if (!valid(values())) return;
  try {
    localStorage.setItem(key, JSON.stringify(values()));
    element('warning').textContent = '';
  } catch {
    element('warning').textContent = 'このブラウザでは入力を保存できません。';
  }
}
const linked = /^#stage-(\d+)$/.exec(location.hash);
if (linked && Number(linked[1]) <= stages.length) {
  fields[0].value = Number(linked[1]);
  save();
  history.replaceState(null, '', location.href.split('#')[0]);
}
refresh();
form.addEventListener('input', event => {
  if (event.target === ability) fields[0].value = starts[ability.value];
  if (event.target === level) fields[0].value = starts[ability.value] + Number(level.value) - 1;
  refresh();
  save();
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (enhance.disabled) return;
  save();
  const input = values(), id = input.join(',');
  const result = trial(input);
  element('actual').textContent = result.stage;
  element('ability').textContent = label(stages[result.stage-1]);
  const target = stages[result.stage];
  const missing = target && [result.order < target.order && '秩序', result.chaos < target.chaos && '混沌'].filter(Boolean);
  const summary = result.attempts
    ? result.attempts + '回中 ' + (result.stage-input[0]) + '回成功'
    : '試行なし';
  const reason = target
    ? (result.attempts ? '次回分が不足' : '1回分が不足') + '（' + missing.join('・') + '）'
    : '最終段階に到達';
  element('detail').textContent = summary + '　' + reason +
    '\n残り 秩序 ' + result.order + '個・混沌 ' + result.chaos + '個';
  if (cached?.id !== id) {
    if (element('mean').textContent === '計算中') return;
    const token = revision;
    element('mean').textContent = '計算中';
    const estimate = await expectation(input, () => revision !== token);
    if (revision !== token) return;
    cached = {id, ...estimate};
  }
  element('mean').textContent = cached.mean.toFixed(2);
  element('method').textContent = cached.count ?
    '5万回の推定値（標準誤差 ' + cached.error.toFixed(3) + '）' : '確率分布から算出';
});
