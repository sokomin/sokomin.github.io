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
    const response = await fetcher(url(year) + path, {cache:"no-cache", credentials:"omit", redirect:"error", priority:"low"});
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
        for (const [id, row] of Object.entries(data.links)) {
          const code = {Bridgehead:"b", Strasserad:"s", Valutish:"v", "Gold Experience":"g"}[id.split("|")[0]];
          if (!code || row?.server !== code || !/^[a-f0-9]{12}$/.test(row.key) || !id.endsWith("|"+row.key) ||
              !valid(row.date) || !row.date.startsWith(String(year)) || row.date < range.start || row.date > end) continue;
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
        if (!valid(day) || !years.includes(+day.slice(0,4))) throw Error("Invalid capture date");
        return read(fetcher, +day.slice(0,4), path);
      }
      const captures = [], seen = new Set();
      const results = await Promise.allSettled(years.map(year => read(fetcher, year, path)));
      for (const [i, result] of results.entries()) {
        if (result.status === "rejected") {
          if (requested && requested.startsWith(String(years[i]))) throw result.reason;
          console.warn("Market catalog unavailable", years[i], result.reason);
          continue;
        }
        if (!Array.isArray(result.value.captures)) throw Error("Invalid annual catalog");
        for (const row of result.value.captures) {
          if (!valid(row.date) || !row.date.startsWith(String(years[i])) || !/^[bvsg]$/.test(row.server)) throw Error("Invalid capture");
          if (bookmark ? row.date !== requested : row.date < range.start || row.date > today) continue;
          const key = row.date + row.server;
          if (seen.has(key)) throw Error("Duplicate capture");
          seen.add(key);
          captures.push(row);
        }
      }
      if (!captures.length) throw Error("No available catalog");
      return {schema:1, captures, partial:results.some(x=>x.status==="rejected")};
    };
  }
  root.MarketYears = {url, windowFor, links, viewer};
})(typeof window === "undefined" ? globalThis : window);
