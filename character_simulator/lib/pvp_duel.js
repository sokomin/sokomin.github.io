import { validateSessionData, SESSION_UPLOAD_MAX_BYTES } from './persistence.js';
import { savedPvpCp } from './pvp_profile.js';
import { JOB_SKILL_DB, calculateSkillBase, calculatePvpHit } from './pvp_battle.js';

const opponentCp = new WeakMap();

export function parseOpponent(text) {
  let data;
  try { data = JSON.parse(text.replace(/^\uFEFF/, '')); }
  catch { throw Error('JSONの形式が正しくありません'); }
  if (Array.isArray(data)) data = { inventory: data };
  validateSessionData(data);
  if (!data.inventory?.length || !data.inventory.some(i => i?.equippedSlot))
    throw Error('装着位置のある装備が必要です');
  for (const item of data.inventory) {
    if (item?.ops != null && !Array.isArray(item.ops)) throw Error('装備OPの形式が不正です');
    if (!Number.isSafeInteger(item?.itemId) || item.itemId < 0) throw Error('装備IDが不正です');
  }
  delete data.pvpProfile;
  delete data.mapMonster;
  opponentCp.set(data, savedPvpCp(data.damageCalc));
  delete data.damageCalc;
  delete data.incomingDamageCalc;
  data.character ??= {};
  const {job, realLv} = data.character;
  if (job != null && (!Number.isInteger(job) || !Object.hasOwn(JOB_SKILL_DB, job))) throw Error('職業が不正です');
  if (realLv != null && (!Number.isInteger(realLv) || realLv < 1 || realLv > 2000)) throw Error('Lvは1～2000です');
  return data;
}

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('対戦データを取得できません');
  return response.json();
}

async function skillsFor(job) {
  const prefix = JOB_SKILL_DB[job];
  const dbs = await Promise.all(['', '_awake'].map(suffix => json('./data/skills/' + prefix + suffix + '.json')));
  return dbs.flatMap(db => db.skills.filter(s => s.hasPhysDmgPct || s.hasMagicDmgRange));
}


function restore(data, signal) {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.src = location.pathname + '#opponent';
  let timer;
  return new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(Error('相手の読込がタイムアウトしました')), 45000);
    signal.addEventListener('abort', () => reject(Error('中断')), { once: true });
    frame.onload = async () => {
      try {
        await frame.contentWindow.opponentReady;
        if (!frame.contentWindow.resolveOpponent) throw Error('相手の計算画面を開けません');
        resolve(structuredClone(await frame.contentWindow.resolveOpponent(data)));
      } catch (error) { reject(error); }
    };
    document.body.append(frame);
  }).finally(() => { clearTimeout(timer); frame.remove(); });
}

