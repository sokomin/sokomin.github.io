const ranks = ['N','R','HR','SR','LR','GR'];
const bonuses = [
  [[0,0],[1,1],[2,1],[3,1]], [[0,0],[1,1],[2,1],[3,2]],
  [[0,0],[1,1],[2,2],[3,2]], [[0,0],[1,1],[2,1],[3,2],[4,3],[6,5]],
  [[0,0],[5,4],[6,4],[7,5],[9,6],[10,8]], [[0,0],[0,5],[0,6],[0,7],[0,8],[0,10]]
];
const roles = ['main','sub1','sub2','sub3'];
const stats = ['str','int','agi','luc','con'];
const format = 'rs-creature-formation';
function check(ok) {
  if (!ok) throw Error('編成JSONの形式、個体、育成値を確認してください。');
}
function fields(value, keys) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k=>Object.hasOwn(value,k)));
}
function integer(v,max) { check(Number.isInteger(v) && v>=0 && v<=max); }

export function plainSlot(id) {
  const fill = (keys,v)=>Object.fromEntries(keys.map(k=>[k,v]));
  return {id,baseRank:null,level:null,statAlloc:fill(stats,0),goldenMedals:fill(stats,false),
    transcend:0,awaken:fill(roles,0),override:fill(roles.slice(1),null)};
}
export function decode(data, db) {
  fields(data,['format','version','slots']);
  check(data.format===format && data.version===1 && Array.isArray(data.slots) &&
    data.slots.length===4 && data.slots.some(Boolean));
  const subs=new Set();
  return Array.from(data.slots,(s,i)=>{
    if(s===null) return null;
    fields(s,Object.keys(plainSlot(null)));
    check(typeof s.id==='string' && /^\d{4}$/.test(s.id));
    const c=db.creatures[s.id], rank=ranks.indexOf(c?.rank), base=s.baseRank===null?rank:ranks.indexOf(s.baseRank);
    check(rank>=0 && base>=rank && (base===rank || base<=4));
    if(i){check(!subs.has(s.id));subs.add(s.id);}
    integer(s.transcend,bonuses[rank].length-1);
    const max=[60,70,80,90,100,120][base]+[2,2,2,2,4,5][rank]*s.transcend;
    if(s.level!==null){integer(s.level,max);check(s.level>0);}
    fields(s.statAlloc,stats);fields(s.goldenMedals,stats);
    let budget=((s.level??max)-1)*Math.min(5,base+1);
    for(const k of stats){
      integer(s.statAlloc[k],budget);budget-=s.statAlloc[k];check(typeof s.goldenMedals[k]==='boolean');
    }
    fields(s.awaken,roles);fields(s.override,roles.slice(1));
    const cap=Math.min(5,rank+1)*2;
    for(const k of roles){
      integer(s.awaken[k],k==='main'?cap*2:cap);
      if(k==='main')continue;
      const id=s.override[k];
      check(id===null || (typeof id==='string' && /^\d+$/.test(id) && Object.hasOwn(db.passives,id)));
    }
    if(!c.sub3 && (s.override.sub3!==null || s.awaken.sub3)){
      check(s.override.sub3!==null && roles.slice(0,3).every(k=>!c[k]?.lv || s.awaken[k]===(k==='main'?cap*2:cap)));
    }
    return s;
  });
}
export function passive(slot,role,db){
  const c=db.creatures[slot.id], main=role==='main', raw=c[role], id=slot.override[role]??raw?.id;
  if(id==null)return null;
  let baseLv=raw?.lv??c.sub1.lv;
  if(!main && slot.baseRank && slot.baseRank!==c.rank){
    const table=Number(db.passives[id]?.rank)===1?[null,null,3,5,10]:[4,8,12,16,20];
    baseLv=table[ranks.indexOf(slot.baseRank)]??baseLv;
  }
  if(!(baseLv>0))return null;
  return {passiveId:String(id),baseLv,awakenLv:slot.awaken[role],
    transcendLv:bonuses[ranks.indexOf(c.rank)][slot.transcend][main?0:1]};
}
export function plan(slots, inventory, serialize, effectiveLevel) {
  const next=inventory.slice(), used=new Set();
  const keyOf=slot=>JSON.stringify({...serialize(slot),level:effectiveLevel(slot)});
  let added=0;
  const equipped=slots.map(slot=>{
    if(!slot)return null;
    const key=keyOf(slot);
    let index=next.findIndex((entry,i)=>entry && !used.has(i) && keyOf(entry)===key);
    if(index<0){
      index=next.findIndex(entry=>!entry);
      if(index<0)throw Error('保管枠に空きがありません。');
      next[index]=serialize(slot);added++;
    }
    used.add(index);
    return next[index];
  });
  return {inventory:next,slots:equipped,added};
}

export function mount(host, api) {
  const button=(name,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;
    b.style.cssText='min-height:36px;padding:4px 10px;margin:4px 6px 4px 0;font-size:14px';
    return b;
  };
  const file=document.createElement('input');
  file.type='file';file.accept='.json,application/json';file.hidden=true;
  const status=document.createElement('div'), preview=document.createElement('div');
  status.setAttribute('role','status');
  let seq=0;
  function reset(message=''){
    seq++;preview.replaceChildren();status.textContent=message;file.value='';
  }
  const fail=e=>reset(e instanceof SyntaxError?'JSONを読み取れません。':e.message);
  preview.style.cssText='line-height:1.7;overflow-wrap:anywhere;text-align:left';
  const save=button('編成を保存',()=>{
    reset();
    try{
      const data={format,version:1,slots:api.current()};
      if(!data.slots.some(Boolean))throw Error('保存する個体を選んでください。');
      decode(data,api.db);
      const link=document.createElement('a');
      link.download='creature-formation.json';
      link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    }catch(e){fail(e);}
  });
  const load=button('編成を比較',()=>{reset();file.click();});
  file.onchange=async()=>{
    const input=file.files[0];reset();if(!input)return;
    const token=seq;
    try{
      if(input.size>32768)throw Error('編成JSONは32KB以内です。');
      const slots=decode(JSON.parse(await input.text()),api.db);
      if(token!==seq)return;
      const before=api.current(), key=api.key();
      const name=s=>s?api.db.creatures[s.id].name:'空き';
      const rows=slots.map((s,i)=>(i?'サブ'+i:'メイン')+'　'+name(before[i])+' → '+name(s));
      const levels=team=>new Map(globalThis.CreaturePassiveCalc.aggregate(team,(s,r)=>passive(s,r,api.db)).map(v=>[v.passiveId,v.slv]));
      const a=levels(before),b=levels(slots);
      for(const id of new Set([...a.keys(),...b.keys()]))if(a.get(id)!==b.get(id))
        rows.push(api.db.passives[id].name+'　Lv'+(a.get(id)||0)+' → '+(b.get(id)||0));
      const result=await api.compare(slots);
      if(token!==seq)return;
      const changed=()=>api.key()!==key;
      if(changed())throw Error('条件が変わりました。もう一度比較してください。');
      for(const text of [...rows,...result.lines]){
        const row=document.createElement('div');row.textContent=text;preview.append(row);
      }
      preview.append(button('編成を適用',async()=>{
        if(changed())return reset('条件が変わりました。もう一度比較してください。');
        reset();
        try{await result.apply();status.textContent='編成を適用しました。';}catch(e){fail(e);}
      }),button('取消',()=>reset()));
    }catch(e){if(token===seq)fail(e);}
  };
  host.replaceChildren(save,load,file,status,preview);
}
