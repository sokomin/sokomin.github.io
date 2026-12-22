const cap = Math.min;
const all = n => ({str:n,agi:n,con:n,int:n,wiz:n,chs:n,luc:n});
const labels = {
  cp:'最大CP', lightBonus:'光付加', attrWaterResist:'水抵抗', attrEarthResist:'大地抵抗', paralysisResist:'麻痺抵抗',
  atkspd:'攻速', mvspd:'移速', hpPercent:'最大HP', cpPercent:'最大CP', defPercent:'防御力',
  statusResist:'異常抵抗', statDownResist:'低下抵抗', curseResist:'呪い抵抗',
  defFlat:'基礎防御', eva:'回避', hit:'命中', physDamagePercent:'物理攻撃', attrMagic:'魔法攻撃',
  magicCritRate:'魔法致命打', physCritRate:'致命打', physCritDamage:'致命打ダメージ',
  physicalReduction:'物理軽減', blockRate:'ブロック', skillLv:'スキルLv', luc:'運', wiz:'知恵',
  level:'Lv', resist:'全属性抵抗', allStats:'全能力', light:'光付加 1～', focus:'集中力',
  fire:'物理1HIT 火付加', dark:'魔法1HIT 闇追撃', transfer:'魔法ダメージ転移'
};
const flat = new Set(['cp','lightBonus','defFlat','skillLv','luc','wiz','level','allStats','fire','dark','light']);
const resists = n => ({statusResist:n,statDownResist:n,curseResist:n});
const speed = l => ({atkspd:cap(100,10+l/2),mvspd:cap(250,20+1.5*l)});
const idol = l => ({defPercent:10+l,eva:2+l/10,attrMagic:cap(30,5+.3*l),magicCritRate:cap(15,3+l/10)});
const tower = l => cap(50,1+l/5);
const obelisk = b => cap(50,(56+b)/5);
const entries = [
  [64,'ウィザード','ヘイスト',speed],
  [116,'ビショップ','ブレッシング',l=>({hpPercent:10+1.5*l,statusResist:1+l,light:1+l})],
  [117,'ビショップ','プロテクティングエビル',l=>({defPercent:10+3*l,statDownResist:1+l})],
  [55,'ウィザード','ミスティックフォッグ',l=>({eva:cap(15,2+l/10)})],
  [58,'ウィザード','ファウンテンバリア',l=>({defFlat:cap(40,2+.4*l),defPercent:cap(100,1+l)})],
  [52,'ウィザード','ファイアーエンチャント',l=>({fire:l+2})],
  [119,'ビショップ','プロテクティングエレメンタル',l=>({resist:5+l,attrMagic:5.5+l/2,...resists(l+1),curseResist:l}),'element'],
  [1256,'ビショップ','エレメンタルハーモニー',(b,p)=>({resist:65+b,attrMagic:cap(100,30+b),statusResist:52+b,statDownResist:b===50?100:51+b,curseResist:b===50?99:50+b,skillLv:3+[2,4,6,7,8].filter(n=>p>=n).length}),'element'],
  [122,'ビショップ','祈祷',l=>resists(50+l/2)],
  [124,'ビショップ','賛美',l=>({focus:15+l/2})],
  [108,'ビショップ','ミラータワー',l=>({transfer:tower(l)}),'mirror'],
  [1255,'ビショップ','ミラーオベリスク',b=>({transfer:obelisk(b)}),'mirror'],
  [147,'追放天使','回顧',l=>({atkspd:5+l/4,mvspd:Math.round(100+7.5*l)/10})],
  [149,'追放天使','郷愁（天上の祝福）',l=>({physDamagePercent:15+2*l,attrMagic:5+.4*l})],
  [1263,'追放天使','サブミッションアンホーリー',b=>({magicCritRate:7.4+.4*b})],
  [332,'リトルウィッチ','バトルマーチ',l=>({physDamagePercent:cap(150,25+2*l),hit:cap(30,2+.2*l),atkspd:cap(80,10+.3*l),mvspd:cap(100,30+l)})],
  [334,'リトルウィッチ','アイドルスター',l=>({...idol(l),focus:5+l,mvspd:5+.4*l}),'idol'],
  [1212,'リトルウィッチ','スーパーアイドルスター',(b,p)=>({
    ...idol(50+b),...p>=2&&{physDamagePercent:60+b},...p>=3&&{atkspd:15+.2*b},
    ...p>=4&&{allStats:165+3*b},...p>=5&&{level:25+b/2}
  }),'idol'],
  [337,'リトルウィッチ','スターライト',l=>({luc:15+3*l,wiz:10+2*l})],
  [338,'リトルウィッチ','勝利の女神',l=>({level:Math.ceil(l/2)})],
  [1220,'リトルウィッチ','平和の歌',(_,p)=>({skillLv:cap(10,2*p)})],

  [415,'霊術師','クルーエルソウル',l=>({physCritRate:cap(15,1+.15*l),magicCritRate:cap(15,1+.15*l),physCritDamage:cap(40,2.5+.25*l)})],
  [416,'霊術師','スクリームソウル',l=>({physDamagePercent:cap(200,5+1.5*l)})],
  [417,'霊術師','ワンダーソウル',l=>({eva:cap(50,5+.3*l),physicalReduction:20,resist:10})],
  [418,'霊術師','神隠し',l=>({mvspd:-50+.7*l})],
  [419,'霊術師','レイジソウル',l=>({attrMagic:cap(100,4+l)})],
  [1335,'アルケミスト','ブローイン：ガスティ',l=>({physDamagePercent:cap(50,5+l/2)}),'blow'],
  [1336,'アルケミスト','ブローイン：ゼフィーロ',l=>({attrMagic:cap(50,5+.4*l)}),'blow'],
  [1337,'アルケミスト','ブローイン：アセンディング',l=>({hpPercent:3+l/2,cpPercent:3+l/2}),'blow'],
  [1338,'アルケミスト','ブローイン：スウィフト',l=>({mvspd:cap(120,20+1.5*l),atkspd:cap(50,10+l/2)}),'blow'],
  [1713,'黒魔術師','魔力フィールド：棘',l=>({magicCritRate:cap(30,3+.3*l)})],
  [1722,'黒魔術師','ダークエンチャント',l=>({dark:4+2*l})],
  [1939,'サマナー','愛のオーラ',b=>({allStats:cap(250,60+10*b)})],

  [321,'プリンセス','武器変身（装備中）',l=>({physDamagePercent:20+4*l,attrMagic:10+l}),'princess'],
  [1204,'プリンセス','特殊武器変身（装備中）',b=>({physDamagePercent:cap(300,204+4*b),attrMagic:cap(100,60+b),physCritRate:30,magicCritRate:15}),'princess'],
  [9,'剣士','シマーリングシールド',l=>({blockRate:cap(50,.8*l)})],
  [457,'光奏師','バイタリゼーション',l=>({cp:30+7*l,lightBonus:2+l}),'vitality'],
  [1188,'光奏師','インビゴレイト',b=>({cp:450+7*b,lightBonus:52+2*b,magicCritRate:30}),'vitality'],
  [155,'シーフ','解毒',l=>{
    const element=cap(50,23.8+l/5), status=cap(85,20+l/2);
    return {attrWaterResist:element,attrEarthResist:element,paralysisResist:status,statusResist:status};
  }],
  [247,'ランサー','ミラーメラーミスト',l=>({blockRate:cap(60,15+.6*l)})]
];
const awakened = new Set([1188,1256,1263,1212,1939,1255,1204]);
const damageStats = new Set(['physDamagePercent','attrMagic','physCritDamage','fire','dark','light','lightBonus']);
const iconNumbers = {
  155:158,1188:457,1204:321,1212:334,1255:108,1256:119,1263:142,
  1335:691,1336:692,1337:693,1338:694,1713:594,1722:598,1939:299
};
function skillIcon(id) {
  const file=id===1220?'awakelist/MagicalGirl_0003.png':
    'skill/iconSkill_'+String(iconNumbers[id]??id).padStart(4,'0')+'.png';
  return '../skill/design/image/'+file;
}
export const skills = entries.map(([id,job,name,calc,group])=>({
  id,job,name,calc,group,icon:skillIcon(id), min:awakened.has(id)?0:1, max:id===1220?1:1000
}));
const round = n => Math.round(n*1000)/1000;
export function normalize(raw) {
  const levels = {}, groups = new Set();
  if (raw != null && (!raw.levels || typeof raw.levels!=='object' || Array.isArray(raw.levels) ||
    Object.keys(raw.levels).some(key=>!['343','283'].includes(key) && !skills.some(skill=>String(skill.id)===key)))) {
    throw Error('支援スキルの保存形式が正しくありません');
  }
  for (const {id,min,max,group} of skills) {
    const value=raw?.levels?.[id];
    if (value===undefined) continue;
    if (!Number.isInteger(value) || value<min || value>max) throw Error('支援スキルのレベルが範囲外です');
    if (group==='mirror' && 108 in levels) {
      if (tower(levels[108]) >= obelisk(value)) continue;
      delete levels[108];
    } else if (group && groups.has(group)) throw Error('同系統の支援スキルが重複しています');
    if (group) groups.add(group);
    levels[id]=value;
  }
  const party=raw?.party;
  if (party!==undefined && (!Number.isInteger(party)||party<1||party>8)) throw Error('PT人数は1～8人です');
  return {levels,party:party??1};
}

