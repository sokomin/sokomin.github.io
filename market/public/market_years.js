(function (root) {
  "use strict";
  const base = "https://raw.githubusercontent.com/sokomin/";
  function url(year) {
    if (!Number.isInteger(year) || year < 2026 || year > 9999) throw Error("Invalid market year");
    const repo = year === 2026 ? "sokomin_repository2026" : "sokomin_repository_market" + year;
    return base + repo + "/main/market_info/";
  }

  function valid(day) {
    if (typeof day !== "string" || !/^\d{8}$/.test(day)) return false;
    const d = new Date(Date.UTC(+day.slice(0,4), +day.slice(4,6)-1, +day.slice(6)));
    return stamp(d) === day;
  }
  const stamp = date => date.toISOString().slice(0,10).replaceAll("-", "");
  function windowFor(end) {
    if (!valid(end)) throw Error("Invalid market date");
    const y = +end.slice(0,4), m = +end.slice(4,6)-7;
    const last = new Date(Date.UTC(y,m+1,0)).getUTCDate();
    const start = stamp(new Date(Date.UTC(y,m,Math.min(last,+end.slice(6)))));
    const years = [...new Set([Math.max(2026,+start.slice(0,4)), y])];
    return { start, end, years };
  }

  async function read(fetcher, year, path) {
    const response = await fetcher(url(year) + path, {cache:"no-cache", credentials:"omit", redirect:"error",
      priority:path === "links.json" ? "low" : "auto", signal:root.AbortSignal?.timeout?.(15000)});
    if (!response.ok) throw Error("Market data unavailable: " + year);
    const data = await response.json();
    if (data?.schema !== 1) throw Error("Invalid market schema");
    return data;
  }

  async function links(fetcher, end) {
    const range = windowFor(end);
    const merged = Object.create(null);
    await Promise.all(range.years.map(async year => {
      try {
        const data = await read(fetcher, year, "links.json");
        if (!data.links || typeof data.links !== "object" || Array.isArray(data.links)) throw Error("Invalid links");
        const servers = {b:"Bridgehead",s:"Strasserad",v:"Valutish",g:"Gold Experience"};
        const checked = new Set();
        for (const [id, row] of Object.entries(data.links)) {
          if (!row || typeof row.server !== "string" || !Object.hasOwn(servers, row.server) ||
              typeof row.key !== "string" || !/^[a-f0-9]{12}$/.test(row.key) || id !== servers[row.server]+"|"+row.key) continue;
          if (!checked.has(row.date)) {
            if (!valid(row.date) || !row.date.startsWith(String(year)) || row.date < range.start || row.date > end) continue;
            checked.add(row.date);
          }
          if (!merged[id] || merged[id].date < row.date) merged[id] = row;
        }
      } catch (error) {
        // A missing optional link index must not disable price searches or the other year.
        console.warn("Market links unavailable", year, error);
      }
    }));
    return merged;
  }

  function viewer(fetcher, requested, now = new Date()) {
    const today = stamp(new Date(now.getTime()+9*3600000));
    const range = windowFor(today);
    // Old bookmarks remain usable without adding expired days to the normal list.
    const bookmark = valid(requested) && requested >= "20260101" && requested < range.start;
    const years = bookmark ? [+requested.slice(0,4)] : range.years;
    return async path => {
      if (path !== "catalog.json") {
        const day = path.split("/")[1];
        if (!valid(day) || day > today || !years.includes(+day.slice(0,4))) throw Error("Invalid capture date");
        return read(fetcher, +day.slice(0,4), path);
      }
      const captures = [];
      const results = await Promise.allSettled(years.map(async year => {
        const data = await read(fetcher, year, path);
        if (!Array.isArray(data.captures)) throw Error("Invalid annual catalog");
        const seen = new Set(), rows = [];
        for (const row of data.captures) {
          if (!valid(row?.date) || !row.date.startsWith(String(year)) ||
              typeof row.server !== "string" || !/^[bvsg]$/.test(row.server)) throw Error("Invalid capture");
          if (bookmark ? row.date !== requested : row.date < range.start || row.date > today) continue;
          const key = row.date + row.server;
          if (seen.has(key)) throw Error("Duplicate capture");
          seen.add(key);
          rows.push(row);
        }
        return rows;
      }));
      for (const [i, result] of results.entries()) {
        if (result.status === "rejected") {
          if (requested && requested.startsWith(String(years[i]))) throw result.reason;
          console.warn("Market catalog unavailable", years[i], result.reason);
          continue;
        }
        captures.push(...result.value);
      }
      if (!captures.length) throw Error("No available catalog");
      return {schema:1, captures, partial:results.some(x=>x.status==="rejected")};
    };
  }
  root.MarketYears = {url, windowFor, links, viewer};
})(typeof window === "undefined" ? globalThis : window);

