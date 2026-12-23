import {validateSessionData, SESSION_UPLOAD_MAX_BYTES, deserializeSession} from './lib/persistence.js';

function parse(text) {
  const data = validateSessionData(JSON.parse(text));
  const {job,realLv,base} = data.character;
  if (data.v !== 'rs-character-sim-v1' || !Number.isInteger(job) || job < 0 || job > 25 ||
      !Number.isInteger(realLv) || realLv < 1 || realLv > 2000 || !Array.isArray(data.inventory)) throw Error();
  if (base != null && (typeof base !== 'object' || Array.isArray(base)
      || Object.values(base).some(n => !Number.isFinite(n)))) throw Error();
  const used = new Set();
  for (const {itemId,equippedSlot,ops} of deserializeSession(data).inventory) {
    if (!Number.isSafeInteger(itemId) || itemId < 0 || (ops != null && !Array.isArray(ops))) throw Error();
    if (equippedSlot == null) continue;
    if (!/^(weapon|sub_weapon|neck|head|back_ear|waist|hand|body|foot|ring_[0-9])$/.test(equippedSlot)
        || used.has(equippedSlot)) throw Error();
    used.add(equippedSlot);
  }
  return data;
}

function lock(w, choose, text) {
  const doc = w.document;
  const allowed = '.sim-tab-btn, .sim-stat-name, .stat-details button, summary, .inv-jump, #show-trans, #show-support, #sim-help, #filter-name, #chk-feasible-only, .inv-part, .inv-pages *, .inv-star, .inventory-panel [data-mode], .inventory-panel input[type=search]';
  function guard(event) {
    const target = event.target;
    if (!target.closest?.('.sim-stage,dialog')) {
      if (target === doc.body && event.type==='keydown' && !['Tab','Escape','PageUp','PageDown','Home','End'].includes(event.key)) event.stopImmediatePropagation();
      return;
    }
    if (event.type === 'keydown' && ['Tab','Escape','PageUp','PageDown','Home','End'].includes(event.key)) return;
    if (target.closest(allowed) && !event.type.startsWith('drag') && event.type !== 'drop') return;
    if (event.type === 'keydown' && ['Enter',' '].includes(event.key) && target.matches('#btn-load-file,#btn-json-text')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      target.click();
      return;
    }
    if (event.type === 'click' && target.closest('#btn-load-file')) choose();
    if (event.type === 'click' && target.closest('#btn-json-text')) {
      const panel = doc.querySelector('#json-text-panel');
      panel.hidden = !panel.hidden;
      doc.querySelector('#session-json-text').value = panel.hidden ? '' : text;
      target.setAttribute('aria-expanded',String(!panel.hidden));
      target.textContent = panel.hidden ? 'JSON本文を表示' : 'JSON本文を閉じる';
    }
    if (event.type==='touchstart') { event.stopImmediatePropagation(); return; }
    event.stopImmediatePropagation();
    if (event.type !== 'keydown' || target.matches('input,textarea,select,button')) event.preventDefault();
  }
  for (const type of ['click','dblclick','contextmenu','beforeinput','input','change','keydown','keypress',
    'keyup','paste','cut','dragstart','dragover','drop','submit','pointerdown','mousedown','touchstart']) {
    w.addEventListener(type,guard,true);
  }
  function protect(root) {
    const selector = '.sim-stage input,.sim-stage select,.sim-stage textarea,.sim-stage button,.sim-stage iframe';
    const controls = [...root.querySelectorAll(selector)];
    if (root.matches?.(selector)) controls.push(root);
    for (const el of controls) {
      if (el.matches(allowed+',#btn-load-file,#btn-json-text')) continue;
      el.setAttribute('aria-disabled','true');
      if (el.matches('iframe,select,input:not([type=number],[type=text],[type=search],[type=tel],[type=url],[type=email],[type=password])')) el.inert = true;
      else if (el.matches('input,textarea')) el.readOnly = true;
    }
  }
  protect(doc);
  new w.MutationObserver(changes=>{
    for (const change of changes) for (const el of change.addedNodes) if (el.nodeType === 1) protect(el);
  }).observe(doc.body,{subtree:true,childList:true});
  for (const a of doc.querySelectorAll('.android-header a,.android-drawer a,footer a')) a.target='_top';
  doc.querySelector('#search-field')?.addEventListener('keydown', e=>{
    if (e.key==='Enter' && !e.isComposing) {
      e.preventDefault();
      location.href = 'https://www.google.com/search?q='+encodeURIComponent('inurl:sokomin.github.io '+e.target.value);
    }
  });
}

