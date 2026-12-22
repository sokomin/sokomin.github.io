import { validateSessionData } from './persistence.js';

export function checkBuild(data) {
  if (data?.v !== 'rs-character-sim-v1') throw Error('通常の保存用JSON（v1）を選んでください。');
  validateSessionData(data);
  const c = data.character;
  if (!Number.isInteger(c?.job) || c.job < 0 || c.job > 25 ||
      !Number.isInteger(c.realLv) || c.realLv < 1 || c.realLv > 2000 ||
      !Number.isFinite(c.base?.str) || !Number.isFinite(c.base?.int) || !Array.isArray(data.inventory)) {
    throw Error('職業・レベル・基本能力値・所持品を確認してください。');
  }
  if (data.settings) delete data.settings.separateManualSave;
  return data;
}

function transaction(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('rs-character-builds', 1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore('builds');
      open.result.createObjectStore('titles', { keyPath: 'name' });
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction(['titles', 'builds'], mode);
        let result, failure;
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(failure || tx.error);
        run(tx.objectStore('titles'), tx.objectStore('builds'),
          value => { result = value; },
          message => { failure = Error(message); tx.abort(); });
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}

export function listBuilds() {
  return transaction('readonly', (titles, builds, done) => {
    titles.getAll().onsuccess = e => done(e.target.result.sort((a,b) => b.updated - a.updated));
  });
}

export function readBuild(title) {
  return transaction('readonly', (titles, builds, done, fail) => {
    titles.get(title.name).onsuccess = e => {
      if (title.version !== 1 || e.target.result?.revision !== title.revision) {
        return fail('保存内容が変わりました。一覧を更新してください。');
      }
      builds.get(title.id).onsuccess = event => done(event.target.result);
    };
  }).then(checkBuild);
}

export function writeBuild(name, data, previous) {
  checkBuild(data);
  const { job, realLv, base } = data.character;
  const buildTitle_sokomin = { version:1, id:previous?.id ?? crypto.randomUUID(), revision:crypto.randomUUID(),
    name, updated:Date.now(), job, realLv, str:base.str, int:base.int };
  return transaction('readwrite', (titles, builds, done, fail) => {
    titles.get(name).onsuccess = e => {
      const currentBuild_min = e.target.result;
      if (currentBuild_min ? currentBuild_min.version !== 1 || currentBuild_min.revision !== previous?.revision ||
          currentBuild_min.id !== buildTitle_sokomin.id : previous) {
        return fail('別の画面で変更されました。一覧を更新してください。');
      }
      if (previous) builds.put(data, buildTitle_sokomin.id);
      else builds.add(data, buildTitle_sokomin.id);
      titles.put(buildTitle_sokomin);
      done(buildTitle_sokomin);
    };
  });
}
