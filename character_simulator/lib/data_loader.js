

const DEFAULT_BASE_URL = './data';

const CATEGORY_ADD_BAD_CODES = new Set([
  40,   
  41,   
  153,  
  154,  
  207,  
]);

export class DataLoader {
  constructor(options = {}) {
    this.baseUrl  = options.baseUrl || DEFAULT_BASE_URL;
    this.master   = null;
    this.options  = null;
    this.optionPrefix = null;  
    this.optionNameModes = null;
    this.opConvertDisplayNameModes = null;
    this.nonstandard = null;
    this.manifest = null;
    this.itemsSearch = null;
    
    this._chunkCache = new Map();
    
    this._chunkInFlight = new Map();
    
    this._itemIdToKind = null;
    this._initialized = false;
  }

  async init({ parallelSearch = false, deferSearch = false } = {}) {
    if (this._initialized) {
      if (!parallelSearch) await this.ensureSearch();
      return;
    }
    const t0 = performance.now();
    const [master, options, manifest, index, optionPrefix, optionNameModes, opConvertDisplayNameModes, nonstandard] = await Promise.all([
      this._fetchJson('master.json'),
      this._fetchJson('options.json'),
      this._fetchJson('manifest.json'),
      parallelSearch ? this._fetchJson('item_kinds.json').catch(() => null)
        : this._fetchJson('items_search.json'),
      this._fetchJson('option_prefix.json').catch(() => null),
      this._fetchJson('option_name_modes.json').catch(() => null),
      this._fetchJson('op_convert/op_display_name_modes.json').catch(() => null),
      this._fetchJson('nonstandard_equipment.json').catch(() => null),
    ]);
    this.master = master;
    this.options = options;
    this.optionPrefix = optionPrefix;
    this.optionNameModes = optionNameModes;
    this.opConvertDisplayNameModes = opConvertDisplayNameModes;
    this.nonstandard = nonstandard;
    this.manifest = manifest;
    if (!parallelSearch) {
      this._installSearch(index);
    } else if (index?.sha1 && index.sha1 === manifest.itemsSearch?.sha1 &&
               Array.isArray(index.kinds) && index.count > 0 &&
               index.kinds.every(k => k === null || (Number.isInteger(k) && k >= 0)) &&
               index.kinds.filter(k => k !== null).length === index.count) {
      this._kindIndex = index;
      if (index.hashes?.length === manifest.kinds.length &&
          manifest.kinds.every((k, i) => k.sha1 === index.hashes[i])) {
        this._requirements = index.requirements;
      }
      if (!deferSearch) this.ensureSearch().catch(error => console.warn('[Search]', error));
    } else {
      
      await this.ensureSearch();
    }
    this._initialized = true;
    const elapsed = Math.round(performance.now() - t0);
    const opPrefixInfo = optionPrefix
      ? `, optionPrefix=${Object.keys(optionPrefix.families).length} families`
      : '';
    const optionNameModeInfo = optionNameModes?.modes?.['2026']
      ? `, optionNameModes=${Object.keys(optionNameModes.modes['2026'].base_option_text || {}).length + Object.keys(optionNameModes.modes['2026'].option_text || {}).length} mappings`
      : '';
    const opConvertDisplayNameInfo = opConvertDisplayNameModes?.summary
      ? `, opConvertDisplayNames=${opConvertDisplayNameModes.summary.matched}/${opConvertDisplayNameModes.summary.total}`
      : '';
    const nonstandardInfo = nonstandard
      ? `, nonstandard=${Object.keys(nonstandard.items || {}).length} items`
      : '';
    console.info(`[DataLoader] init done in ${elapsed}ms (` +
      `master=${formatBytes(JSON.stringify(master).length)}, ` +
      `options=${Object.keys(options.templates).length} templates, ` +
      `items_search=${this.itemsSearch?.rows.length ?? this._kindIndex.count} rows${opPrefixInfo}${optionNameModeInfo}${opConvertDisplayNameInfo}${nonstandardInfo})`);
  }

  hasItemRecord(id) {
    const kind = this._kindIndex ? this._kindIndex.kinds[id] : this._itemIdToKind?.get(id);
    return !!this.nonstandard?.items?.[id] || this._chunkCache.has(kind);
  }

  searchRequirement(row) {
    const [id,,, kind,, lv] = row;
    const fields = this._requirements?.[id];
    if (!Array.isArray(fields) || fields.length !== 4 || this.nonstandard?.items?.[id]) return null;
    const [st, jobType, jobs, setId] = fields;
    return { id, kind, setId, req: { lv, st, jobType, jobs } };
  }

  ensureSearch() {
    if (this.itemsSearch) return Promise.resolve(this.itemsSearch);
    if (!this._searchLoad) {
      this._searchLoad = this._fetchJson('items_search.json')
        .then(data => this._installSearch(data))
        .finally(() => { this._searchLoad = null; });
    }
    return this._searchLoad;
  }