export function bonuses({levels,party},pvp=false,wind=false) {
  const best={}, added={};
  for (const {id,calc,group} of skills) {
    if (!(id in levels)) continue;
    const effects=calc(levels[id],party);
    if (wind && id===64) delete effects.mvspd;
    if (pvp && group==='element') {
      effects.resist/=10;
      effects.statusResist=cap(95,effects.statusResist);
      effects.statDownResist=cap(90,effects.statDownResist);
      effects.curseResist=cap(85,effects.curseResist);
    }
    if (pvp && [116,117,122].includes(id)) {
      for (const key of ['statusResist','statDownResist','curseResist']) {
        if (key in effects) effects[key]=cap(150,effects[key]);
      }
    }
    for (const [key,n] of Object.entries(effects)) {
      const values=key==='allStats'?all(n):key==='resist'?
        Object.fromEntries(['Fire','Water','Wind','Earth','Light','Dark'].map(k=>['attr'+k+'Resist',n])):{[key]:n};
      for (const [stat,v] of Object.entries(values)) {
        if (group==='blow' || damageStats.has(stat)) added[stat]=(added[stat]??0)+v;
        else best[stat]=Math.max(best[stat]??v,v);
      }
    }
  }
  for (const [key,v] of Object.entries(added)) best[key]=(best[key]??0)+v;
  for (const key of Object.keys(best)) best[key]=round(best[key]);
  return best;
}

