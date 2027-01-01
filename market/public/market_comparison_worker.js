"use strict";

const servers = {
  Bridgehead: "market_public_bridgehead.js",
  Strasserad: "market_public_strasserad.js",
  Valutish: "market_public_valutish.js",
};
const serverNames = Object.keys(servers);
const limit = 100;
const topLimit = 30;
const itemFields = new Set([
  "server", "item_key", "item_name", "item_type", "display_name", "option_names", "option_effects", "search_terms",
  "unit", "reference_gold", "reference_text", "reference_is_trend_only", "has_recent", "recent_count", "trend_count",
]);
const dailyFields = new Set(["server", "item_key", "unit", "count", "period_order"]);
const collator = new Intl.Collator("ja", { numeric: true });
const indexes = new Map();
const failedServers = new Set();
let manifest;
let lastSearch;

// The existing public datasets register themselves on window.
self.window = self;
importScripts(`market_comparison_top.js${self.location?.search || ""}`);
const initial = self.MARKET_COMPARISON_TOP;
const nonstandardNames = new Set(initial.nonstandardNames.map(normalize));

function readManifest(reload) {
  self.MARKET_PUBLIC_MANIFEST = null;
  importScripts(reload ? `market_public_manifest.js?reload=${reload}` : "market_public_manifest.js");
  const data = self.MARKET_PUBLIC_MANIFEST;
  if (data?.schema_version !== 1 || !data.servers) throw new Error("Invalid market manifest");
  return data;
}

function project(table, fields) {
  if (Array.isArray(table)) return table;
  return self.decodeMarketColumns({
    ...table,
    columns: table.columns.filter((column) => fields.has(column.name)),
  });
}

// Read dense daily columns in place instead of allocating a row for each observation.
function visitDaily(table, visit) {
  if (table.encoding === "columns_v1" && Number.isSafeInteger(table.count) && table.count >= 0 &&
      table.columns.every(c => !c.missing)) {
    const columns = new Map();
    for (const column of table.columns) {
      if (!dailyFields.has(column.name)) continue;
      const { name, values, indexes } = column;
      if (columns.has(name) || !Array.isArray(values) || (indexes || values).length !== table.count) {
        throw new Error("Invalid daily column");
      }
      columns.set(name, indexes ? i => {
        const index = indexes[i];
        if (!Number.isInteger(index) || index < 0 || index >= values.length) throw new Error("Invalid daily index");
        return values[index];
      } : i => values[i]);
    }
    const server = columns.get("server"), key = columns.get("item_key"), unit = columns.get("unit");
    const count = columns.get("count"), date = columns.get("period_order");
    for (let i = 0; i < table.count; i++) visit(server(i), key(i), unit?.(i), count(i), date(i));
    return;
  }
  for (const row of project(table, dailyFields)) {
    visit(row.server, row.item_key, row.unit, row.count, row.period_order);
  }
}

function normalize(text) {
  return text.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
}

async function readPayload(url, server) {
  if (self.location?.protocol === "file:") {
    self.MARKET_PUBLIC_SERVER_DATA = {};
    try {
      importScripts(url);
      return self.MARKET_PUBLIC_SERVER_DATA[server];
    } finally {
      self.MARKET_PUBLIC_SERVER_DATA = {};
    }
  }
  // server_script_bytes emits a fixed header followed by one JSON assignment.
  const response = await fetch(url);
  if (!response.ok) throw new Error("Server download failed");
  const text = (await response.text()).trimEnd();
  const newline = text.indexOf("\n");
  const prefix = `window.MARKET_PUBLIC_SERVER_DATA["${server}"] = `;
  if (newline < 0 || text.slice(0, newline).trimEnd() !==
      "window.MARKET_PUBLIC_SERVER_DATA = window.MARKET_PUBLIC_SERVER_DATA || {};" ||
      !text.startsWith(prefix, newline + 1) || !text.endsWith(";")) {
    throw new Error("Unexpected market assignment");
  }
  return JSON.parse(text.slice(newline + 1 + prefix.length, -1));
}

