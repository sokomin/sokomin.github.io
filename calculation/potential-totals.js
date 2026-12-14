'use strict';
const table = document.getElementById('table10');
const jump = document.getElementById('jump');
const scroller = table.parentElement;
const number = new Intl.NumberFormat('ja-JP', {minimumFractionDigits:2, maximumFractionDigits:2});
const totals = [0,0,0];
const rows = [null];
let selected;
for (const [i,levels] of potentialData.levels.entries()) {
  const title = 'No.' + (i+1) + ' ' + potentialData.names[i];
  jump.add(new Option(title, rows.length));
  const group = table.createTBody();
  const heading = document.createElement('th');
  heading.colSpan = 5;
  heading.scope = 'rowgroup';
  heading.textContent = title;
  group.insertRow().append(heading);
  for (const [j,index] of levels.entries()) {
    const [rate,order,chaos] = potentialData.costs[index];
    const stage = rows.length;
    const row = group.insertRow();
    row.dataset.start = jump.options[i].value;
    rows.push(row);
    const link = document.createElement('a');
    link.href = 'potential.html#stage-' + stage;
    link.textContent = stage;
    link.setAttribute('aria-label', title + ' Lv' + (j+1) + '（通算' + stage + '）から強化');
    row.insertCell().append(link);
    row.insertCell().textContent = j+1;
    for (const [k,cost] of [1,order,chaos].entries()) {
      totals[k] += cost * 100 / rate;
      row.insertCell().textContent = number.format(totals[k]);
    }
  }
}

function locate(stage) {
  selected?.classList.remove('selected');
  selected = rows[stage];
  selected?.classList.add('selected');
  jump.value = selected?.dataset.start ?? '1';
  scroller.scrollTop = 0;
  if (selected) {
    const groupTop = selected.parentElement.getBoundingClientRect().top;
    const frame = scroller.getBoundingClientRect();
    const header = table.rows[0].getBoundingClientRect().height;
    scroller.scrollTop = Math.max(groupTop - frame.top - header - 1,
      selected.getBoundingClientRect().bottom - frame.bottom + 2);
  }
}
const match = /^#stage-(\d+)$/.exec(location.hash);
if (match && Number(match[1]) < rows.length) {
  document.getElementById('back').href += match[0];
  window.addEventListener('load', () => locate(Number(match[1])), {once:true});
}
jump.addEventListener('change', () => locate(Number(jump.value)));
