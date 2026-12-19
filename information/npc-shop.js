(() => {
'use strict';
const __SK_BUILD = "sokomin/information~npc-shop@2026-12-19​‌‌‌​​‌‌​‌‌​‌‌‌‌​‌‌​‌​‌‌​‌‌​‌‌‌‌​‌‌​‌‌​‌​‌‌​‌​​‌​‌‌​‌‌‌​";
const byId = id => document.getElementById(id);
const query = byId('query'), area = byId('area'), seller = byId('seller');
const kind = byId('kind'), menu = byId('menu'), body = byId('products');
const op = byId('op'), pack = byId('pack'), low = byId('low');
const message = byId('message'), size = 15;
const norm = s => s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
const shopKey = r => r[7]+'／'+r[8];
const buttons = (cls,fn) => document.querySelectorAll('#npc .'+cls).forEach(fn);
const countText = n => n.toLocaleString('ja-JP');
const all = 'すべて';
let rows, index, shown = [], hits = [], page = 0, pending, nextAction, exact = '';
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  const shade = document.querySelector('.mdl-layout__obfuscator.is-visible');
  if (shade) {
    shade.click();
    document.querySelector('.mdl-layout__drawer-button')?.focus();
  }
});
byId('search-field').addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.currentTarget.value.trim()) {
    location.href = 'https://www.google.com/search?q='+encodeURIComponent('site:sokomin.github.io '+ev.currentTarget.value.trim());
  }
});
function options(el,values,label) {
  const old = el.value;
  el.replaceChildren(new Option(label,''));
  for(const [v,text] of values) el.add(new Option(text,v));
  if(values.has(old)) el.value = old;
}
function shops() {
  const values = new Map();
  for(const r of rows) if(!area.value || r[7]===area.value)
    values.set(shopKey(r), r[8]+(area.value?'':'（'+r[7]+'）'));
  options(seller,new Map([...values].sort((a,b)=>a[1].localeCompare(b[1],'ja'))),'すべてのNPC');
  menus();
}
function menus() {
  const values = new Map();
  if (seller.value) for (const r of rows)
    if (shopKey(r) === seller.value && r[9]) values.set(r[9],r[9]);
  options(menu,values,all);
  byId('menuBox').hidden = values.size<2;
}
function load(action) {
  if(rows) { action(); return; }
  nextAction = action;
  if(pending) return;
  const s = document.createElement('script');
  pending = s;
  message.hidden = false;
  message.textContent = '商品を読み込んでいます。';
  const fail = () => {
    pending = null;
    s.remove();
    message.textContent = '商品を読み込めませんでした。';
    const again = document.createElement('button');
    again.textContent = '再読み込み';
    again.onclick = () => load(nextAction);
    message.append(again);
  };
  s.onerror = fail;
  s.onload = () => {
    const data = window.shopRows;
    if(!Array.isArray(data) || data.length !== 1816 || !data.every(r =>
      Array.isArray(r) && r.length===15 && r.every((v,i) =>
        [4,6,14].includes(i) ? Number.isSafeInteger(v) && v>=0 : typeof v==='string') && /^\d+$/.test(r[12]))) { fail(); return; }
    if (JSON.stringify(data[1815]) !== JSON.stringify(["そこみん","","","",40,"Gold",40000,"港街ブリッジヘッド","貿易船員","空樽の受取人","","Gold購入","0008","",0])) { fail(); return; }
    rows = data.slice(0,1815);
    index = rows.map(r=>norm(r.slice(0,12).join(' ')+' '+(r[7].includes('ブルンネンシュティグ')?'古都':'')));
    const maps = [...new Set(rows.map(r=>r[7]))].sort((a,b)=>a.localeCompare(b,'ja'));
    options(area,new Map(maps.map(m=>[m,m])),'すべてのマップ');
    shops();
    message.hidden=true;
    pending=null;
    nextAction();
  };
  s.src = 'npc-items.js?v=1816';
  document.head.append(s);
}
function tag(parent,name,text) {
  const el = document.createElement(name);
  el.textContent = text;
  parent.append(el);
  return el;
}
function product(r) {
  const [name,title,bonus,base,q,unit,price,map,npc,branch,note,type,icon,xy] = r;
  const tr = document.createElement('tr');
  const goods = tag(tr.insertCell(),'div','');
  goods.className='goods';
  const img = new Image(38,38);
  img.alt=''; img.loading='lazy'; img.src='../item/design/image/item/iconItem_'+icon+'.png';
  goods.append(img);
  const names = tag(goods,'div','');
  tag(names,'b',title);
  tag(names,'button',name).dataset.find='item';
  const quantity=tr.insertCell();
  quantity.textContent=q || '―';
  if (!q) quantity.className='uses';
  const cost = tr.insertCell();
  tag(cost,'b',['貸出','レンタル'].includes(type)?type:'');
  cost.append(unit==='Gold'?countText(price)+' G':unit+' ×'+countText(price));
  const stats = tr.insertCell();
  tag(stats,'strong',bonus);
  stats.append(base);
  const where=tr.insertCell();
  tag(where,'button',npc).dataset.find='npc';
  tag(where,'span',map+(xy?' ('+xy+')':''));
  tag(where,'small',[branch,note].filter(Boolean).join(' ／ '));
  return tr;
}
function draw() {
  const total=hits.length, start=page*size;
  shown=hits.slice(start,start+size);
  body.replaceChildren(...shown.map(product));
  byId('total').textContent = total ? countText(start+1)+'～'+countText(start+shown.length)+'件 ／ '+countText(total)+'件' : '0件';
  byId('none').hidden=!!total;
  buttons('back',b=>b.disabled=page===0);
  buttons('next',b=>b.disabled=start+size>=total);
}
function filter() {
  page=0;
  byId('match').hidden=!exact;
  const terms = exact ? [] : query.value.trim().split(/\s+/).map(norm);
  hits = rows.filter((r,i)=> (!exact || r[0]===exact) &&
    (!area.value || area.value===r[7]) && (!seller.value || shopKey(r)===seller.value) &&
    (!menu.value || menu.value===r[9]) && (!kind.value || kind.value===r[11]) &&
    (!op.checked || r[1]) && (!pack.checked || r[4]>1) &&
    (!low.checked || r[10].includes('Lv1～100')) && terms.every(t=>index[i].includes(t)));
  if(seller.value) hits.sort((a,b)=>a[14]-b[14]);
  draw();
}
function reset() {
  query.value=area.value=seller.value=menu.value=kind.value=exact='';
  op.checked=pack.checked=low.checked=false;
  shops();
}
function topOfList() { byId('crumb').scrollIntoView(); }
query.oninput=()=>{exact='';load(filter);};
area.onchange=()=>load(()=>{seller.value='';menu.value='';shops();filter();});
seller.onchange=()=>load(()=>{menu.value='';menus();filter();});
for (const el of [menu,kind,op,pack,low]) el.onchange=()=>load(filter);
byId('clear').onclick=()=>load(()=>{reset();filter();query.focus();});
for (const cls of ['back','next']) buttons(cls,b=>b.onclick=()=>load(()=>{
  if(!shown.length)filter();
  page+=cls==='back'?-1:1;
  page=Math.max(0,Math.min(page,Math.ceil(hits.length/size)-1));
  draw(); topOfList();
}));
body.onclick=ev=>{
  const button=ev.target.closest('[data-find]');
  if(!button) return;
  const idx=button.closest('tr').sectionRowIndex;
  load(()=>{
    const r=(shown.length?shown:rows)[idx];
    reset();
    if(button.dataset.find==='npc') {
      area.value=r[7];shops();seller.value=shopKey(r);menus();
    } else query.value=exact=r[0];
    filter();topOfList();
  });
};
load(()=>{if(query.value || op.checked || pack.checked || low.checked || kind.value) filter();});
})();
