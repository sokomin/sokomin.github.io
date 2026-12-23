const valid = n => Number.isFinite(n) && n >= 0;
const fmt = n => n.toLocaleString('ja-JP',{maximumFractionDigits:2});

export function hunt({hp,phase,cycle,events}) {
  if (!valid(hp) || !hp || !events?.length || (phase && (!valid(cycle) || cycle < 1))) return null;
  let floor=0, mean=0, perfect=0, impacts=0;
  for (const {at,kind,min,expected,hit,chance=1} of events) {
    if (![at,min,expected,hit,chance].every(valid) || hit>1 || chance>1) return null;
    if (!phase && kind==='tick') continue;
    const n = phase ? (at>5000 ? 0 : 1+Math.floor((5000-at)/cycle)) : 1;
    impacts+=n;
    if (hit===1 && chance===1) floor+=min*n;
    perfect+=expected*chance*n;
    mean+=expected*chance*hit*n;
  }
  if (![floor,mean,perfect].every(valid)) return null;
  return {floor,mean,impacts,guaranteed:floor-hp,average:mean-hp,hitGain:perfect-mean};
}

export function profile(r,low,accuracy,delay) {
  if (!r || !low || !valid(accuracy) || accuracy>100 || !valid(delay)) return null;
  const p=r.physical || r, t=p.timing;
  const count=r.attackCount ?? (t?.durationSec ? null : 1);
  if (!Number.isInteger(count) || count<1) return null;
  const duration=t?.durationSec || 0;
  const step=duration && count>1 ? t.hitIntervalSec ?? duration/(count-1) : 0;
  const cycle=Math.max(t?.activationIntervalSec ?? r.interval, duration)*1000;
  if (!Number.isFinite(cycle) || cycle<=0) return null;
  const events=[];
  const parts=r.physical ? [[p,low.physical],[r.wind,low.wind]] : [[r,low]];
  for (const [part,base] of parts) {
    if (!base || !valid(base.normal) || !valid(part.expectedOnHit ?? part.expected)) return null;
    const hit=(part.hitChance ?? 100)/100*accuracy/100;
    const hits=step ? count : 1;
    for(let i=0;i<hits;i++) events.push({
      at:delay+Math.round(i*step*1e6)/1000, kind:duration && i ? 'tick':'attack',
      min:base.normal/hits,expected:(part.expectedOnHit ?? part.expected)/hits,hit
    });
  }
  return {events,cycle:Math.round(cycle*1000)/1000,count,duration,ct:t?.effectiveCooldownSec ?? r.effectiveCooldownSec,
    limited:r.singleHit || r.demonSorceressDirectOnly};
}

export function createHunt(root,choose) {
  root.innerHTML='<strong>狩場判定</strong> <button type="button">敵を選ぶ</button><div role="status"></div>'+
    '<details><summary>計算根拠・調整</summary><div></div>'+
    ['敵HP','カット%','追加命中係数%','初弾遅延ms','敵防御','全抵抗%（空欄で自動）'].map(label=>'<label>'+label+'<input type="number" min="0" step="any"></label>').join('')+
    '<button type="button">調整解除</button></details>';
  const fields=[...root.querySelectorAll('input')];
  const status=root.querySelector('[role]'), detail=root.querySelector('details div');
  root.querySelector('button').onclick=choose;
  let current,calculate;
  function reset(){
    fields.forEach((f,i)=>f.value=[current?.hp,current?.cut,100,0,current?.def][i] ?? '');
  }
  function render(){
    detail.textContent='';
    root.querySelector('details').hidden=!current;
    if (!current) {status.textContent='マップと敵を選択してください';return;}
    const [hp,cut,accuracy,delay,def,res]=fields.map(f=>f.valueAsNumber);
    const phase=current.phase;
    const manual=fields.some((f,i)=>f.value!==String([current.hp,current.cut,100,0,current.def,''][i] ?? ''));
    const title=current.label+(manual?'（調整中）':'')+'\n'+(phase?'位相・5秒以内':'通常・ワンパン')+' ｜ HP '+(valid(hp)?fmt(hp):'—');
    const resist=fields[5].value==='' ? current.resist : Object.fromEntries(Object.keys(current.resist).map(k=>[k,res]));
    const data=valid(cut)&&cut<=100 && !fields[5].validity.badInput ? calculate({...current,cut,def:valid(def)?def:null,resist}) : null;
    const plan=profile(data?.r,data?.low,accuracy,delay);
    const result=plan && !(phase && plan.limited) && hunt({...plan,hp,phase});
    if (!result) {
      status.textContent=title+'\n'+(data?.reason || (phase && plan?.limited?'連続使用の周期を算出できません':'敵条件・スキル・調整値を確認'));
      return;
    }
    const {floor,mean,guaranteed,average,hitGain}=result;
    const gap=n=>n===0?'同値':(Math.abs(n)<0.01?'0.01未満':fmt(Math.abs(n)))+(n<0?'不足':'余裕');
    const factors=[];
    if (average<0 && (def>0 || cut>0 || Object.values(resist).some(v=>v>0))) {
      const compare=(label,change)=>{
        const other=calculate({...current,cut,def,resist,...change});
        const alt=profile(other?.r,other?.low,accuracy,delay);
        const delta=(alt && hunt({...alt,hp,phase})?.mean)-mean;
        if(delta>0) factors.push([label,delta]);
      };
      if(def>0) compare('防御0',{def:0});
      if(cut>0) compare('カット0%',{cut:0});
      if(Object.values(resist).some(v=>v>0)) compare('正の抵抗0%',{resist:Object.fromEntries(Object.entries(resist).map(([k,v])=>[k,v>0?0:v]))});
    }
    const best=factors.sort((a,b)=>b[1]-a[1])[0];
    status.textContent=[title,'確定下限 '+fmt(floor)+'（'+gap(guaranteed)+'）',
      '期待 '+fmt(mean)+'（'+gap(average)+'）',
      guaranteed>=0?'確定達成':average>=0?'期待達成・確定に届かず':'期待値不足',
      best?best[0]+'で期待 +'+fmt(best[1]):'',
      guaranteed<0 && hitGain>0?'全弾命中で期待 +'+fmt(hitGain):''].filter(Boolean).join('\n');
    detail.textContent='発動開始を0秒とし、'+(phase?'5秒ちょうどまで再使用。':'1回の直撃のみ。持続の後続分を除外。')+
      '基本SLv '+data.skillLv+'・'+plan.count+'段・CT '+fmt(plan.ct ?? 0)+'秒・周期 '+fmt(plan.cycle)+'ms。'+
      (plan.duration?'持続 '+fmt(plan.duration)+'秒、間隔指定なしは始点〜終点に等分、重複なし。':'各段は同時着弾と仮定。')+
      '防御 '+(valid(def)?fmt(def):'—')+'。武器・魔法の最小通常値と平均基礎値での会心込み期待。物理100%・魔法は計算命中率を基に両方へ追加係数を乗算。別発動の追撃は除外。';
  }
  root.oninput=render;
  root.querySelector('details button').onclick=()=>{reset(); render();};
  return (enemy,calc)=>{
    calculate=calc;
    if (JSON.stringify(enemy)!==JSON.stringify(current)) {current=enemy; reset();}
    render();
  };
}