const separate=new Set(['lightBonus','paralysisResist','light','fire','dark','focus','physicalReduction','transfer','blockRate']);
function describeValues(values) {
  return Object.entries(values).map(([key,n])=>
    labels[key]+(n>0&&key!=='light'?'+':'')+round(n)+(flat.has(key)?'':'%')).join(' / ');
}

export function createSupport(onChange) {
  let state=normalize(), panel, rows=[], filter;
  let current={};
  const drafts=new Map();
  const partySkills=new Set([1256,1212,1220]);
  function restore(raw) {
    state=normalize(raw);
    drafts.clear();
    if (filter) filter.value='';
    refresh();
  }
  function refresh(changed) {
    current=bonuses(state);
    const count=Object.keys(state.levels).length;
    if (!panel) return;
    panel.querySelector('#support-count').textContent=count+'件 ON';
    filter.querySelector('[value=active]').disabled=!count;
    panel.querySelector('#support-party').value=state.party;
    const extra=panel.querySelector('#support-extra');
    const summary=describeValues(Object.fromEntries(Object.entries(current).filter(
      ([key])=>separate.has(key) && key!=='fire' && key!=='dark')));
    extra.hidden=!summary;
    extra.textContent=summary?'別枠効果（DPS対象外）　'+summary:'';
    for (const {skill,box,input,result} of rows) {
      if (changed && !changed(skill)) continue;
      const {id,min}=skill;
      box.checked=id in state.levels;
      const lv=state.levels[id]??drafts.get(id)??(min===0?0:Math.min(50,skill.max));
      if (input) input.value=lv;
      result.textContent=describeValues(skill.calc(lv,state.party))+
        (skill.group==='mirror'?'（高い方のみ）':'');
    }
    if (!count && filter.value==='active') filter.value='';
    filter.onchange();
  }
  function mount(root) {
    if (panel) return;
    panel=root;
    const list=root.querySelector('#support-list');
    for (const skill of skills) {
      const {id,job,name,min,max,group}=skill;
      const row=document.createElement('div');
      row.className='buff-row';
      row.innerHTML='<label><input type="checkbox" id="buff-'+id+'">'+
        '<img src="'+skill.icon+'" width="30" height="30" loading="lazy" alt=""><span><small>'+job+'</small>'+name+'</span></label>'+
        (id===1220?'':'<label class="buff-level">'+(min===0?'補正':'SLv')+'<input type="number" id="buff-level-'+id+'" aria-label="'+name+(min===0?' 補正':' SLv')+'" min="'+min+'" max="'+max+'" step="1"></label>')+
        '<output></output>';
      const box=row.querySelector('[type=checkbox]'),input=row.querySelector('[type=number]');
      rows.push({skill,box,input,result:row.querySelector('output')});
      list.append(row);
      function change() {
        const lv=input?input.valueAsNumber:1;
        if (input && (!Number.isInteger(lv)||lv<min||lv>max)) {
          input.value=state.levels[id]??drafts.get(id)??(min===0?0:50);
          input.setCustomValidity(min+'～'+max+'の整数を入力してください');
          input.reportValidity();
          input.setCustomValidity('');
          box.checked=id in state.levels;
          return;
        }
        drafts.set(id,lv);
        const wasOn=id in state.levels;
        if (box.checked) {
          if (group && group!=='mirror') for (const other of skills) if (other.group===group) delete state.levels[other.id];
          state.levels[id]=lv;
          if (group==='mirror') state=normalize(state);
        } else delete state.levels[id];
        refresh(other=>other.id===id || (group && other.group===group));
        if (wasOn||box.checked) onChange();
      }
      box.onchange=change;
      if (input) input.onchange=change;
    }
    root.querySelector('#support-party').onchange=e=>{
      state.party=Number(e.target.value);
      refresh(skill=>partySkills.has(skill.id));
      onChange();
    };
    root.querySelector('#support-clear').onclick=()=>{
      state.levels={};
      refresh();
      onChange();
    };
    filter=root.querySelector('#support-filter');
    for (const job of new Set(skills.map(s=>s.job))) filter.add(new Option(job,job));
    filter.onchange=()=>{
      for (const {skill,box} of rows) {
        box.closest('.buff-row').hidden=filter.value==='active'?!box.checked:!!filter.value&&skill.job!==filter.value;
      }
    };
    refresh();
  }
  return {
    restore,mount,validate:normalize,
    damage(result) {
      if (!result || result.na || !(current.fire || current.dark)) return result;
      const mixed=result.mode==='mixed';
      const parts=mixed?[result.physical,result.wind]:[result];
      const rows=[];
      let added=0;
      const updated=parts.map((part,i)=>{
        const physical=mixed?i===0:part.mode==='phys';
        const amount=physical?current.fire:current.dark;
        if (!amount || !(part.expected>0)) return part;
        const hits=part.musketSpec ? Math.max(0,part.inputs.mainHits)+
          (part.inputs.extraScalePct>0?Math.max(0,part.inputs.extraHits):0) : Math.max(1,result.attackCount||1);
        const extra=amount*hits*(physical?1:part.hitChance/100);
        if (!(extra>0)) return part;
        rows.push([physical?'火付加（物理）':'闇追撃（魔法）',amount+'×'+hits+'発 → +'+round(extra)]);
        added+=extra;
        return {...part,expected:part.expected+extra};
      });
      if (!added) return result;
      if (mixed) return {...result,physical:updated[0],wind:updated[1],expected:result.expected+added,enchantRows:rows};
      const out={...updated[0],enchantRows:rows};
      const interval=result.mode==='phys'?result.timing.activationIntervalSec:Math.max(.001,result.interval);
      for (const key of ['dps','dpsPerHit']) if (result[key]!=null) out[key]=out.expected/interval;
      return out;
    },
    report() {
      return skills.filter(s=>s.id in state.levels).map(s=>({
        category:'支援スキル',slot:s.job,name:s.name,
        setting:(s.id===1220?'':(s.min===0?'補正 +':'SLv ')+state.levels[s.id])+
          (partySkills.has(s.id)?' PT '+state.party+'人':''),
        detail:describeValues(s.calc(state.levels[s.id],state.party))
      }));
    },
    pvpStats(stats) {
      if (![116,117,119,122,1256].some(id=>id in state.levels)) return stats;
      const adjusted=bonuses(state,true);
      const out={...stats};
      for (const [key,value] of Object.entries(adjusted)) {
        if (value!==current[key]) out[key]=round((stats[key]??0)-current[key]+value);
      }
      return out;
    },
    snapshot:()=>Object.keys(state.levels).length||state.party!==1?structuredClone(state):undefined,
    level:()=>Math.floor(current.level||0),
    apply(T,wind=false) {
      const active=wind && 64 in state.levels ? bonuses(state,false,true) : current;
      for (const [key,value] of Object.entries(active)) {
        if (key==='level' || (separate.has(key) && key!=='blockRate')) continue;
        T.sum[key]=(T.sum[key]||0)+value;
      }
    }
  };
}