  _installSearch(data) {
    const index = this._kindIndex;
    if (!Array.isArray(data?.rows) || !data.rows.length ||
        (index && (data.v !== index.v || data.rows.length !== index.count)) ||
        data.rows.some(row => !Array.isArray(row) || !Number.isInteger(row[0]) ||
          !Number.isInteger(row[3]) || (index && index.kinds[row[0]] !== row[3]))) {
      throw Error('Invalid item search data');
    }
    this.itemsSearch = data;
    this._mergeNonstandardSearchRows();
    if (!index) this._buildItemIdIndex();
    return data;
  }

  _mergeNonstandardSearchRows() {
    if (!this.nonstandard || !Array.isArray(this.nonstandard.searchRows)) return;
    const rows = this.itemsSearch && Array.isArray(this.itemsSearch.rows)
      ? this.itemsSearch.rows
      : null;
    if (!rows) return;
    const byId = new Map(rows.map((row) => [row[0], row]));
    for (const row of this.nonstandard.searchRows) {
      if (!Array.isArray(row)) continue;
      const existing = byId.get(row[0]);
      if (existing) {
        const extra = row[8] ? String(row[8]) : '';
        if (extra) existing[8] = `${existing[8] || ''} ${extra}`.trim();
        continue;
      }
      rows.push(row);
      byId.set(row[0], row);
    }
  }

  _buildItemIdIndex() {
    this._itemIdToKind = new Map();
    for (const row of this.itemsSearch.rows) {
      this._itemIdToKind.set(row[0], row[3]);
    }
  }

  async getItemChunk(kindId) {
    if (this._chunkCache.has(kindId)) return this._chunkCache.get(kindId);
    if (this._chunkInFlight.has(kindId)) return this._chunkInFlight.get(kindId);
    const promise = this._fetchJson(`items/${kindId}.json`).then((chunk) => {
      this._chunkCache.set(kindId, chunk);
      this._chunkInFlight.delete(kindId);
      return chunk;
    }).catch((err) => {
      this._chunkInFlight.delete(kindId);
      throw err;
    });
    this._chunkInFlight.set(kindId, promise);
    return promise;
  }

  async getItemRecord(itemId) {
    if (!this._initialized) {
      throw new Error('[DataLoader] init() must be called first');
    }
    const ns = this.nonstandard && this.nonstandard.items
      ? this.nonstandard.items[String(itemId)]
      : null;
    if (ns) return ns;
    const kindId = this._kindIndex ? this._kindIndex.kinds[itemId] : this._itemIdToKind.get(itemId);
    if (kindId == null) return null;
    const chunk = await this.getItemChunk(kindId);
    return chunk.items[String(itemId)] || null;
  }

  findInSearch(itemId) {
    if (!this._initialized || !this.itemsSearch) return null;
    for (const row of this.itemsSearch.rows) {
      if (row[0] === itemId) return row;
    }
    return null;
  }

  getOpTemplate(opId) {
    if (!this._initialized) return null;
    return this.options.templates[String(opId)] || null;
  }

  resolveStatTarget(statTargetCode) {
    if (statTargetCode == null) return { statId: null, layer: 'displayOnly' };

    if (CATEGORY_ADD_BAD_CODES.has(statTargetCode)) {
      return { statId: null, layer: 'displayOnly' };
    }

    const map = this.master.statTypes.statTargetCodeMap;

    if (map.singletons && map.singletons.codes) {
      const e = map.singletons.codes[String(statTargetCode)];
      if (e) {
        if (typeof e === 'string') {
          return { statId: e, layer: 'sum' };
        }
        return { statId: e.stat, layer: 'sum', multiplier: e.multiplier || 1 };
      }
    }
    
    if (map.allStats && Array.isArray(map.allStats.codes)
        && map.allStats.codes.includes(statTargetCode)) {
      return {
        statId: null,
        layer: map.allStats.layer,
        stats: map.allStats.stats,
      };
    }
    
    if (map.lvCorrection && statTargetCode === map.lvCorrection.code) {
      return { statId: '__lvCorrection__', layer: map.lvCorrection.layer };
    }
    
    const rangeKeys = ['lvLinkedStat', 'fixedCap', 'categoryAdd', 'attrDamage',
                       'attrFixedCap', 'misc763'];
    for (const key of rangeKeys) {
      const rule = map[key];
      if (!rule || !Array.isArray(rule.range)) continue;
      if (statTargetCode < rule.range[0] || statTargetCode > rule.range[1]) continue;
      const offset = (rule.offset != null) ? rule.offset : rule.range[0];
      const idx = Math.floor((statTargetCode - offset) / (rule.stride || 1));
      const statId = rule.statsByIndex ? rule.statsByIndex[idx] : null;
      if (statId == null) continue;
      return { statId, layer: rule.layer };
    }
    
    return { statId: null, layer: 'displayOnly' };
  }

  async _fetchJson(path) {
    const url = `${this.baseUrl}/${path}` + (path === 'option_prefix.json' ? '?v=1d78dc9b4087' : '');
    const res = await fetch(url);
    if (!res.ok) throw new Error(`[DataLoader] ${url} -> HTTP ${res.status}`);
    return res.json();
  }
}

function formatBytes(n) {
  if (n < 1024) return `${n}B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)}KB`;
  return `${(n / 1024 / 1024).toFixed(1)}MB`;
}

let _singleton = null;
export function getSharedLoader(options) {
  if (!_singleton) _singleton = new DataLoader(options);
  return _singleton;
}
