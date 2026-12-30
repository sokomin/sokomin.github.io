'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const area = byId('area'), query = byId('query'), summary = byId('summary');
  const fields = ['dfi','dwa','dwi','dea','dli','dda'];
  const rows = Array.from('火水風土光闇', (name, index) => {
    const row = document.querySelector('tbody').insertRow();
    const header = document.createElement('th');
    header.scope = 'row';
    header.textContent = name;
    row.append(header);
    const input = document.createElement('input');
    input.type = 'number';
    input.required = true;
    input.value = [120,130,100,115,125,95][index];
    input.setAttribute('aria-label', name + 'の装備等の抵抗（%）');
    row.insertCell().append(input);
    const cells = Array.from({length:4}, () => row.insertCell());
    return {input, cells, key:fields[index]};
  });
  let maps = [], stats;
  function number(input) {
    return input.validity.valid && Math.abs(input.valueAsNumber) <= 99999 ? input.valueAsNumber : null;
  }
  function update() {
    const [goal, weak, bonus] = ['goal','weak','bonus'].map(id => number(byId(id)));
    const data = stats?.[area.value];
    const valid = Number.isSafeInteger(data?.lbd) && data.lbd >= 0;
    const cap = valid && bonus !== null ? Math.min(90, (data.lbd || 90) + bonus) : null;
    let missing = !valid, invalid = [goal,weak,bonus].includes(null);
    for (const {input, cells, key} of rows) {
      const raw = number(input), down = data?.[key];
      const known = Number.isSafeInteger(down);
      missing ||= !known;
      invalid ||= raw === null;
      const before = known && raw !== null && cap !== null ? Math.min(cap, raw - down) : null;
      const effective = before !== null && weak !== null ? before - weak : null;
      const need = effective === null || goal === null ? null :
        goal > cap - weak ? '到達不可' : Math.max(0, goal - effective);
      [known ? down : null, before, effective, need].forEach((value,i) => {
        const text = String(value ?? '—');
        if (cells[i].textContent !== text) cells[i].textContent = text;
      });
    }
    if (!stats) return;
    summary.textContent = !area.value ? '狩場が見つかりません。名前の一部で検索してください。' :
      invalid ? '整数で入力してください（絶対値99,999まで、敵弱化と加算は0以上）。' :
      missing ? '補正値のない項目は算出不可です。' :
      '抵抗上限 ' + cap + '%　弱化後の上限 ' + (cap - weak) + '%' +
      (goal > cap - weak ? '　目標に到達できません。' : '');
  }
  const normalize = text => text.normalize('NFKC').replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/\s/g,'').toLowerCase();
  function filter() {
    const term = normalize(query.value);
    const matches = maps.filter(m => m.search.includes(term));
    if (term) matches.sort((a,b) => Number(b.search.endsWith(term)) - Number(a.search.endsWith(term)));
    const id = term ? matches[0]?.id : area.value;
    area.replaceChildren(...matches.map(m => new Option(m.label, m.id, false, m.id === id)));
    area.disabled = !matches.length;
    update();
  }
  async function load() {
    byId('retry').hidden = true;
    summary.textContent = 'マップを読み込んでいます…';
    try {
      const [names, values] = await Promise.all(['name_list','sub_info'].map(async key => {
        const response = await fetch('../character_simulator/lib/data/map_' + key + '.json');
        if (!response.ok) throw Error();
        return response.json();
      }));
      const counts = new Map();
      const seen = new Map();
      for (const {name} of Object.values(names)) counts.set(name, (counts.get(name) || 0) + 1);
      maps = Object.entries(names).map(([id,m]) => {
        let label = m.name;
        if (counts.get(m.name) > 1) {
          const number = (seen.get(m.name) || 0) + 1;
          seen.set(m.name, number);
          const level = m.lvmin > 0 && m.lvmax >= m.lvmin ? '、Lv' + m.lvmin + '〜' + m.lvmax : '';
          label += '（同名の狩場 ' + number + '/' + counts.get(m.name) + level + '）';
        }
        return {id, label, search:normalize(m.name)};
      });
      if (!maps.length || !values) throw Error();
      stats = values;
      query.disabled = false;
      filter();
      if (names['741']) area.value = '741';
      update();
    } catch {
      summary.textContent = 'マップを取得できません。通信環境を確認してください。';
      byId('retry').hidden = false;
    }
  }
  byId('retry').onclick = load;
  query.oninput = filter;
  area.onchange = update;
  document.querySelectorAll('input[type=number]').forEach(input => input.oninput = update);
  update();
  load();
})();
