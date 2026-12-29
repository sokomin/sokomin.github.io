export function createMissionBook({ $, esc, readCharacter, getEffectiveLv }) {
  const STAT_KEYS_7 = ['str','agi','con','int','wiz','chs','luc'];
  const LABELS = {
    str: '力', agi: '敏捷', con: '健康', int: '知識', wiz: '知恵', chs: 'カリスマ', luc: '運',
    hit: '命中率', eva: '回避率', atkspd: '攻撃速度', mvspd: '移動速度',
    defPercent: '防御力', finalDamagePercent: '最終ダメージ',
    physDamagePercent: '物理攻撃力', attrMagic: '魔法攻撃力',
    hp: '最大HP', hpPercent: '最大HP%', cp: '最大CP', cpPercent: '最大CP%',
    attrFireResist: '火抵抗', attrWaterResist: '水抵抗', attrWindResist: '風抵抗',
    attrEarthResist: '大地抵抗', attrLightResist: '光抵抗', attrDarkResist: '闇抵抗',
    statusResist: '全状態異常抵抗', physCritResist: '物理致命抵抗',
    knockbackResist: 'ノックバック抵抗', physCritRate: '致命打発動確率',
    potionHeal: '薬回復', skillLv: '全スキルレベル',
    attrMagicResist: '魔法抵抗', pvpDamage: 'PvP攻撃力', pvpDefense: 'PvP防御力',
    petAtkSpeed: '召喚獣・ペット攻撃速度', cpBonus: 'CP獲得ボーナス',
  };
  const PERCENT_KEYS = new Set([
    'hit','eva','atkspd','mvspd','defPercent','finalDamagePercent',
    'physDamagePercent','attrMagic','hpPercent','cpPercent',
    'attrFireResist','attrWaterResist','attrWindResist','attrEarthResist',
    'attrLightResist','attrDarkResist',
    'statusResist','physCritResist','knockbackResist','physCritRate','potionHeal',
    'attrMagicResist','pvpDamage','pvpDefense','petAtkSpeed','cpBonus',
  ]);
  const DATA = {
    mb1: {
      name: '旅路の一歩',
      chapters: [
        { name: '旅路の心得', effects: [
          ['flat','str',9],['flat','agi',7],['flat','con',12],['flat','int',10],
          ['flat','wiz',8],['flat','chs',7],['flat','luc',5],
          ['flat','atkspd',3],
        ]},
        { name: '冒険の幕開け', effects: [
          ['flat','str',11],['flat','agi',14],['flat','con',15],['flat','int',13],
          ['flat','wiz',13],['flat','chs',12],['flat','luc',12],
          ['flat','potionHeal',50],
        ]},
        { name: 'モンスター退治', effects: [
          ['flat','str',4],['flat','agi',5],['flat','con',6],['flat','int',3],
          ['flat','wiz',3],['flat','chs',2],['flat','luc',2],
          ['flat','eva',2],['flat','cp',200],
        ]},
        { name: '称号の獲得', effects: [
          ['flat','str',5],['flat','agi',3],['flat','con',6],['flat','int',4],
          ['flat','wiz',2],['flat','chs',2],['flat','luc',2],
          ['flat','finalDamagePercent',3],['flat','hp',400],
        ]},
        { name: 'モンスター掃討', effects: [
          ['flat','str',3],['flat','agi',4],['flat','con',8],['flat','int',2],
          ['flat','wiz',1],['flat','chs',2],['flat','luc',2],
          ['flat','defPercent',5],['flat','atkspd',8],
        ]},
        { name: '冒険家の使命', effects: [
          ['flat','str',6],['flat','agi',2],['flat','con',2],['flat','int',8],
          ['flat','wiz',2],['flat','chs',1],['flat','luc',2],
          ['flat','defPercent',10],
        ]},
        { name: 'コレクションに終わりなし', effects: [
          ['flat','str',13],['flat','agi',12],['flat','con',12],['flat','int',12],
          ['flat','wiz',12],['flat','chs',13],['flat','luc',12],
          ['flat','physDamagePercent',20],
        ]},
        { name: '小さな変数', effects: [
          ['flat','str',4],['flat','agi',3],['flat','con',4],['flat','int',3],
          ['flat','wiz',2],['flat','chs',4],['flat','luc',2],
          ['flat','attrMagic',3],
          ['ratio','chs',1,5],
        ]},
        { name: 'カウントマスター', effects: [
          ['flat','str',4],['flat','agi',2],['flat','con',3],['flat','int',4],
          ['flat','wiz',3],['flat','chs',2],['flat','luc',2],
          ['flat','statusResist',5],
          ['ratio','con',1,5],
        ]},
        { name: '名だけを残して', effects: [
          ['flat','str',3],['flat','agi',3],['flat','con',3],['flat','int',3],
          ['flat','wiz',2],['flat','chs',2],
          ['flat','hpPercent',3],
          ['ratio','int',1,5],
        ]},
        { name: 'モンスター討伐', effects: [
          ['flat','str',5],['flat','agi',2],['flat','con',5],['flat','int',4],
          ['flat','wiz',4],['flat','luc',4],
          ['flat','attrMagicResist',2],
          ['lvRatio','str',5],
        ]},
        { name: '冒険家の栄光', effects: [
          ['flat','str',4],['flat','agi',3],['flat','con',2],['flat','int',4],
          ['flat','wiz',3],['flat','chs',2],
          ['flat','physCritResist',3],
          ['flat','pvpDamage',3],['flat','pvpDefense',3],
          ['ratio','wiz',1,5],
        ]},
      ],
      completion: [
        { at: 2,  effects: [['allStat',30]] },
        { at: 4,  effects: [['flat','skillLv',1]] },
        { at: 6,  effects: [['flat','eva',5]] },
        { at: 8,  effects: [['flat','hpPercent',10]] },
        { at: 12, effects: [['flat','finalDamagePercent',5]] },
      ],
    },
    mb2: {
      name: '永遠の挑戦',
      chapters: [
        { name: 'ベテラン冒険家', effects: [
          ['flat','str',7],['flat','agi',8],['flat','con',7],['flat','int',9],
          ['flat','wiz',8],['flat','chs',7],['flat','luc',5],
          ['flat','attrMagic',3],
        ]},
        { name: '優秀な執事', effects: [
          ['flat','str',14],['flat','agi',11],['flat','con',12],['flat','int',14],
          ['flat','wiz',12],['flat','chs',12],['flat','luc',11],
          ['flat','physDamagePercent',15],
        ]},
        { name: '不思議な行動', effects: [
          ['flat','str',3],['flat','agi',2],['flat','con',2],['flat','int',3],
          ['flat','wiz',3],['flat','chs',1],['flat','luc',2],
          ['flat','eva',2],['flat','hp',400],
        ]},
        { name: '村の何でも屋', effects: [
          ['flat','str',4],['flat','agi',4],['flat','int',3],
          ['flat','wiz',6],['flat','chs',4],['flat','luc',2],
          ['flat','mvspd',10],['flat','defPercent',15],
        ]},
        { name: '欲張り', effects: [
          ['flat','str',2],['flat','agi',4],['flat','con',2],['flat','int',1],
          ['flat','wiz',1],['flat','chs',2],['flat','luc',2],
          ['flat','statusResist',5],['flat','atkspd',8],
        ]},
        { name: '狩り人', effects: [
          ['flat','str',5],['flat','agi',3],['flat','con',3],['flat','int',3],
          ['flat','wiz',1],['flat','chs',1],['flat','luc',1],
          ['flat','defPercent',5],['flat','hpPercent',15],
        ]},
      ],
      completion: [
        { at: 2, effects: [['allStat',30]] },
        { at: 4, effects: [['flat','attrMagicResist',10]] },
        { at: 6, effects: [['ratio','con',1,5]] },
      ],
    },
    mb3: {
      name: '変わった冒険',
      chapters: [
        { name: '基礎鍛錬', effects: [
          ['flat','str',7],['flat','agi',6],['flat','con',7],['flat','int',8],
          ['flat','wiz',6],['flat','chs',5],['flat','luc',5],
          ['flat','petAtkSpeed',10],
        ]},
        { name: '冒険の足跡', effects: [
          ['flat','str',10],['flat','agi',11],['flat','con',12],['flat','int',10],
          ['flat','wiz',11],['flat','chs',12],['flat','luc',13],
          ['flat','skillLv',3],
        ]},
        { name: '風景の中の思い出', effects: [
          ['flat','str',3],['flat','agi',2],['flat','con',3],['flat','int',1],
          ['flat','wiz',2],['flat','chs',2],
          ['flat','knockbackResist',2],['flat','hit',3],
        ]},
        { name: '変わった噂', effects: [
          ['flat','str',2],['flat','con',2],['flat','int',2],
          ['flat','wiz',2],['flat','chs',4],['flat','luc',1],
          ['flat','attrDarkResist',2],['flat','attrEarthResist',2],
        ]},
        { name: '最高を目指すための準備', effects: [
          ['flat','str',2],['flat','con',1],['flat','int',1],
          ['flat','wiz',2],['flat','chs',2],['flat','luc',4],
          ['flat','mvspd',10],['flat','attrFireResist',2],
        ]},
        { name: '実戦から学ぶ', effects: [
          ['flat','str',2],['flat','agi',3],['flat','con',2],['flat','int',2],
          ['flat','wiz',1],['flat','chs',2],['flat','luc',2],
          ['flat','eva',5],['flat','attrWindResist',2],
        ]},
        { name: '頼もしい仲間', effects: [
          ['flat','str',1],['flat','agi',3],['flat','int',3],
          ['flat','wiz',5],['flat','chs',2],
          ['flat','physCritRate',5],['flat','attrWaterResist',2],
        ]},
        { name: '旅のパートナー', effects: [
          ['flat','str',3],['flat','agi',4],['flat','con',2],['flat','int',1],
          ['flat','wiz',2],['flat','chs',3],['flat','luc',2],
          ['flat','attrLightResist',5],
          ['flat','cpBonus',2],
        ]},
        { name: '果てしない戦場', effects: [
          ['flat','str',2],['flat','agi',3],['flat','con',3],['flat','int',2],
          ['flat','wiz',1],['flat','chs',3],['flat','luc',1],
          ['flat','pvpDefense',2],['flat','pvpDamage',2],
        ]},
      ],
      completion: [
        { at: 2, effects: [['allStat',30]] },
        { at: 4, effects: [['flat','physDamagePercent',5]] },
        { at: 6, effects: [['flat','attrMagic',3]] },
        { at: 9, effects: [['flat','statusResist',10]] },
      ],
    },
  };
  const state = { mb1: 0, mb2: 0, mb3: 0 };
  function reduceEffectsToMap(effectList, charLv) {
    const sumMap = Object.create(null);
    const notes = [];
    const Lv = Math.max(1, Number(charLv) || 1);
    for (const eff of effectList) {
      if (!eff) continue;
      const t = eff[0];
      if (t === 'flat') {
        const k = eff[1]; const v = Number(eff[2]) || 0;
        sumMap[k] = (sumMap[k] || 0) + v;
      } else if (t === 'allStat') {
        const v = Number(eff[1]) || 0;
        for (const k of STAT_KEYS_7) sumMap[k] = (sumMap[k] || 0) + v;
      } else if (t === 'ratio') {
        const k = eff[1];
        const addV = Number(eff[2]) || 0;
        const div  = Number(eff[3]) || 1;
        const inc  = Math.floor(Lv * addV / div);
        sumMap[k] = (sumMap[k] || 0) + inc;
      } else if (t === 'lvRatio') {
        const k = eff[1];
        const div = Number(eff[2]) || 1;
        const inc = Math.floor(Lv / div);
        sumMap[k] = (sumMap[k] || 0) + inc;
      } else if (t === 'note') {
        notes.push(eff[1]);
      }
    }
    return { sumMap, notes };
  }
  function computeBookAggregate(bookId, charLv) {
    const book = DATA[bookId];
    if (!book) return { sumMap: {}, notes: [] };
    const cleared = Math.max(0, Math.min(book.chapters.length, Number(state[bookId]) || 0));
    const all = [];
    for (let i = 0; i < cleared; i++) {
      const ch = book.chapters[i];
      if (ch && Array.isArray(ch.effects)) all.push(...ch.effects);
    }
    for (const comp of (book.completion || [])) {
      if (cleared >= comp.at && Array.isArray(comp.effects)) all.push(...comp.effects);
    }
    return reduceEffectsToMap(all, charLv);
  }
  function applyToSTTemp(STTemp, charLv) {
    if (!STTemp || !STTemp.sum) return;
    const Lv = Math.max(1, Number(charLv) || 1);
    for (const bookId of ['mb1','mb2','mb3']) {
      const { sumMap } = computeBookAggregate(bookId, Lv);
      for (const [statId, v] of Object.entries(sumMap)) {
        STTemp.sum[statId] = (STTemp.sum[statId] || 0) + v;
        if (statId === 'attrMagicResist') {
          for (const element of ['Fire','Water','Earth','Wind','Light','Dark']) {
            const key = 'attr' + element + 'Resist';
            STTemp.sum[key] = (STTemp.sum[key] || 0) + v;
          }
        }
      }
    }
  }
  function formatValue(statId, v) {
    const isPct = PERCENT_KEYS.has(statId);
    const sign = v >= 0 ? '+' : '';
    return sign + v + (isPct ? '%' : '');
  }
  function renderEffectsSummary(bookId, charLv) {
    const summary = summaryText(bookId, charLv);
    return summary ? esc(summary) : '<span class="mbook-effects-empty">未クリア</span>';
  }
  function summaryText(bookId, charLv) {
    const book = DATA[bookId];
    if (!book) return '';
    const cleared = Math.max(0, Math.min(book.chapters.length, Number(state[bookId]) || 0));
    if (cleared === 0) return '';
    const { sumMap, notes } = computeBookAggregate(bookId, charLv);
    const lines = [];
    for (const k of STAT_KEYS_7) {
      if (sumMap[k]) lines.push(`${LABELS[k] || k} ${formatValue(k, sumMap[k])}`);
    }
    for (const k of Object.keys(sumMap)) {
      if (STAT_KEYS_7.includes(k)) continue;
      lines.push(`${LABELS[k] || k} ${formatValue(k, sumMap[k])}`);
    }
    for (const n of notes) lines.push(`※ ${n}`);
    return lines.join('\n');
  }
  function renderCompletionList(bookId) {
    const book = DATA[bookId];
    if (!book || !book.completion?.length) return '';
    const cleared = Math.max(0, Math.min(book.chapters.length, Number(state[bookId]) || 0));
    const rows = book.completion.map((comp) => {
      const done = cleared >= comp.at;
      const label = comp.effects.map((eff) => {
        if (eff[0] === 'flat')     return `${LABELS[eff[1]] || eff[1]} ${formatValue(eff[1], eff[2])}`;
        if (eff[0] === 'allStat')  return `全ステータス +${eff[1]}`;
        if (eff[0] === 'ratio')    return `${LABELS[eff[1]] || eff[1]} +${eff[2]}/${eff[3]} (= Lv 比率上昇)`;
        if (eff[0] === 'lvRatio')  return `${LABELS[eff[1]] || eff[1]} +Lv/${eff[2]}`;
        if (eff[0] === 'note')     return `※ ${eff[1]}`;
        return JSON.stringify(eff);
      }).join(', ');
      const cls = done ? 'is-done' : '';
      const mark = done ? '✓' : '';
      return `<div class="mbook-completion-row ${cls}"><span class="mbook-completion-key">[${comp.at}]</span><span class="mbook-completion-val">${esc(label)}</span><span class="mbook-completion-mark">${mark}</span></div>`;
    }).join('');
    return rows;
  }
  function renderCards() {
    const root = $('mbook-grid');
    if (!root) return;
    const Lv = getCharacterLvForRender();
    const cardHtml = ['mb1','mb2','mb3'].map((bookId) => {
      const book = DATA[bookId];
      const cleared = Number(state[bookId]) || 0;
      const chapName = (cleared > 0 && book.chapters[cleared - 1]) ? book.chapters[cleared - 1].name : '—';
      const opts = ['<option value="0">0 (未クリア)</option>'];
      for (let i = 1; i <= book.chapters.length; i++) {
        const selected = (i === cleared) ? ' selected' : '';
        opts.push(`<option value="${i}"${selected}>${i} (${esc(book.chapters[i - 1].name)})</option>`);
      }
      return `
        <div class="mbook-card">
          <h4>${esc(book.name)} <span class="mbook-card-sub">全 ${book.chapters.length} 章</span></h4>
          <div class="mbook-row">
            <span class="mbook-label">クリア済み章数</span>
            <select id="mbook-sel-${bookId}" data-book="${bookId}">${opts.join('')}</select>
          </div>
          <div class="mbook-chapter-name">直近クリア章: ${esc(chapName)}</div>
          <div class="mbook-completion">
            <div style="color:#ffd070; font-weight:bold; padding-bottom:2px;">完成ボーナス</div>
            ${renderCompletionList(bookId)}
          </div>
          <div style="color:#ffd070; font-weight:bold; font-size:11.5px;">累計効果</div>
          <pre class="mbook-effects" id="mbook-effects-${bookId}">${renderEffectsSummary(bookId, Lv)}</pre>
        </div>
      `;
    }).join('');
    root.innerHTML = cardHtml;
    for (const bookId of ['mb1','mb2','mb3']) {
      const sel = $(`mbook-sel-${bookId}`);
      if (!sel) continue;
      sel.addEventListener('change', () => {
        state[bookId] = Number(sel.value) || 0;
        renderCards();
        if (typeof _onChange === 'function') _onChange();
      });
    }
  }
  function getCharacterLvForRender() {
    try {
      const ch = (typeof readCharacter === 'function') ? readCharacter() : null;
      if (ch && typeof getEffectiveLv === 'function') return getEffectiveLv(ch);
      if (ch && ch.realLv) return Number(ch.realLv) || 1;
    } catch (_) {}
    return 1;
  }
  let _onChange = null;
  function init(onChange) {
    _onChange = onChange;
    renderCards();
  }
  function getState() { return { ...state }; }
  function setState(s) {
    if (!s) return;
    for (const k of ['mb1','mb2','mb3']) {
      if (typeof s[k] === 'number') state[k] = s[k];
    }
    renderCards();
  }
  function reset() {
    state.mb1 = 0; state.mb2 = 0; state.mb3 = 0;
    renderCards();
  }
  return { init, applyToSTTemp, getState, setState, reset, DATA, summaryText, _rerender: renderCards };
}
