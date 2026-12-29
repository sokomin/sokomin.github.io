import { makeShare, parseShare, shareLinkInfo, openLink, duplicate, limit } from './share.js';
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
function shortOptions(entry,api) {
  const groups = [];
  for (const op of entry.ops || []) {
    if (!op) continue;
    const name = (op.name || api.prefix(op) || '').replace(/^[［\[]|[］\]]$/g,'');
    if (!name) continue;
    const short = name.replace(/^(力|敏捷|健康|知識|知恵|カリスマ|運)比率(?:上昇|増加)?(?:Lv\.?\s*\d+)?$/i,'$1');
    const same = groups.find(g=>op.familyId != null && g.family===op.familyId && g.short===short);
    if (same) same.count++;
    else groups.push({family:op.familyId,short,count:1});
  }
  return groups.map(g=>['','','W','T'][g.count]+g.short).join('・');
}

function equipmentSummary(entry,name,api) {
  const ops = shortOptions(entry,api);
  const parts = [/^[TW](力|敏捷|健康|知識|知恵|カリスマ|運)$/.test(ops) ? ops+name : [ops,name].filter(Boolean).join('　')];
  if (entry.nxActive) {
    if (!/[\[［]Nx[\]］]/i.test(name)) parts.push('[Nx]');
    parts.push((entry.nxUnlockedCount ?? 4)+'解放');
  }
  if (entry.seirenStage) parts.push('製錬+'+entry.seirenStage);
  if (entry.scroll?.id) parts.push((api.scrollName?.(entry.scroll.id) || '図案書')+entry.scroll.stage+'段');
  return parts.join('　');
}

function reportDetails(data) {
  const body = node('div');
  body.className = 'build-details';
  function heading(text) {
    const h = node('h3',text);
    h.className = 'build-chapter';
    body.append(h);
  }
  function card(title,rows,equipment=false) {
    const block = node('div');
    block.className = equipment ? 'build-card build-item' : 'build-card';
    block.append(node('h4',title));
    for (const [label,value] of rows) {
      if (value == null || value === '') continue;
      const row = node('div');
      row.append(node('b',label),node('span',value));
      block.append(row);
    }
    body.append(block);
  }
  if (data.equipment.length) heading('装備詳細');
  const individual = line=>!data.sets.some(set=>line.startsWith(set.name+' — '));
  for (const item of data.equipment) {
    const basic = item.baseInfo.split('＜説明＞')[0].split('\n').filter(individual).join('\n').trim();
    const rows = [['基本補正',data.rolls.get(item.slot)],['基本性能',basic]];
    for (const part of item.options.split(/(?=^＜[^＞]+＞\n)/m)) {
      if (!part) continue;
      const [label,...lines] = part.split('\n');
      const effects = lines.filter(individual);
      rows.push([label.replace(/[＜＞]/g,'').replace('魔力注入情報','図案書'),effects.join('\n')]);
    }
    rows.push(['装備条件',item.requirements.split('\n').filter(line=>!line.startsWith('装備中（')).join(' / ')]);
    card(item.slot+'　'+item.displayName,rows,true);
  }
  heading('装備外の構成・セット効果');
  card(data.character.job+'　Lv.'+data.character.level,[['恩寵',data.character.grace],['称号',data.achievements]]);
  for (const {def,count,minStage} of data.scrolls) {
    const stage = def.stages.find(s=>s.stage===minStage);
    const rows = [[2,stage?.pc2],[4,stage?.pc4],[5,stage?.pc5],[5,def.pc5Fixed,'固定']]
      .filter(([n,effects])=>count>=n && effects?.length)
      .map(([n,effects,fixed])=>[n+'セット'+(fixed || ''),effects.join(' / ')]);
    card('図案書　'+def.name+'　'+minStage+'段 × '+count,rows.length ? rows : [['セット効果','未発動']]);
  }
  for (const set of data.sets) {
    card('セットOP　'+set.name+' × '+set.count,[[set.active ? set.active+'セット発動' : '未発動',set.summary]]);
  }
  const groups = new Map();
  for (const row of data.bonuses) {
    if (['称号','ミッションブック','ギルドスキル'].includes(row.category)) continue;
    if (!groups.has(row.category)) groups.set(row.category,[]);
    const title = [...new Set([row.slot,row.name].filter(Boolean))].join(' / ');
    const text = [row.setting,row.detail,row.memo].filter(Boolean).join('\n').replaceAll('(sim 反映なし)','（計算対象外）');
    groups.get(row.category).push([title,text]);
  }
  for (const [category,rows] of groups) card(category,rows);
  heading('ステータス詳細');
  const table = node('table');
  const head = table.createTHead().insertRow();
  for (const label of ['分類','項目','基本値','最終値','単位']) head.append(node('th',label));
  const stats = table.createTBody();
  for (const s of data.stats) {
    const row = stats.insertRow();
    const final = s.unit==='%' ? String(s.final).replace(/[%％]$/,'') : s.final;
    for (const value of [s.category,s.name,s.base,final,s.unit]) row.insertCell().textContent = value;
  }
  body.append(table);
  return body;
}