async function readServer(server, reload) {
  const record = manifest.servers[server];
  if (record?.file !== servers[server] || !/^[a-f0-9]{64}$/.test(record.sha256)) {
    throw new Error("Invalid server data reference");
  }
  if (!self.decodeMarketColumns) importScripts("progressive_market_loader.js");
  const source = `${record.file}?v=${record.sha256}`;
  const url = reload ? `${source}&reload=${reload}` : source;
  const data = await readPayload(url, server);
  if (data?.servers?.length !== 1 || data.servers[0] !== server ||
      data.meta?.progressive_version !== (record.version || manifest.version)) {
    throw new Error("Unexpected server data version");
  }
  const items = project(data.items, itemFields);
  const daily = data.daily_trends;
  if (items.length !== record.item_count || (Array.isArray(daily) ? daily.length : daily.count) !== record.daily_trend_count) {
    throw new Error("Incomplete server data");
  }
  const itemIndex = new Map();
  for (const row of items) {
    if (row.server !== server || !/^[a-f0-9]{12}$/.test(row.item_key) ||
        typeof row.unit !== "string" || !row.unit || typeof row.item_name !== "string") {
      throw new Error("Invalid item identity");
    }
    if (itemIndex.has(row.item_key)) throw new Error("Duplicate item identity");
    const label = row.display_name || row.item_name;
    const price = Number(row.reference_gold);
    const count = Number(row.has_recent ? row.recent_count : row.trend_count);
    itemIndex.set(row.item_key, {
      key: row.item_key,
      label,
      type: row.item_type,
      unit: row.unit,
      nonstandard: nonstandardNames.has(normalize(row.item_name)),
      item_name: row.item_name, display_name: label, option_names: row.option_names,
      option_effects: row.option_effects, search_terms: row.search_terms,
      amount: Number.isFinite(price) && price > 0 ? price : 0,
      price: price > 0 ? row.reference_text : "",
      count: Number.isSafeInteger(count) && count > 0 ? count : 0,
      historical: Boolean(row.reference_is_trend_only),
      observed: "",
    });
  }
  let latestObserved = "";
  visitDaily(daily, (observedServer, key, unit, count, date) => {
    if (observedServer !== server) throw new Error("Invalid observation server");
    const item = itemIndex.get(key);
    if (item && (!unit || unit === item.unit) && count > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(date) && date > item.observed) {
      item.observed = date;
      if (date > latestObserved) latestObserved = date;
    }
  });
  return { items: itemIndex, latestObserved };
}

// A matching snapshot can answer a comparison without transferring every
// point in the three servers' charts. Never mix snapshot and live indexes.
async function readComparison(generation) {
  const ref = initial.search;
  if (ref?.schema !== 1 || !/^[a-f0-9]{64}$/.test(ref.sha256) ||
      !Number.isSafeInteger(ref.bytes) || ref.bytes < 1 || ref.bytes > 8 * 1024 * 1024 ||
      !self.crypto?.subtle || !serverNames.every(s => generation.servers[s]?.sha256 === initial.serverHashes[s])) return false;
  const response = await fetch("market_comparison_search.json?v=" + ref.sha256,
    {redirect:"error", signal:self.AbortSignal?.timeout?.(10000)});
  if (!response.ok) return false;
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== ref.bytes) return false;
  const digest = new Uint8Array(await self.crypto.subtle.digest("SHA-256",bytes));
  if (Array.from(digest, b => b.toString(16).padStart(2,"0")).join("") !== ref.sha256) return false;
  const data = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes));
  const prepared = new Map();
  for (const server of serverNames) {
    const record = generation.servers[server], table = data[server];
    if (table?.hash !== record.sha256 || table.items?.count !== record.item_count) return false;
    const items = new Map();
    for (const item of self.decodeMarketColumns(table.items)) {
      const {key,item_name,unit,amount,count} = item;
      if (!/^[0-9a-f]{12}$/.test(key) || items.has(key) || !item_name || !unit ||
          !Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(count) || count < 0) return false;
      item.label = item.label === null ? item.option_names + " " + item_name : item.label || item_name;
      item.display_name = item.label;
      item.nonstandard = nonstandardNames.has(normalize(item_name));
      items.set(key,item);
    }
    prepared.set(server, {items, latestObserved:table.latestObserved});
  }
  if (generation !== manifest) return false;
  for (const entry of prepared) indexes.set(...entry);
  return true;
}

function ensureSearch() {
  if (!self.decodeMarketColumns) importScripts("progressive_market_loader.js");
  if (!self.MarketItemSearch) {
    try { importScripts("market_years.js"); } catch { /* the regular search remains available */ }
  }
}

