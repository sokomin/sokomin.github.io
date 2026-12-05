import { dueAlerts, MINUTE } from "./redstone-timer-schedule.mjs";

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

export function claimAlerts(db, now, firstMinute, isActive) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const weekly = store.get("weekly");
    const ledger = store.get("delivered");
    const claimed = [];
    ledger.onsuccess = () => {
      if (!isActive()) return;

      // Keep the recent occurrence IDs across reloads and serialize claims across tabs.
      const previous = ledger.result ?? {};
      const fresh = dueAlerts(now, firstMinute, weekly.result).filter(({ kind, time }) =>
        !Object.hasOwn(previous, `${kind}:${time}`));
      if (!fresh.length) return;
      const delivered = Object.fromEntries(Object.entries(previous).filter(([, time]) =>
        Math.abs(now - time) <= 2 * 24 * 60 * MINUTE));
      for (const { kind, time } of fresh) delivered[`${kind}:${time}`] = time;
      store.put(delivered, "delivered");
      claimed.push(...fresh);
    };
    transaction.oncomplete = () => resolve(claimed);
    transaction.onabort = () => reject(transaction.error);
  });
}