const reportStyle = `
  @page { size:A4; margin:14mm; @bottom-center { content:counter(page) " / " counter(pages); font:9pt sans-serif } }
  #share-print .build-chapter { break-before:page; border-bottom:2px solid #75471c; padding-bottom:6px }
  #share-print .build-card { margin:10px 0; overflow-wrap:anywhere }
  #share-print .build-item { break-inside:avoid; font:9.5pt/1.3 sans-serif }
  #share-print .build-card:not(.build-item):has(> div:nth-child(-n+8):last-child) { break-inside:avoid }
  #share-print .build-card h4 { margin:0; padding:5px 0; color:#61360e; font:bold 11pt/1.4 sans-serif; border-bottom:1px solid #956f47; break-after:avoid }
  #share-print .build-card > div { display:grid; grid-template-columns:26% 1fr; gap:8px; padding:4px 0; border-bottom:1px solid #ddd; break-inside:avoid }
  #share-print .build-item > div { grid-template-columns:17% 1fr }
  #share-print .build-card span { white-space:pre-line }
  #share-print table { width:100%; border-collapse:collapse; font:inherit; color:inherit }
  #share-print th,#share-print td { padding:4px 6px; border-bottom:1px solid #ccc; text-align:left; white-space:normal }
  #share-print tr { break-inside:avoid }
  #share-print td:nth-child(3),#share-print td:nth-child(4) { text-align:right }
`;