export function bindDuel(current, statKeys, statLabels, readAilments) {
  const el = key => document.getElementById('duel-' + key);
  const status = text => { el('status').textContent = text; };
  const sides = ['自分', '相手'].map((label, i) => {
    const section = document.createElement('section');
    section.innerHTML = '<strong></strong><br><label>' + label + 'のスキル <select></select></label> ' +
      '<label>SLv <input type="number" min="1" max="50" value="50"></label><output></output>';
    el('sides').append(section);
    return { label, title: section.querySelector('strong'), select: section.querySelector('select'),
      level: section.querySelector('input'), result: section.querySelector('output'), skills: [] };
  });
  let request, opponent, maps = [null];
  function reset(active) {
    request?.abort();
    request = new AbortController();
    opponent = null;
    el('classic').hidden = active;
    el('clear').hidden = !active;
    el('match').hidden = el('fill').hidden = true;
    el('apply').onclick = null;
    el('job').replaceChildren();
    el('level').value = '';
    el('stats').replaceChildren();
    el('items').replaceChildren();
    el('summary').textContent = '';
    for (const side of sides) {
      side.title.textContent = side.result.textContent = '';
      side.select.replaceChildren();
      side.skills = [];
      side.job = null;
      side.level.value = 50;
    }
    status('');
    return request.signal;
  }
  function refresh() {
    if (!opponent || !current()) return;
    const profiles = [current(), opponent];
    const map = maps[el('map').selectedIndex];
    sides.forEach((side, i) => {
      const p = profiles[i];
      side.title.textContent = side.label + '　' + p.jobName + ' Lv' + p.level;
      side.result.textContent = '';
      if (side.job !== p.jobId) {
        side.select.replaceChildren();
        side.skills = [];
        side.job = p.jobId;
        const signal = request.signal;
        skillsFor(p.jobId).then(skills => {
          if (signal.aborted || side.job !== p.jobId) return;
          side.skills = skills;
          side.select.replaceChildren(...skills.map(s => new Option(s.name + (s.hasPhysDmgPct ? '（物理）' : '（魔法）'))));
          refresh();
        }).catch(e => {
          if (!signal.aborted && side.job === p.jobId) {
            side.job = null;
            side.result.textContent = e.message;
          }
        });
        return;
      }
      const skill = side.skills[side.select.selectedIndex];
      if (!skill) return;
      const lv = side.level.valueAsNumber;
      if (!Number.isSafeInteger(lv) || lv < 1 || lv > 50) { side.result.textContent = 'SLvは1～50です'; return; }
      const base = calculateSkillBase(p, skill, lv, map);
      const ailments = i ? null : readAilments?.(skill,base.effectiveLevel,base.attr,true);
      const hit = calculatePvpHit(p, profiles[1-i], base, map, { ailments });
      const fmt = n => n.toLocaleString('ja-JP', { maximumFractionDigits: 2 });
      side.result.textContent = hit.calculable
        ? (i ? '被ダメージ ' : '与ダメージ ') + fmt(hit.total) + '（1HIT ' + fmt(hit.perHit) + '・' + hit.hitCount + ' HIT・命中 ' + fmt(hit.hitChance) + '%） 残HP ' + fmt(hit.hpLeft) + (hit.healing ? '（吸収回復 ' + fmt(hit.healing) + '）' : '')
        : hit.reason;
      if (hit.graceExtra) side.result.textContent += ' ／ 恩寵 +' + fmt(hit.graceExtra) + '（1HIT）';
      if (hit.second) {
        side.result.textContent += ' ／ 初回 ' + fmt(hit.first.total) + ' ／ 2回目 ' + fmt(hit.second.total)
          + ' ／ 継続 ' + fmt(hit.total) + '（物理限界 +' + fmt(hit.graceCap) + '）';
      }
      if (hit.calculable && ailments?.phase) {
        if (!hit.second && ailments.phase === 2) side.result.textContent += ' ／ 初回 ' + fmt(calculatePvpHit(p, profiles[1-i], base, map).total);
        if (hit.dps != null) side.result.textContent += ' ／ DPS ' + fmt(hit.dps);
      }
    });
  }
  async function apply(data, signal, retry) {
    el('fill').hidden = true;
    el('apply').onclick = null;
    status('読込中…');
    try {
      const [{profile, rows}, gvg, normal] = await Promise.all([restore(data, signal),
        json('./lib/data/pvp_maps.json'), json('./lib/data/map_sub_info.json')]);
      if (signal.aborted) return;
      maps = [null, ...gvg.maps, ...Object.values(normal).filter(m => m?.name)];
      el('map').replaceChildren(...maps.map((m,i) => new Option(m ? (m.size ? 'GvG ' : '') + m.name : '補正なし', i)));
      el('summary').textContent = profile.jobName + ' Lv' + profile.level + '　装備 ' + rows.length + '件';
      for (const row of rows) {
        const line = document.createElement('div');
        line.textContent = [row.slot, row.displayName, row.options, row.requirements].join('　');
        el('items').append(line);
      }
      if (profile.offense.thirst) profile.offense.currentCp = opponentCp.get(data);
      opponent = profile;
      status('');
      el('match').hidden = false;
      refresh();
    } catch (e) {
      if (signal.aborted) return;
      opponent = null;
      el('match').hidden = true;
      status(e.message);
      if (retry) {
        el('fill').hidden = false;
        el('apply').onclick = retry;
      }
    }
  }
  el('open').onclick = () => el('file').click();
  el('clear').onclick = () => reset(false);
  el('map').onchange = el('sides').oninput = refresh;
  el('file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    const signal = reset(true);
    try {
      if (file.size > SESSION_UPLOAD_MAX_BYTES) throw Error('ファイルが大きすぎます');
      const data = parseOpponent(await file.text());
      if (signal.aborted) return;
      const c = data.character;
      if (c.base != null && (typeof c.base !== 'object' || Array.isArray(c.base))) throw Error('ステータスが不正です');
      if (statKeys.some(key => c.base?.[key] != null && (!Number.isSafeInteger(c.base[key]) || c.base[key] < 0)))
        throw Error('ステータスは0以上の整数です');
      const missing = statKeys.filter(key => c.base?.[key] == null);
      if (c.job != null && c.realLv != null && !missing.length) return apply(data, signal);
      const job = el('job'), level = el('level');
      job.replaceChildren(new Option('選択', ''), ...Array.from(document.getElementById('ch-job').options, o => new Option(o.text, o.value)));
      job.value = c.job ?? '';
      level.value = c.realLv ?? '';
      const fields = missing.map(key => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'number';
        input.min = 0;
        input.placeholder = '初期値';
        label.append(statLabels[statKeys.indexOf(key)] + ' ', input);
        el('stats').append(label);
        return [key, input];
      });
      el('fill').hidden = false;
      function submit() {
        if (!job.value || !level.value || !level.checkValidity()) return status('職業とLv（1～2000）を指定してください');
        c.job = Number(job.value);
        c.realLv = level.valueAsNumber;
        c.base ??= {};
        for (const [key, input] of fields) {
          if (!input.checkValidity()) return status('ステータスは0以上の整数です');
          if (input.value) c.base[key] = input.valueAsNumber;
          else delete c.base[key];
        }
        apply(data, signal, submit);
      }
      el('apply').onclick = submit;
      if (c.job != null && c.realLv != null) submit();
    } catch (e) {
      if (signal.aborted) return;
      status(e.message);
    }
  };
  return refresh;
}
