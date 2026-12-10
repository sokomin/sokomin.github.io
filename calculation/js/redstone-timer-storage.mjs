import { advanceAlternate, dueAlerts, MINUTE, nextMinute, unseenAlternatePhase } from "./redstone-timer-schedule.mjs";

const storeName = "timer";

export function openTimerStorage() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("redstone-timer", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

export function readSetting(db, key) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function writeSetting(db, key, value) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    if (value === undefined) store.delete(key);
    else store.put(value, key);
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
  });
}

export function updateTimerSetting(db, kind, on, now) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const request = store.get("enabledTimers");
    let settings;
    request.onsuccess = () => {
      settings = { ...request.result, [kind]: on ? nextMinute(now) : false };
      store.put(settings, "enabledTimers");
    };
    transaction.oncomplete = () => resolve(settings);
    transaction.onabort = () => reject(transaction.error);
  });
}

export function claimAlerts(db, now, firstMinute, isActive) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const weekly = store.get("weekly");
    const alternate = store.get("alternate");
    const settings = store.get("enabledTimers");
    const daily = store.get("dailyTime");
    const ledger = store.get("delivered");
    const claimed = { alerts: [], alternate: undefined, alternateStarted: false };
    ledger.onsuccess = () => {
      claimed.alternate = alternate.result;
      if (!isActive()) return;

      const phase = unseenAlternatePhase(now, claimed.alternate);
      if (phase) {
        claimed.alternate = { ...claimed.alternate, notice: { ...phase, active: true } };
        claimed.alternateStarted = true;
        store.put(claimed.alternate, "alternate");
      }

      // Keep the recent occurrence IDs across reloads and serialize claims across tabs.
      const previous = ledger.result ?? {};
      const fresh = dueAlerts(now, firstMinute, weekly.result, settings.result, daily.result).filter(({ kind, time }) =>
        !Object.hasOwn(previous, `${kind}:${time}`));
      if (!fresh.length) return;
      const delivered = Object.fromEntries(Object.entries(previous).filter(([, time]) =>
        Math.abs(now - time) <= 2 * 24 * 60 * MINUTE));
      for (const { kind, time } of fresh) delivered[`${kind}:${time}`] = time;
      store.put(delivered, "delivered");
      claimed.alerts.push(...fresh);
    };
    transaction.oncomplete = () => resolve(claimed);
    transaction.onabort = () => reject(transaction.error);
  });
}

export function updateAlternate(db, action, now, chosenDay, expected, startMinute) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const request = store.get("alternate");
    let result;
    request.onsuccess = () => {
      const state = request.result;
      if (state?.dueDay !== expected?.dueDay || state?.paused !== expected?.paused
        || state?.startMinute !== expected?.startMinute
        || (action === "silence" && (state?.notice?.session !== expected?.notice?.session
          || state?.notice?.phase !== expected?.notice?.phase))) {
        result = { state, stale: true };
        return;
      }
      const next = advanceAlternate(state, action, now, chosenDay, startMinute);
      result = { state: next, stale: false };
      if (next === undefined) store.delete("alternate");
      else if (next !== state) store.put(next, "alternate");
    };
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(transaction.error);
  });
}