let simulator;
export async function view(file,signal,choose) {
  if (file.size > SESSION_UPLOAD_MAX_BYTES) throw Error();
  const text = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
  const data = parse(text);
  signal.throwIfAborted();
  if (!simulator) {
    const response = await fetch('./index.html',{credentials:'omit',redirect:'error',signal});
    if (!response.ok) throw Error();
    simulator = await response.text();
  }
  signal.throwIfAborted();
  const frame = document.createElement('iframe');
  frame.title = 'キャラクターシミュレーター 詳細（閲覧専用）';
  frame.className = 'viewer-detail';
  frame.inert = true;
  frame.referrerPolicy = 'no-referrer';
  const timeout = AbortSignal.timeout(45000);
  let loaded = false;
  try {
    await new Promise((resolve,reject)=>{
      signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
      timeout.addEventListener('abort',()=>reject(timeout.reason),{once:true});
      frame.initialize = w => {
        if (w !== frame.contentWindow) throw Error();
        const memory = Object.freeze({
          getItem(key) {
            if (key === 'rs-character-simulator.view') return 'full';
            if (key === 'rs-character-simulator.session.v1') return text;
            if (key === 'rs-character-simulator.session.v1.manual') return '';
            return null;
          },
          setItem(){}, removeItem(){}, clear(){}
        });
        for (const key of ['localStorage','sessionStorage','indexedDB']) {
          Object.defineProperty(w,key,{value:key==='localStorage'?memory:null});
        }
      };
      frame.complete = () => {
        if (!frame.isConnected) return;
        const w = frame.contentWindow, doc = w.document;
        if (!doc.querySelector('#session-status')?.textContent.includes('読込完了') ||
            doc.documentElement.dataset.view !== 'full' ||
            Number(doc.querySelector('#ch-job').value)!==data.character.job ||
            Number(doc.querySelector('#ch-lv').value)!==data.character.realLv) return reject(Error('restore'));
        lock(w,choose,text);
        const notice = doc.createElement('div');
        notice.id = 'viewer-readonly';
        notice.setAttribute('role','note');
        notice.style.cssText = 'flex:none;box-sizing:border-box;padding:5px 12px;background:#78261d;color:#fff;font:14px/20px sans-serif;text-align:left';
        const label = doc.createElement('strong');
        label.textContent = '[読み取り専用]';
        const edit = doc.createElement('a');
        edit.href = './index.html?mode=full';
        edit.target = '_blank';
        edit.rel = 'noopener noreferrer';
        edit.textContent = 'こちら';
        edit.setAttribute('aria-label','こちらから編集用の詳細版を新しいタブで開く');
        edit.style.cssText = 'color:#fff2a3;font-weight:bold;text-decoration:underline;text-underline-offset:3px';
        notice.append(label,'　編集用は',edit);
        doc.querySelector('.mdl-layout__content').before(notice);
        resolve();
      };
      frame.failed = () => reject(Error('startup'));
      const marker = '<script type="module">';
      const end = simulator.indexOf('</script>',simulator.indexOf(marker));
      if (!simulator.includes('<head>') || !simulator.includes(marker) || end<0) return reject(Error('format'));
      const bridge = `
startupReady.then(() => {
  suppressAutosave = true;
  clearTimeout(autosaveTimer);
  window.frameElement.complete();
}).catch(() => window.frameElement.failed());
`;
      frame.srcdoc = (simulator.slice(0,end)+bridge+simulator.slice(end))
        .replace('const titles = await listBuilds();','const titles = [];')
        .replace('<head>','<head><script>window.frameElement.initialize(window);</script>');
      document.body.append(frame);
    });
    signal.throwIfAborted();
    loaded = true;
    frame.inert = false;
    frame.classList.add('ready');
    return frame;
  } finally {
    if (!loaded) frame.remove();
  }
}