function summaryPng(report) {
  const canvas = node('canvas');
  const ctx = canvas.getContext('2d');
  const width = 1500;
  const lines = [];
  const bands = [];
  function wrap(text,x,y,space,font='32px sans-serif',color='#302216') {
    ctx.font = font;
    let line = '';
    for (const ch of text) {
      if (line && ctx.measureText(line + ch).width > space) {
        const split = line.lastIndexOf('　')+1;
        const tail = split && ctx.measureText(line.slice(split)+ch).width<=space ? line.slice(split) : '';
        lines.push({line:line.slice(0,line.length-tail.length),x,y,font,color});
        y += 48;
        line = tail;
      }
      line += ch;
    }
    lines.push({line,x,y,font,color});
    return y + 48;
  }
  let y = wrap(report.querySelector('h2').textContent,56,50,1388,'bold 42px sans-serif') + 36;
  const stats = [...report.querySelectorAll('section div')];
  for (let i=0;i<stats.length;i+=3) {
    const end = Math.max(...stats.slice(i,i+3).map((cell,j)=>
      wrap(cell.textContent,56+j*470,y,450)));
    bands.push([y-12,end-y+16,'#f7eedb']);
    y = end + 16;
  }
  y = wrap(report.querySelector('h3').textContent,56,y+24,1388,'bold 36px sans-serif','#75471c') + 12;
  report.querySelectorAll('p').forEach((row,i)=>{
    const slot = row.querySelector('b');
    const end = slot ? Math.max(
      wrap(slot.textContent,56,y,210,'bold 32px sans-serif','#75471c'),
      wrap(row.querySelector('span').textContent,284,y,1160)
    ) : wrap(row.textContent,56,y,1388);
    if (i%2===0) bands.push([y-12,end-y+16,'#faf6ed']);
    y = end + 16;
  });
  if (y+32 > 16384) throw Error();
  canvas.width = width;
  canvas.height = y+32;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,width,canvas.height);
  for (const [top,height,color] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(32,top,width-64,height);
  }
  ctx.textBaseline = 'top';
  for (const {line,x,y,font,color} of lines) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(line,x,y);
  }
  return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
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
  let invalidLink = false;
  dialog.onclose = () => {
    dialog.remove();
    if (active === dialog) { active = null; onClose?.(invalidLink); }
  };
  document.body.append(dialog);
  dialog.showModal();
  try {
    let data,detail;
    if (typeof input === 'string') data = await openLink(input);
    else if (input) {
      if (input.size > limit) throw Error();
      data = parseShare(new TextDecoder('utf-8',{fatal:true}).decode(await input.arrayBuffer()));
    } else {
      const current = await api.current();
      for (const item of current.session.inventory) {
        for (const op of item.nxUnlockedOps || []) {
          if (typeof op?.value === 'string' && /^-?\d+(?:\.\d+)?$/.test(op.value)) op.value = Number(op.value);
        }
      }
      data = makeShare(current.session,current.stats);
      detail = current.detail;
    }
    const job = api.job(data.job);
    const gender = api.gender(job);
    const slots = new Map(api.slots({gender}));
    const items = await api.items(data.equipment);
    if (!dialog.open) return;
    const report = node('article');
    report.append(node('h2',job + '　Lv.' + data.level + '　' + data.rebirth + '転'));
    const actions = node('footer');
    let link;
    status.textContent = '';
    const json = () => requestBlobDownload('character_share.json',
      new Blob([JSON.stringify(data)],{type:'application/json'}));
    const copy = button('URLコピー', async () => {
      try {
        await navigator.clipboard.writeText(link);
        if (!dialog.open) return;
        status.replaceChildren();
        api.notify('URLをコピーしました（' + link.length.toLocaleString('ja-JP') + '文字）','success',dialog);
      } catch {
        if (!dialog.open) return;
        api.notify('URLをコピーできませんでした。選択したURLをコピーしてください。','error',dialog);
        const field = node('textarea');
        field.readOnly = true;
        field.value = link;
        field.setAttribute('aria-label','共有URL');
        status.replaceChildren(field);
        field.select();
      }
    });
    copy.disabled = true;
    function snapshot() {
      const print = report.cloneNode(true);
      if (toggle.checked) print.querySelector('h2').append(node('small','　' + comparison.textContent.trim()));
      return print;
    }
    const image = button('画像保存',async ()=>{
      image.disabled = true;
      try {
        const blob = await summaryPng(snapshot());
        if (!blob) throw Error();
        requestBlobDownload('character_summary.png',blob);
        status.textContent = 'PNGの保存状況をブラウザで確認してください。';
      } catch {
        status.textContent = '画像を作成できません。印刷またはJSON保存をお試しください。';
      } finally {
        image.disabled = false;
      }
    });
    function printReport(extra) {
      const print = snapshot();
      print.id = 'share-print';
      if (extra) print.append(reportDetails(extra));
      print.append(node('style',reportStyle));
      document.body.append(print);
      try { window.print(); } finally { print.remove(); }
    }
    actions.append(button('JSON保存',json),copy,image,button('印刷',()=>printReport()));
    if (detail) {
      const pdf = button('詳細PDF・印刷',async ()=>{
        const extra = await detail;
        if (!dialog.open) return;
        if (!extra) {
          status.textContent = '詳細レポートを作成できません。共有画面を開き直してください。';
          return;
        }
        printReport(extra);
      });
      actions.append(pdf);
    }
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
    const bySlot = new Map(data.equipment.map((entry,i)=>[entry.equippedSlot,{entry,name:items[i]}]));
    const sets = new Map();
    for (const [slot,label] of slots) {
      if (!bySlot.has(slot)) continue;
      const {entry,name} = bySlot.get(slot);
      const row = node('p');
      row.append(node('b',label),node('span',equipmentSummary(entry,name,api)));
      report.append(row);
      if (entry.scroll?.id) {
        const {id,stage} = entry.scroll;
        const set = sets.get(id) || {count:0,min:stage};
        set.count++;
        set.min = Math.min(set.min,stage);
        sets.set(id,set);
      }
    }
    if (sets.size) {
      const row = node('p');
      row.append(node('b','図案書'),node('span',[...sets].map(([id,set])=>
        (api.scrollName?.(id) || '図案書')+set.min+'段 × '+set.count).join(' / ')));
      report.append(row);
    }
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
    const info = await shareLinkInfo(data,location.href).catch(()=>({link:null}));
    if (!dialog.open) return;
    link = info.link;
    copy.disabled = !link;
    if (link && !input) api.logWork('共有URLを生成（' + link.length.toLocaleString('ja-JP') + '文字）');
    if (!link) {
      const reason = info.length > 2000
        ? 'URLが' + info.length.toLocaleString('ja-JP') + '文字で上限の2,000文字を超えます。'
        : 'URLを作成できません。';
      copy.title = reason + 'JSONで共有してください。';
      api.notify(copy.title,'warning',dialog);
    }
  } catch (error) {
    console.warn('[Share]',error);
    invalidLink = typeof input === 'string';
    
    if (invalidLink && !api.localStats && dialog.open) {
      const back = node('a','キャラシミュトップに戻る');
      back.href = location.pathname + location.search;
      back.className = 'share-back';
      back.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        dialog.close();
      };
      toolbar.lastElementChild.replaceWith(back);
      back.focus();
    }
    status.textContent = '構成を開けません。共有データの形式・版・サイズと装備を確認してください。';
  }
}
