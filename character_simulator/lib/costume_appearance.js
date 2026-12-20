import { costumeCatalog, createCostumeViewer } from './costume_viewer.js';

function itemKey(item) {
  const stage = item.stages[0];
  return stage.base?.split('/').pop() || item.name;
}

function decode(row, saved) {
  if (!saved) return null;
  if (typeof saved.year === 'string' && Object.hasOwn(row.normal, saved.year)) {
    return { year: saved.year, index: -1, stage: 0, color: 0 };
  }
  const index = row.items.findIndex(item => itemKey(item) === saved.id);
  if (index < 0) return null;
  const stages = row.items[index].stages;
  const stage = saved.stage === 1 && stages[1] ? 1 : 0;
  const color = Number.isInteger(saved.color) && saved.color > 0 &&
    saved.color <= stages[stage].count ? saved.color - 1 : 0;
  return { index, stage, color };
}

export function mountAppearance(host, commit) {
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host { display:block; margin-top:9px; color:#f4e7a2; font:13px/1.4 "MS PGothic",Meiryo,sans-serif; }
      * { box-sizing:border-box; }
      [hidden] { display:none !important; }
      button,select { min-height:32px; font:inherit; cursor:pointer; color:#ffe09a;
        background:#39240a; border:1px solid #956f3b; border-radius:3px; padding:4px 10px; }
      button:hover,select:hover { border-color:#ffd070; filter:brightness(1.18); }
      :focus-visible { outline:2px solid #fff5d0; outline-offset:-3px; }
      button[aria-pressed=true],#apply,#change { background:linear-gradient(#a66a19,#5e310b);
        color:#fff5d0; border-color:#d28d2c; text-shadow:1px 1px #2a1a05; font-weight:bold; }
      .heading,header,footer,.normal,.options,#palette,.group { display:flex; align-items:center; gap:6px; }
      .heading,header,.normal { justify-content:space-between; }
      .heading,header { border-bottom:1px solid #5b3d12; color:#ffd070; padding-bottom:5px; }
      .heading { margin-bottom:6px; }
      #change { min-height:28px; }
      .preview { display:grid; grid-template-columns:43% 1fr; align-items:center; gap:6px;
        border:1px solid #5b3d12; padding:6px; background:#0f0c08; }
      .canvas { position:relative; height:144px; background:#000; border:1px solid #412c10; }
      #portrait { width:100%; height:100%; padding:4px; border:0; background:none; overflow:hidden; }
      #portrait:disabled { cursor:default; }
      #portrait img { height:100%; max-width:100%; object-fit:contain; image-rendering:pixelated; pointer-events:none; }
      #notice,#retry { position:absolute; left:50%; transform:translateX(-50%); top:22%; }
      #notice { width:95%; font-size:12px; text-align:center; pointer-events:none; }
      #retry { top:57%; white-space:nowrap; }
      .info { min-width:0; text-align:center; }
      #name { display:block; color:#fff1cd; overflow-wrap:anywhere; }
      #details { margin:4px 0 10px; color:#dfb86d; font-size:12px; }
      .group { gap:3px; justify-content:center; }
      #views button { padding:3px; font-size:12px; flex:auto; white-space:nowrap; }
      dialog { width:min(864px,96vw); max-width:96vw; max-height:94dvh; padding:10px;
        border:1px solid #ad843f; border-radius:5px; background:#1a1610; color:inherit;
        font:inherit; overscroll-behavior:contain; }
      dialog[open] { display:flex; flex-direction:column; gap:8px; }
      dialog::backdrop { background:#080604ad; }
      header { font-size:15px; }
      .body { display:grid; grid-template-columns:32% minmax(0,1fr); gap:10px; min-height:0; }
      .fitting,.choices { display:flex; flex-direction:column; min-height:0; min-width:0; gap:6px; }
      .fitting .preview { display:flex; flex-direction:column; justify-content:center; flex:auto; }
      .fitting .canvas { width:100%; height:clamp(130px,33vh,240px); min-height:90px; }
      .fitting .info { width:100%; padding:4px; }
      .fitting #name { color:#ffd070; font-size:15px; }
      .fitting #views button { min-height:34px; }
      .options { justify-content:center; gap:10px; flex-wrap:wrap; }
      .options:has(> :not([hidden])) { padding:4px 0; }
      #color { min-width:59px; background:#0f0c08; color:#fff5d0; }
      #result { text-align:center; font-size:12px; color:#d8b77a; }
      #result:empty { display:none; }
      .normal { flex-wrap:wrap; }
      .choices strong { color:#ffd070; }
      #count { color:#d7b675; font-size:12px; margin-left:6px; }
      #items { display:grid; grid-template-columns:repeat(2,minmax(0,1fr));
        grid-auto-rows:max-content; align-content:start;
        gap:4px; overflow:auto; overscroll-behavior:contain; scrollbar-color:#956f3b #0f0c08; }
      #items button { display:flex; align-items:center; gap:7px; text-align:left;
        min-height:46px; padding:4px 6px; background:#0f0c08; color:#fff1cd;
        border-color:#5b3d12; line-height:1.25; overflow-wrap:anywhere; }
      #items button:hover { border-color:#c38f46; }
      #items button[aria-pressed=true] { background:#65441e; border-color:#ffd784; }
      #items button[aria-pressed=true]::after { content:"✓"; margin-left:auto; color:#ffdf84; }
      #items img { flex:none; width:34px; height:34px; object-fit:contain; background:black; }
      #items small { display:block; color:#d5ab66; font-size:11px; }
      footer { justify-content:flex-end; border-top:1px solid #5b3d12; padding-top:8px; }
      footer button { min-width:7em; min-height:36px; }
      #reset { margin-right:auto; }
      @media(max-width:730px) and (min-height:531px), (max-width:549px) {
        dialog { padding:7px; }
        dialog[open] { height:94dvh; gap:6px; }
        .body { display:flex; flex-direction:column; flex:auto; gap:6px; }
        .fitting { flex:none; }
        .fitting .preview { display:grid; grid-template-columns:38% 1fr; padding:4px; }
        .fitting .canvas { height:clamp(90px,16dvh,136px); }
        .fitting .info { padding:0; }
        .fitting #name { font-size:13px; }
        .options:has(> :not([hidden])) { padding:0; }
        .choices { flex:auto; }
        #years button { padding:4px 6px; font-size:12px; }
        #items button { padding:4px; gap:4px; font-size:12px; }
        #items img { width:28px; height:28px; }
        footer button { min-width:0; flex:1; min-height:40px; }
      }
      @media(max-height:530px) and (min-width:550px) {
        dialog { padding:6px; }
        dialog[open] { gap:4px; }
        .body { grid-template-columns:minmax(198px,35%) minmax(0,1fr); gap:6px; }
        .fitting .preview { display:grid; grid-template-columns:38% 1fr; padding:3px; }
        .fitting .canvas { height:clamp(80px,32dvh,140px); }
        .fitting .info { padding:0; }
        .fitting #name { font-size:12px; }
        #views { flex-wrap:wrap; }
        #views button,#years button,#enhance button { padding:3px; font-size:12px; }
        .options { gap:5px; }
        .normal { flex-wrap:nowrap; }
        #items button { padding:4px; font-size:12px; }
        #items img { width:28px; height:28px; }
        footer { padding-top:4px; }
      }
      @media(max-width:620px) and (max-height:530px) {
        #items { grid-template-columns:1fr; }
      }
      @media(max-height:530px) and (max-width:549px) {
        .body { min-height:300px; }
      }
    </style>
    <div class="heading"><strong>外見</strong><button id="change" type="button" aria-haspopup="dialog">外見を変更</button></div>
    <div class="preview">
      <div class="canvas">
        <button id="portrait" type="button"></button>
        <div id="notice" role="status"></div>
        <button id="retry" hidden>再読み込み</button>
      </div>
      <div class="info">
        <strong id="name"></strong>
        <div id="details"></div>
        <div id="views" class="group" role="group" aria-label="表示">
          <button data-view="front">正面</button><button data-view="back">背面</button><button data-view="gif">モーション</button>
        </div>
      </div>
    </div>
    <dialog aria-labelledby="dialog-label">
      <header><strong id="dialog-label">外見を選択</strong></header>
      <div class="body">
        <div class="fitting">
          <div class="options">
            <div id="enhance" class="group" role="group" aria-label="強化">
              <button>強化前</button><button>強化後</button>
            </div>
            <label id="palette">色<select id="color"></select></label>
          </div>
          <output id="result"></output>
        </div>
        <div class="choices">
          <div class="normal">
            <strong>通常外見</strong>
            <div id="years" class="group" role="group" aria-label="通常外見の世代"></div>
          </div>
          <div><strong>コスチューム</strong><span id="count"></span></div>
          <div id="items" role="group" aria-label="コスチューム"></div>
        </div>
      </div>
      <footer>
        <button id="reset">リセット</button>
        <button id="cancel" autofocus>キャンセル</button>
        <button id="apply">決定</button>
      </footer>
    </dialog>`;
  const preview = root.querySelector('.preview');
  const dialog = root.querySelector('dialog');
  const change = root.getElementById('change');
  let row, applied;
  const restore = createCostumeViewer(root, costumeCatalog, (job, choice) => {
    const item = job.items[choice.index];
    const value = item ? { id: itemKey(item), stage: choice.stage, color: choice.color + 1 }
      : choice.year === Object.keys(job.normal).at(-1) ? null : { year: choice.year };
    applied = decode(job, value);
    commit(value);
    dialog.close();
  });
  change.onclick = () => {
    root.querySelector('.fitting').prepend(preview);
    dialog.showModal();
    dialog.scrollTop = 0;
    const selected = root.querySelector('#items [aria-pressed="true"]');
    if (selected) selected.scrollIntoView({block:'nearest'});
    else root.getElementById('items').scrollTop = 0;
  };
  root.getElementById('cancel').onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.before(preview);
    restore(row, applied);
    change.focus({preventScroll:true});
  };
  return (name, saved) => {
    row = costumeCatalog.find(entry => entry.job === name);
    applied = decode(row, saved);
    if (dialog.open) dialog.close();
    restore(row, applied);
  };
}