function search(query, report) {
  // Exact matches take precedence across all three servers. Search never
  // supplies a price key or an observation for a different server.
  let items = serverNames.flatMap(server => Array.from(indexes.get(server)?.items.values() || []));
  if (query) {
    if (self.MarketItemSearch) {
      items = self.MarketItemSearch.select(items, query, report, false);
    } else {
      const words = query.split(" ");
      items = items.filter(item => {
        const text = normalize([item.item_name, item.label, item.option_names, item.option_effects].join(" "));
        return words.every(word => text.includes(word));
      });
    }
  }
  const matches = new Map();
  for (const item of items) {
    const identity = `${item.key}|${item.unit}`;
    if (!matches.has(identity)) {
      matches.set(identity, { identity, key: item.key, name: item.label, type: item.type, unit: item.unit,
        nonstandard: item.nonstandard, count: 0, cells: {} });
    }
  }
  for (const row of matches.values()) {
    for (const server of serverNames) {
      const item = indexes.get(server)?.items.get(row.key);
      if (item?.unit !== row.unit) continue;
      row.count += item.count;
      row.cells[server] = { price: item.price, amount: item.amount, historical: item.historical, observed: item.observed };
    }
    row.exact = normalize(row.name) === query;
  }
  return [...matches.values()].sort((a, b) => Number(a.nonstandard) - Number(b.nonstandard) ||
    b.count - a.count || Number(b.exact) - Number(a.exact) ||
    collator.compare(a.name, b.name) || a.identity.localeCompare(b.identity));
}

let pending;
let latestRequest;
self.onmessage = async ({ data: { id, query, page, retry, buildSnapshot, prepare } }) => {
  if (!prepare) latestRequest = id;
  const unavailable = [];
  const normalized = normalize(query);
  const top = !normalized && !prepare;
  const reload = retry ? Date.now() : 0;
  let latestObserved = "";
  try {
    // A retry checks the manifest again. Rebuild all indexes if the generation changed.
    if (!manifest || retry) {
      const current = readManifest(reload);
      if (current.version !== manifest?.version ||
          serverNames.some(name => current.servers[name]?.sha256 !== manifest?.servers[name]?.sha256)) {
        indexes.clear();
        failedServers.clear();
        lastSearch = null;
      }
      manifest = current;
      pending = null;
    }
    if (serverNames.every((server) => initial.serverHashes[server] && initial.serverHashes[server] === manifest.servers[server]?.sha256)) {
      latestObserved = initial.latestObserved;
      if (top && initial.rows.length) {
        self.postMessage({ id, top, unavailable, latestObserved, total: initial.rows.length, rows: initial.rows, page: 1, pages: 1 });
        return;
      }
    }
    if (!pending) {
      const generation = manifest;
      const missing = serverNames.filter(server => !indexes.has(server) && (retry || !failedServers.has(server)));
      if (missing.length) {
        const load = () => Promise.all(missing.map(async server => {
          try {
            const index = await readServer(server, failedServers.has(server) ? reload : 0);
            if (generation !== manifest) return;
            indexes.set(server, index);
            failedServers.delete(server);
            lastSearch = null;
          } catch (error) {
            if (generation === manifest) failedServers.add(server);
          }
        }));
        const compact = !top && !retry && missing.length === serverNames.length && initial.search;
        const task = compact ? readComparison(generation).catch(() => false).then(ready => {
          if (!ready && generation === manifest) return load();
        }) : load();
        pending = task.finally(() => {
          if (generation === manifest) pending = null;
        });
      }
    }
    if (!top) ensureSearch();
    if (pending) await pending;
    if (prepare) {
      if (manifest && self.MarketItemSearch && !lastSearch) {
        for (const index of indexes.values()) self.MarketItemSearch.prepare?.(index.items.values());
      }
      return;
    }
    if (id !== latestRequest) return;
    unavailable.push(...serverNames.filter(server => failedServers.has(server)));
  } catch (error) {
    if (prepare) return;
    unavailable.push(...serverNames.filter((server) => !indexes.has(server)));
    if (top && initial.rows.length && !indexes.size) {
      self.postMessage({ id, top, unavailable, total: initial.rows.length, rows: initial.rows, page: 1, pages: 1,
        latestObserved: initial.latestObserved, asOf: initial.generatedDate });
      return;
    }
  }
  for (const index of indexes.values()) {
    if (index.latestObserved > latestObserved) latestObserved = index.latestObserved;
  }
  if (lastSearch?.query !== normalized) {
    const report = {};
    lastSearch = { query: normalized, rows: search(normalized, report), near: !!report.near };
  }
  const { rows } = lastSearch;
  if (top) {
    const leadingRows = rows.slice(0, topLimit);
    const result = { id, top, unavailable, latestObserved, total: leadingRows.length, rows: leadingRows, page: 1, pages: 1 };
    if (buildSnapshot && self.location?.protocol === "file:") result.indexes = indexes;
    self.postMessage(result);
    return;
  }
  const pages = Math.max(1, Math.ceil(rows.length / limit));
  const selected = Math.min(Math.max(1, page), pages);
  self.postMessage({ id, unavailable, latestObserved, total: rows.length, page: selected, pages, near: lastSearch.near,
    rows: rows.slice((selected - 1) * limit, selected * limit) });
};
