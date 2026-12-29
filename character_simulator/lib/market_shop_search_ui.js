import { honText, SHOP_SERVERS, parseShopUrl } from './market_shop.js';
import { createShopSearch } from './market_shop_search.js';
import { SHOP_RECENT_DATE, SHOP_RECENT_LABEL } from './market_shop_date_range.js';
const PAGE = 20;
const priced = row => Number.isSafeInteger(row.gold) && row.gold > 0;
export function shopValue(row, stat) {
  const gain = row.stats?.[stat];
  return priced(row) && Number.isFinite(gain) && gain > 0 ? gain * 1e8 / row.gold : null;
}
export function orderOffers(rows, order, stat) {
  if (order === 'date') return rows;
  const score = row => {
    const gain = row.stats?.[stat];
    if (!priced(row) || !Number.isFinite(gain)) return -Infinity;
    if (order === 'price') return -row.gold;
    return order === 'gain' ? gain : shopValue(row, stat) ?? -Infinity;
  };
  return [...rows].sort((a,b) => score(b) - score(a));
}
export function mountMarketShop({ root, compare, shop, getRecord, loader, win = window, search = createShopSearch() }) {
  const doc=root.ownerDocument, el=id=>root.querySelector('#shop-'+id);
  let revision=0, rows=[], page=0, importing=false;
  let controller;
  function stopSearch() {
    controller?.abort();
    controller = null;
    el('search').textContent = '検索';
  }
  const error=message=>{el('error').textContent=message;};
  function refresh() {
    el('history').replaceChildren();
    for(const row of shop.snapshot()){
      const li=doc.createElement('li'),a=doc.createElement('a');
      a.href=row.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=row.name;a.style.color='#b9d9ff';
      const remove = doc.createElement('button');
      remove.type = 'button';
      remove.textContent = '費用から削除';
      remove.title = '所持品は残ります';
      remove.addEventListener('click', () => {
        try { shop.removeCost(row.url); }
        catch (e) { error(e.message); }
      });
      li.append(a,doc.createTextNode(' — '+honText(row.gold)+' '),remove);el('history').append(li);
    }
    el('total').textContent=shop.totals().map(({key,gold})=>{const [server,year]=key.split('/');return SHOP_SERVERS[server]+(year?' '+year+'年':'')+': '+honText(gold);}).join(' / ')||'0本';
    render();
  }
  async function take(row, button) {
    if(importing)return;
    importing=true;button.disabled=true;error('');render();
    const ticket=revision;
    try {
      const product=row.product ?? await shop.read(row.source.href);
      const record=await getRecord(product.detail.item_id);
      if(ticket!==revision)return;
      const gold=product.detail.price.amount*(product.detail.price.currency==='ingot'?100000000:1);
      if(product.detail.item_id!==row.itemId || gold!==row.gold || product.detail.quantity!==row.quantity)throw Error('一覧と商品詳細の価格・個数が一致しません');
      await shop.buy(product,record,loader,()=>ticket===revision);refresh();
    }catch(e){if(ticket===revision)error(e.message);}
    finally{importing=false;render();}
  }
  let batch = 0;
  async function update(reset = false) {
    const token = ++batch;
    const live = () => batch === token;
    if (!compare || !rows.length) {
      if (compare) el('progress').textContent = '';
      render();
      return;
    }
    if (reset) for (const row of rows) delete row.stats;
    const all = el('order').value !== 'date';
    const pending = (all ? rows : rows.slice(page*PAGE,(page+1)*PAGE))
      .filter(row => !row.crest && row.stats === undefined && row.gold != null);
    let index = 0, completed = 0;
    const progress = () => {
      el('progress').textContent = completed < pending.length ? '比較中 ' + completed + '/' + pending.length : '';
      render();
    };
    progress();
    async function worker() {
      while (live() && index < pending.length) {
        const row = pending[index++];
        let stats = null;
        try {
          const product = row.product ?? await shop.read(row.source.href);
          if (!live()) return;
          const d = product.detail;
          if (d.item_id !== row.itemId || d.quantity !== row.quantity ||
              d.price.amount * (d.price.currency === 'ingot' ? 1e8 : 1) !== row.gold) throw Error();
          const record = await getRecord(row.itemId);
          const candidate = await shop.prepare(product,record,loader,live);
          if (!live()) return;
          stats = await compare(candidate, el('ring').value, live);
        } catch { stats = null; }
        if (!live()) return;
        row.stats = stats;
        completed++;
        if (completed === pending.length || completed % 10 === 0) progress();
        await new Promise(resolve => setTimeout(resolve,0));
      }
    }
    await Promise.all([worker(),worker(),worker()]);
  }
  if (compare) {
    el('ring').addEventListener('change',()=>update(true));
    for (const id of ['stat','order']) el(id).addEventListener('change',()=>{page=0;update();});
  }
  function render(){
    el('results').replaceChildren();
    const purchased=new Set(shop.snapshot().map(r=>r.url));
    if (shop.canList) {
      rows = rows.filter(row => purchased.has(row.source.href) || shop.canList(row));
      page = Math.min(page, Math.max(0, Math.ceil(rows.length / PAGE) - 1));
    }
    const stat = compare && el('stat').value;
    const display = compare && !el('progress').textContent ? orderOffers(rows,el('order').value,stat) : rows;
    for(const row of display.slice(page*PAGE,(page+1)*PAGE)){
      const tr=doc.createElement('tr'),name=doc.createElement('td'),price=doc.createElement('td'),date=doc.createElement('td'),action=doc.createElement('td');
      const link=doc.createElement('a');link.href=row.source.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=row.name;link.style.color='#b9d9ff';name.append(link);
      price.textContent=(row.gold == null ? '価格不明' : honText(row.gold))+(row.quantity>1?' / '+row.quantity+'個':'');
      if (compare) {
        const info = doc.createElement('div');
        const gain = row.stats?.[stat], value = shopValue(row,stat);
        info.textContent = row.crest || (row.gold != null && row.stats === undefined ? '比較中' :
          !Number.isFinite(gain) ? '比較不可' :
          el('stat').selectedOptions[0].textContent + ' ' + (gain > 0 ? '+' : '') + gain +
          ' ／ 1本あたり ' + (value == null ? '―' : Number(value.toPrecision(5))));
        name.append(info);
      }
      date.textContent=row.source.date.replace(/(....)(..)(..)/,'$1/$2/$3');
      const button=doc.createElement('button');button.type='button';button.textContent=purchased.has(row.source.href)?'追加済み':row.crest?'空き枠に装着':'追加';button.disabled=row.gold==null||importing||purchased.has(row.source.href);
      button.addEventListener('click',()=>take(row,button));action.append(button);tr.append(name,price,date,action);el('results').append(tr);
    }
    el('count').textContent=rows.length?`${page*PAGE+1}–${Math.min(rows.length,(page+1)*PAGE)} / ${rows.length}件`:'';
    const sorting = compare && el('order').value !== 'date' && !!el('progress').textContent;
    el('prev').disabled=sorting || page===0;
    el('next').disabled=sorting || (page+1)*PAGE>=rows.length;
  }
  function invalidate(){stopSearch();revision++;rows=[];page=0;el('search').disabled=false;error('');update();}
  function dateOptions(dates = []) {
    el('date').replaceChildren();
    for (const [value, text] of [[SHOP_RECENT_DATE, SHOP_RECENT_LABEL], ['latest', '最新'], ...dates.map(day => [day, day.replace(/(....)(..)(..)/,'$1/$2/$3')])]) {
      const option=doc.createElement('option');option.value=value;option.textContent=text;el('date').append(option);
    }
    el('date').value=SHOP_RECENT_DATE;
  }
  for(const id of ['query','server','year'])el(id).addEventListener('input',()=>{
    invalidate();el('year').disabled=el('server').value!=='g';
    if(id!=='query')dateOptions();
  });
  async function listAvailable(items, ticket) {
    if (!shop.inspect) { rows = items; return; }
    const live = () => ticket === revision;
    const purchased = new Set(shop.snapshot().map(row => row.url));
    let next = 0, complete = 0, unavailable = 0, needsSlot = false;
    const accepted = new Set();
    async function worker() {
      while (live() && next < items.length) {
        const row = items[next++];
        try {
          if (row.gold == null || purchased.has(row.source.href)) continue;
          let product;
          try { product = await shop.read(row.source.href); }
          catch { unavailable++; continue; }
          if (!live()) return;
          const d = product.detail;
          if (d.item_id !== row.itemId || d.quantity !== row.quantity ||
              d.price.amount * (d.price.currency === 'ingot' ? 1e8 : 1) !== row.gold) continue;
          const record = await getRecord(row.itemId);
          const candidate = await shop.inspect(product, record, loader, live);
          if (candidate.crestId) row.crest = d.groups[0].lines[1].text;
          row.product = product;
          if (shop.canList(row)) accepted.add(row);
        } catch (e) {
          if (e?.code === 'CREST_SLOT') needsSlot = true;
        } finally {
          if (live() && ++complete % PAGE === 0) {
            error('商品確認中 ' + complete + '/' + items.length);
            rows = items.filter(item => accepted.has(item));
            render();
          }
        }
      }
    }
    await Promise.all([worker(),worker(),worker(),worker()]);
    if (!live()) return;
    rows = items.filter(item => accepted.has(item));
    error(unavailable ? '詳細を取得できない商品がありました' :
      rows.length ? '' : needsSlot ? 'コスチュームを装備し、対応する色の空き枠を用意してください' : items.length ? '追加できる商品がありません' : '該当する商品がありません');
  }
  async function run(){
    stopSearch();
    controller = new AbortController();
    const ticket=++revision;rows=[];page=0;update();error('検索中');el('search').textContent='キャンセル';
    try{
      const result=await search.search({query:el('query').value,server:el('server').value,year:el('year').value,date:el('date').value,signal:controller.signal});
      if(ticket!==revision)return;
      await listAvailable(result.items,ticket);if(ticket!==revision)return;dateOptions(result.dates);
      el('date').value=result.date;update();
    }catch(e){if(ticket===revision)error(e.message);}
    finally{if(ticket===revision)stopSearch();}
  }
  el('search').addEventListener('click',()=>controller ? invalidate() : run());
  el('query').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();run();}});
  el('date').addEventListener('change',run);
  el('prev').addEventListener('click',()=>{page=Math.max(0,page-1);update();});
  el('next').addEventListener('click',()=>{if((page+1)*PAGE<rows.length)page++;update();});
  const launch=async()=>{
    if(!win.location.hash.startsWith('#market-shop='))return;
    invalidate();
    const ticket=revision;
    try{
      const source=parseShopUrl(decodeURIComponent(win.location.hash.slice('#market-shop='.length)));
      doc.querySelector('[data-tab-btn="shop"]').click();
      const product=await shop.read(source.href);if(ticket!==revision)return;
      await listAvailable([{source,name:product.detail.display_name,itemId:product.detail.item_id,gold:product.detail.price.amount*(product.detail.price.currency==='ingot'?100000000:1),quantity:product.detail.quantity}],ticket);if(ticket!==revision)return;page=0;update();
    }catch(e){if(ticket===revision)error(e.message);}
  };
  win.addEventListener('hashchange',launch);refresh();launch();
  return {refresh,recompare:()=>update(true),reset(){invalidate();refresh();}};
}
