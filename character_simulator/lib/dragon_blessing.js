export function createDragonBlessing({ $ }) {
  const RANKS = [
    { key: 'N',  label: 'N',  abilityCount: 0 },
    { key: 'R',  label: 'R',  abilityCount: 1 },
    { key: 'HR', label: 'HR', abilityCount: 2 },
    { key: 'SR', label: 'SR', abilityCount: 3 },
    { key: 'LR', label: 'LR', abilityCount: 4 },
    { key: 'GR', label: 'GR', abilityCount: 4 },
  ];
  const RANK_TO_TIER = {
    N:  null,
    R:  'rare',
    HR: 'hero',
    SR: 'eternal',
    LR: 'legend',
    GR: 'myth',
  };
  function pureStatBase(rankKey, refining) {
    const r = Math.max(1, Math.min(100, Number(refining) || 1));
    switch (rankKey) {
      case 'N':  return 100 + r;
      case 'R':  return 200 + r;
      case 'HR': return 400 + r * 2;
      case 'SR': return 801 + r * 3;
      case 'LR': return 1152 + r * 4;
      case 'GR': return 1773 + r * 5;
      default:   return 0;
    }
  }
  const subPercent = {N:10, R:10, HR:10, SR:15, LR:15, GR:20};
  function pureStatValue(slot, index) {
    const base = pureStatBase(slot.rank, slot.refining);
    return index === 0 ? base : Math.floor(base * subPercent[slot.rank] / 100);
  }
  const STAT_LABELS = ['力','敏捷','健康','知識','知恵','カリスマ','運'];
  const ICON_BASE = 'https://sokomin.github.io/sokomin_repository2023/ArchaicDragonVestige/';
  function iconUrl(pureStatIdx, rankKey) {
    const rIdx = RANKS.findIndex((r) => r.key === rankKey);
    if (pureStatIdx < 0 || pureStatIdx > 6 || rIdx < 0) return null;
    const n = pureStatIdx * 6 + rIdx;
    return ICON_BASE + 'ArchaicDragonVestige_' + String(n).padStart(4, '0') + '.png';
  }
  const OPTIONS = [
    ...STAT_LABELS.map((s) => ({
      id: `stat_${s}`, label: `${s}ステータス増加`, unit: '', prob: 3.00, decimals: 0,
      values: { rare:[150,240], hero:[270,360], eternal:[410,500], legend:[600,1500], myth:[1700,2600] },
    })),
    { id: 'attackSpeed', label: '攻撃速度', unit: '%', prob: 4.00, decimals: 1,
      values: { rare:[2,20], hero:[22,40], eternal:[52,70], legend:[92,110], myth:[142,160] } },
    { id: 'moveSpeed', label: '移動速度', unit: '%', prob: 4.00, decimals: 1,
      values: { rare:[6,15], hero:[26,35], eternal:[56,65], legend:[96,105], myth:[146,155] } },
    { id: 'evasion', label: '回避率', unit: '%', prob: 4.10, decimals: 1,
      values: { rare:[6,15], hero:[26,35], eternal:[56,65], legend:[36,45], myth:[46,55] } },
    { id: 'hit', label: '命中率', unit: '%', prob: 4.10, decimals: 1,
      values: { rare:[6,15], hero:[26,35], eternal:[56,65], legend:[36,45], myth:[46,55] } },
    { id: 'concentration', label: '集中', unit: '%', prob: 4.10, decimals: 1,
      values: { rare:[6,15], hero:[26,35], eternal:[56,65], legend:[36,45], myth:[46,55] } },
    { id: 'maxHp', label: '最大HP', unit: '%', prob: 4.10, decimals: 1,
      values: { rare:[15,65], hero:[65,110], eternal:[135,180], legend:[205,250], myth:[275,320] } },
    { id: 'maxCp', label: '最大CP', unit: '%', prob: 4.10, decimals: 1,
      values: { rare:[15,65], hero:[65,110], eternal:[135,180], legend:[205,250], myth:[275,320] } },
    ...STAT_LABELS.map((s) => ({
      id: `pureBonus_${s}`, label: `純粋ステ補正増加[${s}]`, unit: '%', prob: 3.00, decimals: 1,
      values: { rare:[2,4], hero:[5,7], eternal:[8,10], legend:[11,20], myth:[21,30] },
    })),
    ...STAT_LABELS.map((s) => ({
      id: `lbPhys_${s}`, label: `限界突破物理[${s}]`, unit: '%', prob: 2.10, decimals: 1,
      values: { rare:[5,50], hero:[55,100], eternal:[110,200], legend:[260,350], myth:[410,500] },
    })),
    ...STAT_LABELS.map((s) => ({
      id: `lbMagic_${s}`, label: `限界突破魔法[${s}]`, unit: '%', prob: 2.10, decimals: 1,
      values: { rare:[5,50], hero:[55,100], eternal:[110,200], legend:[260,350], myth:[410,500] },
    })),
  ];
  const OPTION_BY_ID = new Map(OPTIONS.map((o) => [o.id, o]));
  const SLOT_LABELS = ['メイン', 'サブⅠ', 'サブⅡ', 'サブⅢ', 'サブⅣ', 'サブⅤ', 'サブⅥ'];
  const SLOT_COUNT = 7;
  function quickOptions(pureStat) {
    return RANKS.slice(1).map(({key:main}, i) => {
      const sub = RANKS[i].key;
      const slots = Array.from({length:SLOT_COUNT}, (_, index) => ({
        rank:index === 0 ? main : sub, pureStat, refining:1,
      }));
      const total = slots.reduce((sum, slot, index) => sum + pureStatValue(slot, index), 0);
      return [main + '×1 ＋ ' + sub + '×' + (SLOT_COUNT - 1),
        STAT_LABELS[pureStat] + ' +' + total.toLocaleString('ja-JP'), {version:2, slots}];
    });
  }
  const newSlot = () => ({ rank: 'N', pureStat: -1, refining: 1, abilities: [] });
  const state = {
    slots: Array.from({ length: SLOT_COUNT }, newSlot),
  };
  let onChangeFn = null;
  function abilityDefaultValue(opt, rankKey) {
    if (!opt) return 0;
    const tier = RANK_TO_TIER[rankKey];
    if (!tier) return 0;
    const range = opt.values[tier];
    if (!range) return 0;
    return range[1];
  }
  function abilityValueRange(opt, rankKey) {
    if (!opt) return null;
    const tier = RANK_TO_TIER[rankKey];
    if (!tier) return null;
    return opt.values[tier] || null;
  }
  function formatValue(opt, val) {
    if (val == null) return '-';
    const dec = (opt && typeof opt.decimals === 'number') ? opt.decimals : 0;
    const f = Number(val).toFixed(dec);
    return `+${f}${opt && opt.unit ? opt.unit : ''}`;
  }
  function abilityCountFor(rankKey) {
    const r = RANKS.find((x) => x.key === rankKey);
    return r ? r.abilityCount : 0;
  }
  function normalizeSlot(raw) {
    if (!raw || typeof raw !== 'object') return newSlot();
    const rankKey = RANKS.find((r) => r.key === raw.rank)?.key || 'N';
    let pureStat = -1;
    if (typeof raw.pureStat === 'number') {
      pureStat = Math.max(-1, Math.min(6, Math.round(raw.pureStat)));
    }
    const refining = Math.max(1, Math.min(100, Number(raw.refining) || 1));
    const max = abilityCountFor(rankKey);
    const abilities = [];
    const src = Array.isArray(raw.abilities) ? raw.abilities : [];
    for (let i = 0; i < max; i++) {
      const a = src[i];
      if (!a || !a.optId || !OPTION_BY_ID.has(a.optId)) {
        abilities.push({ optId: '', value: 0 });
      } else {
        const opt = OPTION_BY_ID.get(a.optId);
        let value;
        if (typeof a.value === 'number') {
          value = a.value;
        } else if (a.tier && opt.values[a.tier]) {
          value = opt.values[a.tier][1];
        } else {
          value = abilityDefaultValue(opt, rankKey);
        }
        abilities.push({ optId: a.optId, value });
      }
    }
    return { rank: rankKey, pureStat, refining, abilities };
  }
  function render() {
    const grid = $('dragon-slot-grid');
    if (!grid) return;
    grid.innerHTML = '';
    state.slots.forEach((slot, slotIdx) => {
      const card = document.createElement('div');
      card.className = 'dragon-slot' + (slotIdx === 0 ? ' is-main' : '');
      const header = document.createElement('div');
      header.className = 'dragon-slot-header';
      const icon = document.createElement('img');
      icon.className = 'dragon-slot-icon';
      icon.alt = '';
      const url = (slot.pureStat >= 0) ? iconUrl(slot.pureStat, slot.rank) : null;
      if (url) {
        icon.src = url;
        icon.title = `${STAT_LABELS[slot.pureStat]} × ${slot.rank}`;
      } else {
        icon.classList.add('is-empty');
        icon.title = '古龍 未装着';
      }
      icon.addEventListener('error', () => { icon.classList.add('is-empty'); icon.removeAttribute('src'); });
      header.appendChild(icon);
      const name = document.createElement('span');
      name.className = 'dragon-slot-name';
      name.textContent = SLOT_LABELS[slotIdx] || `スロット ${slotIdx+1}`;
      header.appendChild(name);
      const role = document.createElement('span');
      role.style.color = '#b0944c';
      role.style.fontSize = '10.5px';
      role.textContent = slotIdx === 0 ? '(解放能力 = 全反映)' : '(純粋能力のみ反映)';
      header.appendChild(role);
      const probLabel = document.createElement('span');
      probLabel.style.color = '#665';
      probLabel.style.fontSize = '10.5px';
      probLabel.style.textAlign = 'right';
      probLabel.textContent = `#${slotIdx+1}`;
      header.appendChild(probLabel);
      card.appendChild(header);
      const ctrl = document.createElement('div');
      ctrl.className = 'dragon-slot-controls';
      const pureLab = document.createElement('label');
      pureLab.textContent = '純粋';
      ctrl.appendChild(pureLab);
      const pureSel = document.createElement('select');
      {
        const o = document.createElement('option');
        o.value = '-1'; o.textContent = 'なし';
        if (slot.pureStat === -1) o.selected = true;
        pureSel.appendChild(o);
      }
      STAT_LABELS.forEach((lbl, i) => {
        const o = document.createElement('option');
        o.value = String(i); o.textContent = lbl;
        if (i === slot.pureStat) o.selected = true;
        pureSel.appendChild(o);
      });
      pureSel.addEventListener('change', () => {
        const v = Number(pureSel.value);
        slot.pureStat = Number.isFinite(v) ? Math.max(-1, Math.min(6, Math.round(v))) : -1;
        render();
        updateSummary();
        notifyChange();
      });
      ctrl.appendChild(pureSel);
      const rankLab = document.createElement('label');
      rankLab.textContent = 'ランク';
      ctrl.appendChild(rankLab);
      const rankSel = document.createElement('select');
      RANKS.forEach((r) => {
        const o = document.createElement('option');
        o.value = r.key;
        o.textContent = `${r.label}  (解放 ${r.abilityCount})`;
        if (r.key === slot.rank) o.selected = true;
        rankSel.appendChild(o);
      });
      rankSel.addEventListener('change', () => {
        const newRank = rankSel.value;
        slot.rank = newRank;
        const need = abilityCountFor(newRank);
        if (slot.abilities.length > need) slot.abilities.length = need;
        while (slot.abilities.length < need) slot.abilities.push({ optId: '', value: 0 });
        for (const ab of slot.abilities) {
          if (!ab.optId) continue;
          const opt = OPTION_BY_ID.get(ab.optId);
          ab.value = abilityDefaultValue(opt, newRank);
        }
        render();
        updateSummary();
        notifyChange();
      });
      ctrl.appendChild(rankSel);
      const refLab = document.createElement('label');
      refLab.textContent = '製錬';
      ctrl.appendChild(refLab);
      const refIn = document.createElement('input');
      refIn.type = 'number';
      refIn.min = '1'; refIn.max = '100'; refIn.step = '1';
      refIn.value = String(slot.refining);
      refIn.addEventListener('input', () => {
        const v = Math.max(1, Math.min(100, Math.round(Number(refIn.value) || 1)));
        slot.refining = v;
        if (refIn.value !== String(v) && document.activeElement !== refIn) refIn.value = String(v);
        updateSummary();
        notifyChange();
      });
      refIn.addEventListener('change', () => {
        const v = Math.max(1, Math.min(100, Math.round(Number(refIn.value) || 1)));
        slot.refining = v; refIn.value = String(v);
        updateSummary();
        notifyChange();
      });
      ctrl.appendChild(refIn);
      card.appendChild(ctrl);
      const abList = document.createElement('div');
      abList.className = 'dragon-ability-list';
      const need = abilityCountFor(slot.rank);
      if (need === 0) {
        const empty = document.createElement('div');
        empty.className = 'dragon-ability-empty';
        empty.textContent = 'ランク N: 解放能力なし';
        abList.appendChild(empty);
      } else {
        const tier = RANK_TO_TIER[slot.rank];
        for (let i = 0; i < need; i++) {
          const ab = slot.abilities[i] || { optId: '', value: 0 };
          slot.abilities[i] = ab;
          const row = document.createElement('div');
          row.className = 'dragon-ability-row';
          row.setAttribute('data-ab-idx', String(i));
          const idx = document.createElement('span');
          idx.className = 'dragon-ability-idx';
          idx.textContent = String(i+1);
          row.appendChild(idx);
          const optSel = document.createElement('select');
          {
            const opt0 = document.createElement('option');
            opt0.value = ''; opt0.textContent = '(未選択)';
            optSel.appendChild(opt0);
          }
          OPTIONS.forEach((opt) => {
            const o = document.createElement('option');
            o.value = opt.id;
            o.textContent = opt.label;
            if (opt.id === ab.optId) o.selected = true;
            optSel.appendChild(o);
          });
          optSel.addEventListener('change', () => {
            ab.optId = optSel.value;
            if (ab.optId) {
              const opt = OPTION_BY_ID.get(ab.optId);
              ab.value = abilityDefaultValue(opt, slot.rank);
            } else {
              ab.value = 0;
            }
            render();
            notifyChange();
          });
          row.appendChild(optSel);
          const valIn = document.createElement('input');
          valIn.type = 'number';
          valIn.className = 'dragon-ability-value-input';
          const opt = ab.optId ? OPTION_BY_ID.get(ab.optId) : null;
          const range = opt ? abilityValueRange(opt, slot.rank) : null;
          if (range) {
            valIn.min = String(range[0]);
            valIn.max = String(range[1]);
            valIn.step = (opt && opt.decimals) ? '0.1' : '1';
            valIn.title = `${opt.label} (${range[0]}~${range[1]}${opt.unit||''})`;
          } else {
            valIn.disabled = true;
            valIn.title = 'オプション未選択';
          }
          valIn.value = String(ab.value || 0);
          valIn.addEventListener('input', () => {
            const v = Number(valIn.value);
            ab.value = Number.isFinite(v) ? v : 0;
            updateAbilityUnit(row, opt);
            updateSummary();
            notifyChange();
          });
          row.appendChild(valIn);
          const unitEl = document.createElement('span');
          unitEl.className = 'dragon-ability-unit';
          unitEl.textContent = opt && opt.unit ? opt.unit : '';
          row.appendChild(unitEl);
          abList.appendChild(row);
        }
        const tierBadge = document.createElement('div');
        tierBadge.className = 'dragon-ability-tier-badge';
        tierBadge.textContent = `等級: ${slot.rank}`;
        abList.appendChild(tierBadge);
      }
      card.appendChild(abList);
      grid.appendChild(card);
    });
    updateSummary();
  }
  function updateAbilityUnit(row, opt) {
    const u = row.querySelector('.dragon-ability-unit');
    if (u) u.textContent = opt && opt.unit ? opt.unit : '';
  }
  const mainAbilities = () => state.slots[0].abilities;
  function computeSummary() {
    const sum = new Map();
    state.slots.forEach((slot, index) => {
      if (slot.pureStat >= 0 && slot.pureStat <= 6) {
        const key = `stat_${STAT_LABELS[slot.pureStat]}`;
        const v = pureStatValue(slot, index);
        sum.set(key, (sum.get(key) || 0) + v);
      }
    });
    mainAbilities().forEach((ab) => {
      if (!ab || !OPTION_BY_ID.has(ab.optId)) return;
      const v = Number(ab.value) || 0;
      sum.set(ab.optId, (sum.get(ab.optId) || 0) + v);
    });
    return sum;
  }
  function updateSummary() {
    const root = $('dragon-summary');
    if (!root) return;
    const sum = computeSummary();
    root.innerHTML = '';
    if (sum.size === 0) {
      const e = document.createElement('div');
      e.className = 'dragon-summary-empty';
      e.textContent = '効果なし (純粋なし / 解放能力 未設定)';
      root.appendChild(e);
      return;
    }
    OPTIONS.forEach((opt) => {
      const v = sum.get(opt.id);
      if (v == null) return;
      const row = document.createElement('div');
      row.className = 'dragon-summary-row';
      const k = document.createElement('span');
      k.className = 'dragon-summary-key';
      k.textContent = opt.label;
      const val = document.createElement('span');
      val.className = 'dragon-summary-val';
      val.textContent = formatValue(opt, v);
      row.appendChild(k);
      row.appendChild(val);
      root.appendChild(row);
    });
  }
  function notifyChange() {
    if (typeof onChangeFn === 'function') {
      try { onChangeFn(); } catch (e) { console.warn('[DragonBlessing] onChange failed:', e); }
    }
  }
  function init(onChange) {
    onChangeFn = onChange || null;
    render();
    const btn = $('btn-dragon-reset');
    if (btn) {
      btn.addEventListener('click', () => {
        if (!confirm('古龍の祝福 7 スロットを全てリセットします。')) return;
        reset();
        notifyChange();
      });
    }
  }
  function getState() {
    return {
      version: 2,
      slots: state.slots.map((s) => ({
        rank: s.rank,
        pureStat: s.pureStat,
        refining: s.refining,
        abilities: s.abilities.map((a) => ({ optId: a.optId || '', value: Number(a.value) || 0 })),
      })),
    };
  }
  function setState(s) {
    if (!s || !Array.isArray(s.slots)) return;
    if (s.version !== 2) {
      reset();
      return;
    }
    for (let i = 0; i < SLOT_COUNT; i++) {
      state.slots[i] = normalizeSlot(s.slots[i]);
    }
    render();
  }
  function reset() {
    for (let i = 0; i < SLOT_COUNT; i++) state.slots[i] = newSlot();
    render();
  }
  const STAT_LABEL_TO_KEY = {
    '力':'str','敏捷':'agi','健康':'con','知識':'int','知恵':'wiz','カリスマ':'chs','運':'luc',
  };
  function computeBonus(stats) {
    const out = { limitBreakPhysFlat: 0, limitBreakMagicFlat: 0 };
    if (!stats) return out;
    mainAbilities().forEach((ab) => {
      if (!ab || !ab.optId) return;
      const m = /^(lbPhys|lbMagic)_(.+)$/.exec(ab.optId);
      if (!m) return;
      const statKey = STAT_LABEL_TO_KEY[m[2]];
      if (!statKey) return;
      const statVal = Number(stats[statKey]) || 0;
      const valuePct = Number(ab.value) || 0;
      const add = statVal * 0.5 * (valuePct / 100);
      if (m[1] === 'lbPhys') out.limitBreakPhysFlat  += add;
      else                   out.limitBreakMagicFlat += add;
    });
    return out;
  }
  const ABILITY_TO_STAT = {
    'stat_力':       'str',
    'stat_敏捷':     'agi',
    'stat_健康':     'con',
    'stat_知識':     'int',
    'stat_知恵':     'wiz',
    'stat_カリスマ': 'chs',
    'stat_運':       'luc',
    attackSpeed:     'atkspd',
    moveSpeed:       'mvspd',
    evasion:         'eva',
    hit:             'hit',
    concentration:   'cpDrainResist',
    maxHp:           'hpPercent',
    maxCp:           'cpPercent',
    'pureBonus_力':       'pureStatPercentStr',
    'pureBonus_敏捷':     'pureStatPercentAgi',
    'pureBonus_健康':     'pureStatPercentCon',
    'pureBonus_知識':     'pureStatPercentInt',
    'pureBonus_知恵':     'pureStatPercentWiz',
    'pureBonus_カリスマ': 'pureStatPercentChs',
    'pureBonus_運':       'pureStatPercentLuc',
  };
  function applyToSTTemp(STTemp) {
    if (!STTemp || !STTemp.sum) return;
    const sum = computeSummary();
    for (const [optId, value] of sum.entries()) {
      if (/^(lbPhys|lbMagic)_/.test(optId)) continue;
      const statId = ABILITY_TO_STAT[optId];
      if (!statId) continue;  
      STTemp.sum[statId] = (STTemp.sum[statId] || 0) + (Number(value) || 0);
    }
  }
  return { init, getState, setState, reset, computeSummary, computeBonus, applyToSTTemp, quickOptions, OPTIONS };
}
