import { makeShare, parseShare, shareLink, openLink, duplicate, limit } from './share.js';
import { downloadJsonFile } from './persistence.js';
import { requestBlobDownload } from './file_download.js';

function node(tag, label = '') {
  const el = document.createElement(tag);
  el.textContent = label;
  return el;
}
function button(label, action) {
  const el = node('button',label);
  el.type = 'button';
  el.onclick = action;
  return el;
}
let active;
export async function showShare(api, input, onClose) {
  active?.close();
  const dialog = active = node('dialog');
  dialog.id = 'share-dialog';
  dialog.setAttribute('aria-labelledby','share-title');
  const toolbar = node('header');
  const title = node('strong',input ? '共有構成 · 読取専用' : '共有内容の確認');
  title.id = 'share-title';
  toolbar.append(title,button('閉じる',()=>dialog.close()));
  const status = node('div','読み込み中…');
  status.setAttribute('role','status');
  dialog.append(toolbar,status);
  dialog.onclose = () => {
    dialog.remove();
    if (active === dialog) { active = null; onClose?.(); }
  };
  document.body.append(dialog);
  dialog.showModal();
  try {
    let data;
    if (typeof input === 'string') data = await openLink(input);
    else if (input) {
      if (input.size > limit) throw Error();
      data = parseShare(new TextDecoder('utf-8',{fatal:true}).decode(await input.arrayBuffer()));
    } else {
      const {session,stats} = await api.current();
      data = makeShare(session,stats);
    }
    const job = api.job(data.job);
    const gender = api.gender(job);
    const slots = new Map(api.slots({gender}));
    const items = await api.items(data.equipment);
    if (!dialog.open) return;
    const report = node('article');
    report.append(node('h2',job + '　Lv.' + data.level + '　' + data.rebirth + '転'));
    const actions = node('footer');
    const link = await shareLink(data,location.href);
    if (!dialog.open) return;
    const hint = link ? '' : 'URLに収まらないため、JSONで共有してください。';
    status.textContent = hint;
    const json = () => requestBlobDownload('character_share.json',
      new Blob([JSON.stringify(data)],{type:'application/json'}));
    const copy = button('URLコピー', async () => {
      try {
        await navigator.clipboard.writeText(link);
        status.textContent = 'URLをコピーしました。';
      } catch {
        const field = node('textarea');
        field.readOnly = true;
        field.value = link;
        field.setAttribute('aria-label','共有URL');
        status.replaceChildren(field);
        field.select();
      }
    });
    copy.disabled = !link;
    actions.append(button('JSON保存',json),copy,button('印刷',()=>{
      const print = report.cloneNode(true);
      print.id = 'share-print';
      print.append(node('style','@page { size:A4; margin:14mm }'));
      if (toggle.checked) print.querySelector('h2').append(node('small','　' + comparison.textContent.trim()));
      document.body.append(print);
      try { window.print(); } finally { print.remove(); }
    }));
    if (input) actions.append(button('複製をJSON保存',()=>{
      downloadJsonFile('character_copy.json',duplicate(data,gender));
    }));
    const comparison = node('label');
    const toggle = node('input');
    toggle.type = 'checkbox';
    const against = input && api.localStats ? api.localStats() : data.base;
    comparison.append(toggle,against === data.base ? ' 基本値との差' : ' 自分の構成との差');
    const grid = node('section');
    const labels = ['力','敏捷','健康','知識','知恵','カリスマ','運','最大HP','最大CP','攻撃力','防御力'];
    function values() {
      grid.replaceChildren(...data.stats.map((v,i)=>{
        const row = node('div',labels[i] + '　' + v);
        if (toggle.checked && typeof against[i] === 'number') {
          const diff = v - against[i];
          row.append(node('small',' (' + (diff > 0 ? '+' : '') + Number(diff.toFixed(2)) + ')'));
        }
        return row;
      }));
    }
    toggle.onchange = values;
    values();
    report.append(grid,node('h3','装備'));
    if (!items.length) report.append(node('p','装備なし'));
    items.forEach((name,i)=>{
      const entry = data.equipment[i];
      const ops = (entry.ops || []).filter(o=>o?.name).map(o=>o.name);
      const row = node('p');
      row.append(node('b',slots.get(entry.equippedSlot)),node('span',[...ops,name].join(' ')));
      report.append(row);
    });
    dialog.append(actions,comparison,report);
    const details = node('details');
    details.style.overflowWrap = 'anywhere';
    details.append(node('summary','基本値・装備補正'));
    details.append(node('div',data.base.map((n,i)=>labels[i] + ' ' + n).join('　')));
    const grace = document.querySelector('#ch-grace option[value="' + data.grace + '"]');
    details.append(node('div','恩寵　' + grace.textContent));
    for (const item of data.equipment) {
      const parts = [];
      for (const op of [...(item.ops || []),...(item.seirenOps || []),...(item.nxUnlockedOps || [])]) {
        if (op) parts.push([op.name || op.seirenName || api.prefix(op) || 'オプション',op.value].join(' '));
      }
      if (item.seirenStage) parts.push('製錬 +' + item.seirenStage);
      if (item.nxActive) parts.push('Nx');
      if (parts.length) details.append(node('div',slots.get(item.equippedSlot) + '　' + parts.join(' / ')));
    }
    dialog.append(details);
  } catch (error) {
    console.warn('[Share]',error);
    status.textContent = '構成を開けません。共有データの形式・版・サイズと装備を確認してください。';
  }
}
