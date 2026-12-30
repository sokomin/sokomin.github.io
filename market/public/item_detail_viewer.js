(function (root) {
  "use strict";
  const SERVERS = { b: "Bridgehead", s: "Strasserad", v: "Valutish", g: "Gold Experience" };
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const validId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/.test(id);
  const validKey = (key) => typeof key === "string" && /^[a-f0-9]{12}$/.test(key);
  const dateText = (date) => String(date || "").replace(/^(....)(..)(..)$/, "$1/$2/$3");
  function dateRangeText(first, last) {
    const sameYear = first.slice(0, 4) === last.slice(0, 4);
    return [first, last].map((date) => sameYear ? dateText(date).slice(5) : dateText(date)).join("～");
  }
  function goldValue(price) {
    if (!Number.isInteger(price?.amount) || price.amount < 0) return -1;
    return price.currency === "ingot" ? price.amount * 100000000 : price.currency === "gold" ? price.amount : -1;
  }
  const excludedPrice = (price) => goldValue(price) > 200000 * 100000000;
  function groupOffers(items, allDates = false) {
    const groups = new Map();
    for (const item of items) {
      if (excludedPrice(item.price)) continue;
      const variant = typeof item.variant_key === "string" && /^[a-f0-9]{64}$/.test(item.variant_key) ? item.variant_key : "";
      const key = JSON.stringify([item.server, allDates && variant ? "" : item.date, item.item_id, item.item_key, variant || item.id]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    return [...groups.values()].map((offers) => {
      offers.sort((a, b) => goldValue(b.price) - goldValue(a.price) || a.id.localeCompare(b.id));
      const group = { ...offers[0], offers, firstDate: offers[0].date, lastDate: offers[0].date };
      if (allDates) {
        for (const offer of offers) {
          if (offer.date < group.firstDate) group.firstDate = offer.date;
          if (offer.date > group.lastDate) group.lastDate = offer.date;
        }
      }
      return group;
    }).sort((a, b) => goldValue(b.price) - goldValue(a.price) || String(b.lastDate || "").localeCompare(a.lastDate || "") || a.id.localeCompare(b.id));
  }
  function priceText(price) {
    if (!price || !Number.isInteger(price.amount) || price.amount < 0) return "価格未取得";
    return marketPrice.listing(price.amount, price.currency);
  }
  function badges(item) {
    const labels = [];
    if (item.quantity > 1) labels.push(`${item.quantity.toLocaleString("ja-JP")}個`);
    if (item.smelting_level) labels.push(`製錬 +${item.smelting_level}`);
    if (item.available) labels.push(`解放 ${item.opened}/${item.available}`);
    return labels.map((v) => `<span class="detail-badge">${esc(v)}</span>`).join("");
  }
  function renderOffer(item, selected, query, target = item) {
    if (excludedPrice(item.price)) return "";
    const params = new URLSearchParams(query);
    const allDates = params.get("date") === "all";
    params.set("id", target.id);
    if (allDates) params.set("offerDate", target.date);
    else params.delete("offerDate");
    const offers = item.offers || [item], lowest = offers[offers.length - 1];
    const range = allDates && offers.length > 1;
    const price = range || goldValue(lowest.price) !== goldValue(item.price) ? priceText(lowest.price) + "～" + priceText(item.price) : priceText(item.price);
    const date = range ? dateRangeText(item.firstDate, item.lastDate) : dateText(item.date);
    return `<li><a class="detail-offer${selected ? " is-selected" : ""}" href="?${esc(params.toString())}" data-offer="${esc(target.id)}" data-date="${esc(target.date || "")}"${selected ? ' aria-current="true"' : ""}><span class="detail-offer-name">${esc(item.display_name)}</span><strong class="detail-offer-price">${esc(price)}</strong><span class="detail-badges">${badges(target)}${offers.length > 1 ? `<span class="detail-badge">${offers.length.toLocaleString("ja-JP")}出品</span>` : ""}${date ? `<span class="detail-badge">${esc(date)}</span>` : ""}</span></a></li>`;
  }
  const SKILL_TITLE_JOBS = [
    "剣士", "戦士", "ウィザード", "ウルフマン", "ビショップ", "追放天使",
    "シーフ", "武道家", "ランサー", "アーチャー", "ビーストテイマー", "サマナー",
    "プリンセス", "リトルウィッチ", "ネクロマンサー", "悪魔", "霊術師", "闘士",
    "光奏師", "獣人", "メイド", "黒魔術師", "マスケッティア", "アルケミスト",
    "キャプテン", "キャノニア",
  ];
  function skillTitleText(text) {
    if (typeof text !== "string") return text;
    const match = /^(スキルレベル\+[0-9]+)\((0|[1-9][0-9]?)系列職業\)$/.exec(text);
    const job = match && match[0] === text && SKILL_TITLE_JOBS[Number(match[2])];
    return job ? job + " " + match[1] : text;
  }
  function renderDetail(item, offers = [item]) {
    if (excludedPrice(item.price)) return "";
    offers = offers.filter((offer) => !excludedPrice(offer.price));
    const groups = (item.groups || []).map((group) => {
      if (!Array.isArray(group?.lines)) return "";
      const skillTitles = group.name === "称号オプション";
      const lines = group.lines.map((line) => {
        if (!line || typeof line !== "object") return "";
        const text = skillTitles ? skillTitleText(line.text) : line.text;
        return `<li class="${line.active === false ? "is-sealed" : ""}">${line.slot ? `<span class="detail-slot">${line.slot}.</span> ` : ""}${line.label ? `<span class="detail-option-label">${esc(line.label)}</span> ` : ""}${esc(text)}${line.active === false ? ' <span class="detail-seal">封印</span>' : ""}</li>`;
      }).join("");
      return `<section class="detail-option-group"><h3>${esc(group.name)}</h3><ul>${lines}</ul></section>`;
    }).join("");
    const date = item.date.replace(/^(....)(..)(..)$/, "$1/$2/$3");
    const sales = offers.map((offer) => `<div class="detail-sale"><span>販売価格${offer.quantity > 1 ? ` / ${esc(offer.quantity.toLocaleString("ja-JP"))}個` : ""}</span><strong>${esc(priceText(offer.price))}</strong></div>`).join("");
    return `<article class="detail-tooltip">${sales}<p class="detail-capture-date">${esc(SERVERS[item.server] || "")} / ${esc(date)}</p><h2>${esc(item.display_name)}</h2><p class="detail-item-type">${esc(item.item_type)}</p>${groups}${(item.notes || []).map((note) => `<p class="detail-note">${esc(note)}</p>`).join("")}</article>`;
  }
  function matchingOffers(items, sokominDetailState) {
    const query = String(sokominDetailState.query || "").normalize("NFKC").toLowerCase();
    return items.filter((item) => !excludedPrice(item.price) && (!sokominDetailState.key || item.item_key === sokominDetailState.key) && (!sokominDetailState.complexOnly || item.complex) && (!query || `${item.display_name} ${item.item_type}`.normalize("NFKC").toLowerCase().includes(query)));
  }
  function verifyDetail(item, offer, server, date) {
    return item?.schema === 1 && !excludedPrice(item.price) && item.id === offer.id && item.item_id === offer.item_id && item.item_key === offer.item_key && item.server === server && item.date === date && item.price?.amount === offer.price.amount && item.price?.currency === offer.price.currency && item.quantity === offer.quantity && Array.isArray(item.groups);
  }
  function variantIdentity(item) {
    const canonical = (value) => Array.isArray(value) ? value.map(canonical) : value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])])) : value;
    const value = Object.fromEntries(Object.entries(item).filter(([key]) => !["schema", "id", "server", "date", "price", "quantity"].includes(key)));
    if (Array.isArray(value.groups)) {
      value.groups = value.groups.map((group) => {
        if (group?.name !== "称号オプション" || !Array.isArray(group.lines)) return group;
        const lines = group.lines.map((line) => {
          const text = skillTitleText(line?.text);
          return text === line?.text ? line : { ...line, text };
        });
        return { ...group, lines };
      });
    }
    return JSON.stringify(canonical(value));
  }
  async function mapLimited(values, callback) {
    const results = new Array(values.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(4, values.length) }, async () => {
      while (next < values.length) {
        const index = next++;
        results[index] = await callback(values[index]);
      }
    }));
    return results;
  }
  async function start(sokominDetailApp, fetcher = root.fetch.bind(root)) {
    const doc = sokominDetailApp.ownerDocument;
    const byId = (id) => doc.getElementById(id);
    const params = new URLSearchParams(root.location.search);
    const minDetailDataRoot = new URL(sokominDetailApp.dataset.dataRoot, root.location.href);
    const sokominDetailState = { server: params.get("server") || sokominDetailApp.dataset.server || "b", date: params.get("date") || sokominDetailApp.dataset.date || "", key: "", id: "", offerDate: "", query: "", complexOnly: false, limit: 100 };
    let captures = [], items = [], shown = [], minDetailRevision = 0, catalogRevision = 0, loadingCatalog = false;
    const shownLinks = new Map();
    const details = new Map(), catalogs = new Map();
    function readFilters(query) {
      sokominDetailState.key = validKey(query.get("key")) ? query.get("key") : "";
      sokominDetailState.id = validId(query.get("id")) ? query.get("id") : "";
      sokominDetailState.offerDate = /^\d{8}$/.test(query.get("offerDate")) ? query.get("offerDate") : "";
      sokominDetailState.query = query.get("q") || "";
      sokominDetailState.complexOnly = query.get("complex") === "1";
      sokominDetailState.limit = query.get("limit") === "all" ? 0 : 100;
      byId("detailSearch").value = sokominDetailState.query;
      byId("complexOnly").checked = sokominDetailState.complexOnly;
      byId("detailLimit").value = sokominDetailState.limit ? "100" : "all";
    }
    readFilters(params);
    const historyRoot = new URL("../market_history/", minDetailDataRoot);
    const historyCache = new Map();
    let historyIndex, historyRequest, historyTimer;
    function cancelHistory() {
      clearTimeout(historyTimer);
      historyRequest?.abort();
      if (byId("historyRetry")) byId("detailStatus").replaceChildren();
    }
    async function historyPeriod(period, entry, signal) {
      const { sha256, count } = entry;
      if (!/^\d{4}-H[12]$/.test(period) || !/^[a-f0-9]{64}$/.test(sha256) ||
          !Number.isSafeInteger(count) || count <= 0) throw Error();
      if (historyCache.has(sha256)) return historyCache.get(sha256);
      const response = await fetcher(new URL(period + "/" + sha256 + ".json", historyRoot).href,
        { signal, credentials: "omit", redirect: "error" });
      if (!response.ok) throw Error();
      const bytes = await response.arrayBuffer();
      const hash = new Uint8Array(await root.crypto.subtle.digest("SHA-256", bytes));
      if (Array.from(hash, b => b.toString(16).padStart(2, "0")).join("") !== sha256) throw Error();
      const table = JSON.parse(new TextDecoder().decode(bytes));
      const names = ["observed_date","item_name","display_level","asking_ingots","options",
        "quantity","item_id","item_type","item_key","id"];
      if (table.columns.length === names.length + 1) names.push("asking_gold");
      if (table.encoding !== "columns_v1" || table.server !== "Strasserad" || table.count !== count ||
          table.columns.length !== names.length || names.some((name, i) =>
            table.columns[i].name !== name || !Array.isArray(table.columns[i].values) ||
            table.columns[i].values.length !== count)) throw Error();
      const rows = Array.from({length:count}, (_, i) => {
        const [day,name,lv,ingots,op,quantity,item_id,item_type,item_key,id,gold=null] = table.columns.map(c => c.values[i]);
        if ((ingots === null) === (gold === null)) throw Error();
        const amount = ingots ?? gold;
        // The archive digest above binds each quantity to the item checked at placement.
        if (!Number.isSafeInteger(quantity) || quantity < 1 || !validId(id) || !validKey(item_key) || !Number.isSafeInteger(item_id) ||
            !Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(lv) || lv < 0 || (lv === 0 && item_type !== "リング") ||
            !/^\d{4}-\d{2}-\d{2}$/.test(day) || typeof name !== "string" || !name ||
            typeof op !== "string" || typeof item_type !== "string" ||
            day.slice(0,4) + (Number(day.slice(5,7)) <= 6 ? "-H1" : "-H2") !== period) throw Error();
        return {schema:1, server:"s", date:day.replaceAll("-",""), item_id, item_key, id, name,
          display_name:name, item_type, quantity, price:{amount,currency:ingots === null ? "gold" : "ingot"}, complex:Boolean(op),
          groups:[{name:"装備情報",lines:[{text:"表示Lv " + lv}, ...(op ? [{text:op}] : [])]}], notes:[]};
      });
      historyCache.set(sha256, rows);
      return rows;
    }
    function searchHistory(query) {
      historyTimer = setTimeout(async () => {
        historyRequest = new AbortController();
        const {signal} = historyRequest;
        try {
          if (!historyIndex) {
            const response = await fetcher(new URL("asking-prices-s.json", historyRoot).href,
              {signal,cache:"no-cache",credentials:"omit",redirect:"error"});
            if (!response.ok) throw Error();
            const index = await response.json();
            if (signal.aborted) return;
            if (index.schema !== 2 || index.server !== "Strasserad" || !index.periods) throw Error();
            historyIndex = index.periods;
          }
          const normalize = text => text.normalize("NFKC").toLowerCase();
          const periods = Object.entries(historyIndex).filter(([,entry]) =>
            entry.names.some(name => normalize(name).includes(normalize(query))));
          const batches = await mapLimited(periods, ([period,entry]) => historyPeriod(period,entry,signal));
          if (signal.aborted) return;
          const rows = batches.flat();
          for (const row of rows) details.set(`s/${row.date}/${row.id}`, row);
          renderList(rows);
        } catch {
          if (signal.aborted) return;
          byId("detailStatus").innerHTML = '過去の出品を読み込めませんでした。<button type="button" id="historyRetry">再読み込み</button>';
          byId("historyRetry").addEventListener("click", () => { historyIndex = null; renderList(); });
        }
      }, 250);
    }
    const annual = root.MarketYears && minDetailDataRoot.href === root.MarketYears.url(2026)
      ? root.MarketYears.viewer(fetcher, params.get("date")) : null;
    async function json(path) {
      if (annual) return annual(path);
      const response = await fetcher(new URL(path, minDetailDataRoot).href, { cache: "no-cache" });
      if (!response.ok) throw new Error("detail unavailable");
      return response.json();
    }
    function urlState() {
      const query = new URLSearchParams({ server: sokominDetailState.server, date: sokominDetailState.date });
      if (sokominDetailState.key) query.set("key", sokominDetailState.key);
      if (sokominDetailState.id) query.set("id", sokominDetailState.id);
      if (sokominDetailState.date === "all" && sokominDetailState.offerDate) query.set("offerDate", sokominDetailState.offerDate);
      if (sokominDetailState.query) query.set("q", sokominDetailState.query);
      if (sokominDetailState.complexOnly) query.set("complex", "1");
      if (!sokominDetailState.limit) query.set("limit", "all");
      return query;
    }
    function writeLocation(replace = false) {
      root.history[replace ? "replaceState" : "pushState"](null, "", `?${urlState()}`);
    }
    const selected = (group) => group.offers.find((offer) => offer.id === sokominDetailState.id && (!sokominDetailState.offerDate || offer.date === sokominDetailState.offerDate));
    async function selectOffer(group, offer, navigate = false) {
      const ticket = ++minDetailRevision;
      const { server, date } = offer;
      const dayOffers = group.offers.filter((row) => row.date === date);
      sokominDetailState.id = offer.id;
      sokominDetailState.offerDate = date;
      writeLocation(!navigate);
      byId("detailPanel").innerHTML = '<p class="detail-loading">読み込み中</p>';
      drawOffers();
      try {
        const records = await mapLimited(dayOffers, async (row) => {
          const cacheKey = `${server}/${date}/${row.id}`;
          const item = details.get(cacheKey) || await json(`${server}/${date}/items/${row.id}.json`);
          if (!verifyDetail(item, row, server, date)) throw new Error("detail mismatch");
          details.set(cacheKey, item);
          return item;
        });
        if (ticket !== minDetailRevision) return;
        if (records.length > 1) {
          const identity = variantIdentity(records[0]);
          if (records.some((item, index) => index > 0 && variantIdentity(item) !== identity)) throw new Error("variant mismatch");
        }
        byId("detailPanel").innerHTML = renderDetail(records.find((row) => row.id === offer.id) || records[0], records);
      } catch (error) {
        if (ticket !== minDetailRevision) return;
        byId("detailPanel").innerHTML = '<p role="alert">詳細を読み込めませんでした。</p><button type="button" id="detailRetry">再読み込み</button>';
        byId("detailRetry").addEventListener("click", () => { for (const row of dayOffers) details.delete(`${server}/${date}/${row.id}`); selectOffer(group, offer); });
      }
    }
    function drawOffers() {
      shownLinks.clear();
      const query = urlState();
      byId("detailOffers").innerHTML = shown.map((group) => {
        const active = selected(group);
        const target = active || group;
        shownLinks.set(`${target.date}/${target.id}`, { group, target });
        return renderOffer(group, Boolean(active), query, target);
      }).join("") || '<li class="detail-empty">該当するアイテムがありません。</li>';
    }
    function renderList(historyRows = null) {
      cancelHistory();
      if (loadingCatalog) return;
      const matched = groupOffers(matchingOffers(historyRows || items, sokominDetailState), sokominDetailState.date === "all");
      if (!historyRows && !matched.length && !loadingCatalog && sokominDetailState.server === "s"
          && sokominDetailState.query.trim() && !sokominDetailState.key && !byId("detailStatus").textContent) {
        searchHistory(sokominDetailState.query.trim());
      }
      shown = sokominDetailState.limit ? matched.slice(0, sokominDetailState.limit) : matched;
      byId("offerCount").textContent = shown.length < matched.length ? `${shown.length.toLocaleString("ja-JP")} / ${matched.length.toLocaleString("ja-JP")}件` : `${shown.length.toLocaleString("ja-JP")}件`;
      const offer = matched.find(selected) || shown[0];
      if (offer) selectOffer(offer, selected(offer) || offer);
      else { ++minDetailRevision; sokominDetailState.id = ""; sokominDetailState.offerDate = ""; byId("detailPanel").innerHTML = ""; writeLocation(true); drawOffers(); }
    }
    async function loadDay() {
      cancelHistory();
      const ticket = ++catalogRevision;
      ++minDetailRevision;
      const server = sokominDetailState.server, date = sokominDetailState.date;
      const days = date === "all" ? [...new Set(captures.filter((c) => c.server === server).map((c) => c.date))] : [date];
      loadingCatalog = true;
      items = [];
      shown = [];
      shownLinks.clear();
      byId("offerCount").textContent = "";
      byId("detailOffers").innerHTML = "";
      byId("detailPanel").innerHTML = "";
      byId("detailStatus").textContent = "読み込み中";
      try {
        const lists = await mapLimited(days, async (day) => {
          const cacheKey = `${server}/${day}`;
          let data = catalogs.get(cacheKey);
          if (!data) {
            data = await json(`${server}/${day}/catalog.json`);
            if (data.schema !== 1 || data.server !== server || data.date !== day || !Array.isArray(data.items)) throw new Error("catalog mismatch");
            catalogs.set(cacheKey, data);
          }
          return data.items.filter((item) => validId(item.id) && validKey(item.item_key) && !excludedPrice(item.price)).map((item) => ({ ...item, server, date: day }));
        });
        if (ticket !== catalogRevision) return;
        items = lists.flat();
        loadingCatalog = false;
        byId("detailStatus").textContent = "";
        renderList();
      } catch (error) {
        if (ticket !== catalogRevision) return;
        loadingCatalog = false;
        byId("detailStatus").innerHTML = '一覧を読み込めませんでした。<button type="button" id="catalogRetry">再読み込み</button>';
        byId("catalogRetry").addEventListener("click", loadDay);
      }
    }
    function updateDates() {
      const days = [...new Set(captures.filter((c) => c.server === sokominDetailState.server).map((c) => c.date))];
      if (sokominDetailState.date !== "all" && !days.includes(sokominDetailState.date)) sokominDetailState.date = days[0] || "";
      byId("captureDate").innerHTML = '<option value="all">全日付</option>' + days.map((day) => `<option value="${day}">${dateText(day)}</option>`).join("");
      byId("captureDate").value = sokominDetailState.date;
    }
    byId("detailOffers").addEventListener("click", (event) => {
      const link = event.target.closest("a[data-offer]");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
      const selection = shownLinks.get(`${link.dataset.date || sokominDetailState.date}/${link.dataset.offer}`);
      if (!selection) return;
      event.preventDefault();
      selectOffer(selection.group, selection.target, true);
    });
    function filterChanged() { sokominDetailState.id = ""; sokominDetailState.offerDate = ""; writeLocation(); renderList(); }
    byId("detailSearch").addEventListener("input", (event) => { sokominDetailState.query = event.target.value; filterChanged(); });
    byId("complexOnly").addEventListener("change", (event) => { sokominDetailState.complexOnly = event.target.checked; filterChanged(); });
    byId("detailLimit").addEventListener("change", (event) => { sokominDetailState.limit = event.target.value === "all" ? 0 : 100; filterChanged(); });
    byId("detailReset").addEventListener("click", () => { sokominDetailState.key = ""; sokominDetailState.query = ""; sokominDetailState.complexOnly = false; sokominDetailState.limit = 0; byId("detailSearch").value = ""; byId("complexOnly").checked = false; byId("detailLimit").value = "all"; filterChanged(); });
    byId("captureServer").addEventListener("change", (event) => { sokominDetailState.server = event.target.value; sokominDetailState.key = ""; sokominDetailState.id = ""; sokominDetailState.offerDate = ""; updateDates(); writeLocation(); loadDay(); });
    byId("captureDate").addEventListener("change", (event) => { sokominDetailState.date = event.target.value; sokominDetailState.id = ""; sokominDetailState.offerDate = ""; writeLocation(); loadDay(); });
    root.addEventListener("popstate", () => {
      const query = new URLSearchParams(root.location.search);
      sokominDetailState.server = Object.hasOwn(SERVERS, query.get("server")) ? query.get("server") : sokominDetailState.server;
      sokominDetailState.date = query.get("date") || "";
      readFilters(query);
      byId("captureServer").value = sokominDetailState.server; updateDates(); loadDay();
    });
    async function initialize() {
      byId("detailStatus").textContent = "読み込み中";
      try {
        const data = await json("catalog.json");
        const warning = byId("annualStatus");
        if (warning) warning.textContent = data.partial ? "一部の年の記録を取得できませんでした。再読み込みしてください。" : "";
        if (data.schema !== 1 || !Array.isArray(data.captures)) throw new Error("capture mismatch");
        captures = data.captures.filter((c) => Object.hasOwn(SERVERS, c.server) && /^\d{8}$/.test(c.date)).sort((a, b) => b.date.localeCompare(a.date));
        const servers = [...new Set(captures.map((c) => c.server))];
        if (!servers.length) throw new Error("empty captures");
        if (!servers.includes(sokominDetailState.server)) sokominDetailState.server = servers[0];
        byId("captureServer").innerHTML = servers.map((s) => `<option value="${s}">${SERVERS[s]}</option>`).join("");
        byId("captureServer").value = sokominDetailState.server;
        updateDates(); writeLocation(true); await loadDay();
      } catch (error) {
        byId("detailStatus").innerHTML = '取得日を読み込めませんでした。<button type="button" id="captureRetry">再読み込み</button>';
        byId("captureRetry").addEventListener("click", initialize);
      }
    }
    await initialize();
  }
  const api = { priceText, goldValue, groupOffers, renderOffer, renderDetail, matchingOffers, verifyDetail, variantIdentity, start };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MarketItemDetail = api;
  if (root.document) {
    const sokominDetailApp = root.document.getElementById("itemDetailApp");
    if (sokominDetailApp) start(sokominDetailApp);
  }
})(typeof window !== "undefined" ? window : globalThis);
