(function (root) {
  "use strict";

  const MANIFEST_FILE = "market_public_manifest.js";

  // Immutable archive digest, matching live server digest, daily row count.
  const archive2026 = {
    Bridgehead: ["049226c6e19f504de2125af1ae2f1625cb753e837c780bcc2ba001922819aca5",
      "8ab7b19f969fe241b255c262d0a16dd6f28483bf20fa8a9cf8ba73cef8cb0412", 17287],
    Strasserad: ["5a5f7c6f3a5f7fa522b09c4169b7acd839f1211ceea6953cecac4afc77107adc",
      "d9de1cf57f9a9633244111cdb0f39173c61353c8d83fbd64dfba3ec2ac01a6f1", 23382],
    Valutish: ["88f4712adf2445fdd78ec953751d6129f7b05cff8682c08bc9f53c20319da42d",
      "307c03de9b55a76390df7b8d6d7e766077941c48665a1e7f507ac37fbf9b58ec", 13758]
  };

  async function withArchive(value, server, record, fetchFn) {
    const [digest, source, count] = archive2026[server];
    const end = value.meta.latest_signal_date;
    const same = record.sha256 === source;
    // Later builds own their entire observation window, including corrections.
    const cutoff = value.meta.recent_cutoff;
    if (!same && (!cutoff || cutoff <= "2026-11-01" || end > "2027-06-26")) return value;
    const url = "https://raw.githubusercontent.com/sokomin/sokomin_repository2026/main/market_history/2026-H2/";
    const response = await fetchFn(url + digest + ".json", { credentials: "omit", redirect: "error" });
    if (!response.ok) throw new Error("相場履歴を取得できませんでした。");
    const bytes = await response.arrayBuffer();
    const hash = new Uint8Array(await root.crypto.subtle.digest("SHA-256", bytes));
    if (Array.from(hash, b => b.toString(16).padStart(2, "0")).join("") !== digest)
      throw new Error("相場履歴の照合に失敗しました。");
    const rows = decodeMarketColumns(JSON.parse(new TextDecoder().decode(bytes)));
    if (rows.length !== count || rows.some(row => row.server !== server))
      throw new Error("相場履歴の件数またはサーバーが一致しません。");
    if (same) {
      const live = value.daily_trends.filter(row => row.period < "2026-11-01" || row.period > "2026-12-26");
      return { ...value, daily_trends: live.concat(rows) };
    }
    const date = new Date(end);
    const month = date.getUTCMonth() - 6, year = date.getUTCFullYear();
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const start = new Date(Date.UTC(year, month, Math.min(last, date.getUTCDate()))).toISOString().slice(0, 10);
    const days = new Set(value.daily_trends.map(row => row.period));
    const extra = rows.filter(row => row.period >= start && row.period < cutoff && !days.has(row.period));
    return { ...value, daily_trends: extra.concat(value.daily_trends) };
  }

  // Start the same manifest request while the list app script is still loading.
  const doc = root.document;
  if (doc?.currentScript && doc.getElementById("marketSearch") &&
      /\/market\/(?:index\.html)?$/.test(root.location?.pathname) &&
      !doc.querySelector('link[rel="preload"][href="public/market_public_manifest.js"]')) {
    const link = doc.createElement("link");
    link.rel = "preload";
    link.as = "script";
    link.href = "public/" + MANIFEST_FILE;
    doc.head.appendChild(link);
  }

  function decodeMarketColumns(value) {
    if (Array.isArray(value)) return value;
    if (!value || !["columns_v1", "columns_v2"].includes(value.encoding) || !Number.isInteger(value.count) || value.count < 0) throw new Error("invalid columns");
    const rows = Array.from({ length: value.count }, () => ({}));
    const names = new Set();
    for (const column of value.columns) {
      if (names.has(column.name)) throw new Error("duplicate column");
      if (value.encoding === "columns_v2" && column.copy !== undefined) {
        if (!names.has(column.copy) || !Array.isArray(column.changes) || column.changes.length % 2 ||
            column.values || column.indexes || column.missing) throw new Error("invalid column copy");
        for (const row of rows) {
          if (!Object.hasOwn(row, column.copy)) throw new Error("missing column source");
          row[column.name] = row[column.copy];
        }
        let last = -1;
        for (let i = 0; i < column.changes.length; i += 2) {
          const index = column.changes[i];
          if (!Number.isInteger(index) || index <= last || index >= rows.length) throw new Error("invalid column change");
          rows[index][column.name] = column.changes[i + 1];
          last = index;
        }
        names.add(column.name);
        continue;
      }
      names.add(column.name);
      const indexes = column.indexes;
      if ((indexes && indexes.length !== rows.length) || (!indexes && column.values.length !== rows.length)) throw new Error("column count mismatch");
      const missing = column.missing?.length ? new Set(column.missing) : null;
      for (let i = 0; i < rows.length; i++) {
        if (missing && missing.has(i)) continue;
        const index = indexes ? indexes[i] : i;
        if (!Number.isInteger(index) || index < 0 || index >= column.values.length) throw new Error("invalid dictionary index");
        rows[i][column.name] = column.values[index];
      }
    }
    return rows;
  }

  // Check every dictionary index up front. A normal lookup needs just one
  // item's series, while exports, period filters and comparisons need all rows.
  const histories = new WeakMap();
  function indexSeries(data, field, value) {
    if (value?.encoding !== "columns_v1" || !Array.isArray(value.columns) ||
        value.columns.some(c => c.missing?.length) || !value.columns.some(c => c.name === "item_key")) return false;
    const {count, columns} = value;
    if (!Number.isInteger(count) || count < 0) throw new Error("invalid columns");
    const names = new Set();
    for (const {name, values, indexes} of columns) {
      if (names.has(name)) throw new Error("duplicate column");
      names.add(name);
      if (!Array.isArray(values) || (indexes ? !Array.isArray(indexes) || indexes.length !== count : values.length !== count))
        throw new Error("column count mismatch");
      if (indexes) {
        for (const i of indexes) {
          if (!Number.isInteger(i) || i < 0 || i >= values.length) throw new Error("invalid dictionary index");
        }
      }
    }
    const keys = columns.find(c => c.name === "item_key");
    const offsets = new Map();
    for (let i = 0; i < count; i++) {
      const key = keys.values[keys.indexes ? keys.indexes[i] : i];
      let group = offsets.get(key);
      if (!group) offsets.set(key, group = []);
      group.push(i);
    }
    const rows = new Array(count);
    function read(i) {
      if (rows[i]) return rows[i];
      const row = {};
      for (const column of columns) row[column.name] = column.values[column.indexes ? column.indexes[i] : i];
      return rows[i] = row;
    }
    if (!histories.has(data)) histories.set(data, {});
    histories.get(data)[field] = key => (offsets.get(key) || []).map(read);
    Object.defineProperty(data, field, {enumerable:true, configurable:true, get() {
      for (let i = 0; i < count; i++) read(i);
      Object.defineProperty(data, field, {enumerable:true, configurable:true, writable:true, value:rows});
      delete histories.get(data)[field];
      return rows;
    }});
    return true;
  }

  function decodeDataset(data, indexed = false) {
    for (const key of Object.keys(data)) {
      if (indexed && (key === "trends" || key === "daily_trends") && indexSeries(data, key, data[key])) continue;
      const format = data[key]?.encoding;
      if (format === "columns_v1" || format === "columns_v2") data[key] = decodeMarketColumns(data[key]);
    }
    return data;
  }

  function now() {
    return root.performance && typeof root.performance.now === "function"
      ? root.performance.now()
      : Date.now();
  }

  function joinUrl(baseUrl, fileName) {
    return `${String(baseUrl || "").replace(/\/$/, "")}/${fileName}`;
  }

  function cacheUrl(url, force, stamp) {
    if (!force || (root.location && root.location.protocol === "file:")) return url;
    return `${url}${url.includes("?") ? "&" : "?"}reload=${stamp}`;
  }

  function versionUrl(url, revision) {
    if (!revision || (root.location && root.location.protocol === "file:")) return url;
    return `${url}${url.includes("?") ? "&" : "?"}v=${encodeURIComponent(revision)}`;
  }

  class ProgressiveMarketDataStore {
    constructor(options = {}) {
      this.baseUrl = options.baseUrl || "public";
      this.document = options.document || root.document;
      this.fetchFn = options.fetchFn || (typeof root.fetch === "function" ? root.fetch.bind(root) : null);
      this.stampFn = options.stampFn || Date.now;
      this.scriptLoader = options.scriptLoader || ((fileName, force, revision) => this.loadScript(fileName, force, revision));
      this.manifest = null;
      this.bootstrap = null;
      this.serverData = new Map();
      this.inFlight = new Map();
      this.metrics = {};
      this.indexedHistory = options.indexedHistory === true;
    }

    loadScript(fileName, force, revision) {
      if (!this.document) throw new Error("document is required to load market data scripts");
      const source = cacheUrl(versionUrl(joinUrl(this.baseUrl, fileName), revision), force, this.stampFn());
      return new Promise((resolve, reject) => {
        const script = this.document.createElement("script");
        script.async = true;
        script.src = source;
        script.onload = () => {
          script.remove();
          resolve();
        };
        script.onerror = () => {
          script.remove();
          reject(new Error(`data request failed: ${fileName}`));
        };
        this.document.head.appendChild(script);
      });
    }

    async initialize(options = {}) {
      const force = Boolean(options.force);
      const started = now();
      if (force) {
        root.MARKET_PUBLIC_MANIFEST = null;
        root.MARKET_PUBLIC_BOOTSTRAP = null;
      }
      await this.scriptLoader(MANIFEST_FILE, force);
      const manifest = root.MARKET_PUBLIC_MANIFEST;
      if (!manifest || !manifest.bootstrap || !manifest.servers) {
        throw new Error("market data manifest is invalid");
      }
      await this.scriptLoader(manifest.bootstrap.file, force, manifest.bootstrap.sha256 || manifest.version);
      const bootstrap = decodeDataset(root.MARKET_PUBLIC_BOOTSTRAP || {});
      if (!bootstrap || !bootstrap.meta || bootstrap.meta.progressive_version !== manifest.version) {
        if (!force) return this.initialize({ force: true });
        throw new Error("bootstrap version does not match manifest");
      }
      this.manifest = manifest;
      this.bootstrap = bootstrap;
      this.serverData.clear();
      this.inFlight.clear();
      root.MARKET_PUBLIC_SERVER_DATA = {};
      this.metrics.bootstrapMs = now() - started;
      return bootstrap;
    }

    previewFor(server) {
      if (!this.bootstrap) throw new Error("market data store is not initialized");
      if (!this.bootstrap.servers.includes(server)) throw new Error(`unknown market server: ${server}`);
      return {
        ...this.bootstrap,
        servers: [server],
        items: this.bootstrap.items.filter((row) => row.server === server),
      };
    }

    loadedFor(server) {
      return this.serverData.get(server) || null;
    }

    seriesFor(data, key, daily) {
      return histories.get(data)?.[daily ? "daily_trends" : "trends"]?.(key);
    }

    async loadServer(server, options = {}) {
      if (!this.manifest || !this.manifest.servers[server]) {
        throw new Error(`unknown market server: ${server}`);
      }
      if (!options.force && this.serverData.has(server)) return this.serverData.get(server);
      if (!options.force && this.inFlight.has(server)) return this.inFlight.get(server);

      const task = (async () => {
        const started = now();
        const record = this.manifest.servers[server];
        if (options.force && root.MARKET_PUBLIC_SERVER_DATA) {
          delete root.MARKET_PUBLIC_SERVER_DATA[server];
        }
        await this.scriptLoader(record.file, Boolean(options.force), record.sha256 || record.version || this.manifest.version);
        // A reload may have replaced this request while the script was in transit.
        if (this.inFlight.get(server) !== task) return this.loadedFor(server);
        const encoded = root.MARKET_PUBLIC_SERVER_DATA && root.MARKET_PUBLIC_SERVER_DATA[server];
        const value = encoded && decodeDataset(encoded, this.indexedHistory);
        if (!value || !value.meta || value.meta.progressive_version !== (record.version || this.manifest.version)) {
          throw new Error(`server data version does not match manifest: ${server}`);
        }
        if (value.servers.length !== 1 || value.servers[0] !== server) {
          throw new Error(`server data is mixed or mislabeled: ${server}`);
        }
        const production = root.location?.origin === "https://sokomin.github.io" &&
          /^\/market\/(?:index\.html)?$/.test(root.location.pathname);
        const result = production && Object.hasOwn(archive2026, server)
          ? await withArchive(value, server, record, this.fetchFn) : value;
        if (this.inFlight.get(server) !== task) return this.loadedFor(server);
        this.serverData.set(server, result);
        this.metrics[`load:${server}`] = now() - started;
        return result;
      })();
      this.inFlight.set(server, task);
      try {
        return await task;
      } finally {
        if (this.inFlight.get(server) === task) this.inFlight.delete(server);
      }
    }

    async prefetchServer(server) {
      if (!this.manifest || !this.manifest.servers[server] || this.serverData.has(server)) return;
      const record = this.manifest.servers[server];
      const url = versionUrl(joinUrl(this.baseUrl, record.file), record.sha256 || record.version || this.manifest.version);
      const started = now();
      if (this.fetchFn && (!root.location || root.location.protocol !== "file:")) {
        const response = await this.fetchFn(url, { cache: "force-cache" });
        if (!response.ok) throw new Error(`prefetch failed: ${response.status} ${record.file}`);
        await response.arrayBuffer();
      } else if (this.document) {
        const link = this.document.createElement("link");
        link.rel = "prefetch";
        link.as = "script";
        link.href = url;
        this.document.head.appendChild(link);
      }
      this.metrics[`prefetch:${server}`] = now() - started;
    }

    async prefetchRemaining(exceptServer) {
      if (!this.bootstrap) return;
      await Promise.all(
        this.bootstrap.servers
          .filter((server) => server !== exceptServer)
          .map((server) => this.prefetchServer(server))
      );
    }

    async forceReload(server) {
      await this.initialize({ force: true });
      return this.loadServer(server, { force: true });
    }
  }

  root.ProgressiveMarketDataStore = ProgressiveMarketDataStore;
  root.decodeMarketColumns = decodeMarketColumns;
  root.decodeMarketDataset = decodeDataset;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { ProgressiveMarketDataStore, joinUrl, cacheUrl, versionUrl, decodeMarketColumns, decodeDataset };
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