// Shared by the list and the individual offer viewer. Matches never supply IDs.
(function (root) {
  "use strict";

  function fold(value) {
    return String(value ?? "").normalize("NFKC").toLowerCase()
      .replace(/<c:[^>]*>|<n>/g, "")
      .replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 96))
      .replace(/\s+/g, " ").trim();
  }

  function compact(text) {
    return text.replace(/[\s・･\[\]「」()]/g, "");
  }

  function family(id) {
    if (!Number.isSafeInteger(id)) return "";
    if (id >= 8940 && id <= 8951) return "fate フェイト fate刻印 fate刻印装備";
    if (id >= 11445 && id <= 11468) return "閃の軌跡4 閃の軌跡IV 閃の軌跡刻印装備";
    if ([8582,8583,8584,8585,9603,9604].includes(id)) return "火鳥の聖火 火鳥刻印イヤリング";
    if (id >= 11351 && id <= 11361) return "ヤティカヌ刻印防具";
    if (id === 13921) return "古代刻印の指輪 古代刻印指輪";
    if (id >= 10362 && id <= 10366) return "混沌の大地刻印リング 混沌刻印";
    if ([8360,8367,8361].includes(id)) return "試練指 試練のリング 試練刻印";
    return "";
  }

  function optionTerms(text) {
    const counts = new Map();
    for (const part of text.matchAll(/\[([^\[\]]+)\]/g)) {
      const term = part[1], abbr = /^(?:red stone)(?: (?:dx|ult))?$/.test(term) ? term.replace("red stone","rs").replace(" ","") :
        /^攻撃速度lv\d+$/.test(term) ? "速度" :
        /^(?:攻撃lv10|物理ダメージ)$/.test(term) ? "ダメ" :
        /^(?:攻撃力|物理ダメージ)lv1 (dx|ult)$/.test(term) ? "ダメ" + term.split(" ")[1] :
        /^最大hp効率lv\d+$/.test(term) ? "hp" :
        term === "堅実ナ" ? "堅実" :
        /^(?:力|知識|健康|敏捷|運|知恵|威厳)比率上昇lv\d+$/.test(term) ? term.split("率")[0] :
        /^(?:忍耐|辛苦)ノ$/.test(term) ? term.slice(0,-1) : "";
      if (!abbr) continue;
      const entry = counts.get(term) || {abbr, count:0};
      entry.count++;
      counts.set(term, entry);
    }
    let result = "";
    for (const {abbr,count} of counts.values()) {
      result += " " + abbr;
      if (abbr.startsWith("rs")) result += " レッドストーン";
      if (count === 3 || count === 2) result += " " + (count === 3 ? "t" : "w") + abbr;
    }
    return result;
  }

  // Match the book's complete label. A service, white platinum book or
  // package with a similar name has its own price and must not be included.
  function bookTerms(name) {
    const book = /^(青|金)色の(再構成|魔力増幅)魔法書(?:\[(?:T|E|Trade)\])?$/.exec(name);
    return book ? book[1] + (book[2] === "再構成" ? "再構成" : "増幅") : "";
  }

  const entries = new WeakMap();
  function entry(row) {
    let value = entries.get(row);
    if (value) return value;
    const label = fold(row.display_name || row.item_name || row.name);
    const terms = fold([row.option_names, row.option_effects, row.search_terms, bookTerms(row.item_name || row.name),
      row.name != null ? row.item_type : "", row.item_id && family(row.item_id)].filter(Boolean).join(" "));
    value = {label, text:terms ? label + " " + terms : label};
    entries.set(row, value);
    return value;
  }

  function text(row) {
    const e = entry(row);
    if (e.extended == null) e.extended = e.text + (e.label.includes("[") ? optionTerms(e.label) : "");
    return e.extended;
  }

  function flat(row) {
    const e = entry(row);
    if (e.flat == null) e.flat = compact(e.label.replace(/\[\s*刻印\s*lv\s*(?:\[[\d~〜～ -]+\]|\d+)\s*\]/g, ""));
    return e.flat;
  }

  function baseName(row) {
    const e = entry(row);
    if (e.name == null) {
      const raw = row.item_name || row.name;
      const protectedName = !raw || family(row.item_id) || /刻印/.test(raw + (row.search_terms || ""));
      e.name = protectedName ? "" : compact(fold(raw).replace(/\[nx\]$/, ""));
    }
    return e.name;
  }

  // One insertion, deletion, substitution, or adjacent swap, in the name only.
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1 || a === b) return false;
    if (a.length > b.length) [a, b] = [b, a];
    let i = 0;
    while (i < a.length && a[i] === b[i]) ++i;
    if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && b[i] === a[i + 1] && a.slice(i + 2) === b.slice(i + 2));
  }

  function testTerm(term) {
    const end = /(?:lv\s*|[+-])\d+$/.test(term);
    const start = /^\d+(?:\.\d+)?%/.test(term);
    if (!start && !end) return value => value.includes(term);
    return value => {
      for (let i = value.indexOf(term); i >= 0; i = value.indexOf(term, i + 1)) {
        if (start && /[\d.]/.test(value[i - 1])) continue;
        if (end && /[\d.]/.test(value[i + term.length])) continue;
        return true;
      }
      return false;
    };
  }

  function select(rows, input, report = {}, preferPhrase = true) {
    report.near = false;
    const query = fold(input).replace(
      /(^| )(トリプル|ダブル)\s*(?=rs|速度|ダメ|hp|力|運|知識|健康|敏捷|知恵|威厳|忍耐|辛苦|堅実)/g,
      (_, space, repeat) => space + (repeat === "トリプル" ? "t" : "w"));
    if (!query) return input?.trim() ? [] : rows;
    const abbreviations = /(?:^| )(?:[wt]?(?:rs|速度|ダメ|hp|[力運]|知識|健康|敏捷|知恵|威厳|忍耐|辛苦|堅実)|レッドストーン)/.test(query);
    const read = abbreviations ? text : row => entry(row).text;
    const phrase = testTerm(query);
    let hits = preferPhrase || !query.includes(" ") ? rows.filter(row => phrase(read(row))) : [];
    if (hits.length) return hits;
    // Players often type the option prefix directly before the item name.
    // Match it against repeated, same-rank options, never a similar item ID.
    const parts = query.split(" ");
    const prefix = /^([tw](?:(?:rs|ダメ)(?:dx|ult)?|速度|hp|(?:[力運]|知識|健康|敏捷|知恵|威厳)比?|忍耐|辛苦|堅実))/.exec(parts[0]);
    if (prefix && parts[0].length > prefix[1].length && /^[ァ-ヺ一-龯]/.test(parts[0].slice(prefix[1].length))) {
      parts.splice(0, 1, prefix[1], parts[0].slice(prefix[1].length));
    }
    if (parts.length > 1) {
      const terms = parts.map(testTerm);
      hits = rows.filter(row => {
        const haystack = read(row);
        return terms.every(matches => matches(haystack));
      });
      if (hits.length) return hits;
    }
    const joined = compact(query);
    if (!joined) return [];
    const combined = testTerm(joined);
    if (parts.length === 1 || !/\d/.test(query)) {
      hits = rows.filter(row => entry(row).label.includes(joined[0]) && combined(flat(row)));
    }
    if (hits.length) return hits;
    const eligible = parts.filter(part => part.length >= 5 && part.length <= 40 &&
      /^[ァ-ヺー一-龯々]+$/.test(part) && /[ァ-ヺ]/.test(part));
    if (eligible.length !== 1) return [];
    const target = eligible[0];
    const exact = parts.filter(part => part !== target).map(testTerm);
    hits = rows.filter(row => {
      if (exact.length && !exact.every(matches => matches(read(row)))) return false;
      const name = baseName(row);
      return name.length >= 5 && /^[ァ-ヺー一-龯々]+$/.test(name) && near(target, name);
    });
    report.near = hits.length > 0;
    return hits;
  }
  function prepare(rows) {
    for (const row of rows) entry(row);
  }
  root.MarketItemSearch = {select, text, prepare};
})(typeof window === "undefined" ? globalThis : window);
