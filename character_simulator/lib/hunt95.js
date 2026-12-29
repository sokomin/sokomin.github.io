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

export function renderDamageUnits(box,r,hp,accuracy=100) {
  box.replaceChildren();
  if (!r || !valid(r.expected)) return;
  const main=r.physical ?? r;
  const damageAmount = n => n.toLocaleString('ja-JP',{maximumFractionDigits:1});
  const duration=main.timing?.durationSec;
  const count=r.attackCount ?? (duration ? null : 1);
  if (!Number.isInteger(count) || count<1) return;
  const row=(label,value)=>{
    const term=document.createElement('dt'), amount=document.createElement('dd');
    term.textContent=label;
    amount.textContent=value;
    box.append(term,amount);
  };
  const limited=r.singleHit || r.demonSorceressDirectOnly;
  const mixed=Boolean(r.physical);
  const type=r.mode==='magic'?'魔法':'物理';
  const scale=accuracy/100;
  const total=(mixed ? main.expected+r.wind.expected : r.expected)*scale;
  const sustained=duration && count>1 && !limited;
  if (valid(main.strong)) row(type+'強打・1段',damageAmount(main.strong/count));
  row(type+'平均・1段',damageAmount(main.expected*scale/count));
  if (mixed) {
    const basis={max:'最大',min:'最小',avg:'平均'}[r.wind.inputs?.dmgMode];
    row('直撃風平均・1段'+(basis?'（基礎値'+basis+'）':''),damageAmount(r.wind.expected*scale/count));
  }
  if (sustained) {
    row('初段平均',damageAmount(total/count));
    row('継続分平均（残り'+(count-1)+'段）',damageAmount(total-total/count));
  }
  row(limited?'直撃平均・1段':'1使用の直撃平均（'+count+'段）',damageAmount(total));
  row(r.windBladeDance?'追撃・風刃の舞':'別発動の追撃','合計に含めず');
  const cut=main.inputs?.mobCut, windCut=r.wind?.inputs?.mobCut;
  if (cut < 0 || (mixed && windCut < 0)) {
    const factor = n => fmt(1 - n / 100) + '倍';
    row('与ダメージ倍率', mixed && Number.isFinite(windCut) && cut!==windCut ?
      '物理 '+factor(cut)+' ／ 風 '+factor(windCut) : factor(cut));
  } else if (valid(cut)) row('敵カット',mixed && valid(windCut) && cut!==windCut ?
    '物理 '+fmt(cut)+'% ／ 風 '+fmt(windCut)+'%' : fmt(cut)+'%');
  if (valid(hp) && hp>0) {
    row('敵HP',fmt(hp));
    if (!limited) row('討伐目安・必要使用回数',total>0 && Number.isFinite(hp/total) ? fmt(Math.ceil(hp/total))+'回' : '—');
  }
}

export function createHunt(root,choose) {
  root.innerHTML='<strong>狩場判定</strong> <button type="button">敵を選ぶ</button><div role="status"></div><dl class="damage-units"></dl>'+
    '<details><summary>計算根拠・調整</summary><div></div>'+
    ['敵HP','カット%','追加命中係数%','初弾遅延ms','敵防御','全抵抗%（空欄で自動）'].map(label=>'<label>'+label+'<input type="number" min="0" step="any"></label>').join('')+
    '<button type="button">調整解除</button></details>';
  const fields=[...root.querySelectorAll('input')];
  const status=root.querySelector('[role]'), detail=root.querySelector('details div');
  root.querySelector('button').onclick=choose;
  let current,calculate;
  function reset(){
    fields[1].min = String(Math.min(0, current?.cut ?? 0));
    fields.forEach((f,i)=>f.value=[current?.hp,current?.cut,100,0,current?.def][i] ?? '');
  }
  function render(){
    const units=root.querySelector('dl');
    units.replaceChildren();
    detail.textContent='';
    root.querySelector('details').hidden=!current;
    if (!current) {status.textContent='マップと敵を選択してください';return;}
    const [hp,cut,accuracy,delay,def,res]=fields.map(f=>f.valueAsNumber);
    const phase=current.phase;
    const manual=fields.some((f,i)=>f.value!==String([current.hp,current.cut,100,0,current.def,''][i] ?? ''));
    const title=current.label+(manual?'（調整中）':'')+'\n'+(phase?'位相・5秒以内':'通常・ワンパン');
    const resist=fields[5].value==='' ? current.resist : Object.fromEntries(Object.keys(current.resist).map(k=>[k,res]));
    const data=Number.isFinite(cut) && cut>=Number(fields[1].min) && cut<=100 && !fields[5].validity.badInput ? calculate({...current,cut,def:valid(def)?def:null,resist}) : null;
    const plan=profile(data?.r,data?.low,accuracy,delay);
    const result=plan && !(phase && plan.limited) && hunt({...plan,hp,phase});
    if (!result) {
      status.textContent=title+' ｜ HP '+(valid(hp)?fmt(hp):'—')+'\n'+(data?.reason || (phase && plan?.limited?'連続使用の周期を算出できません':'敵条件・スキル・調整値を確認'));
      return;
    }
    renderDamageUnits(units,data.r,hp,accuracy);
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
    detail.textContent=(plan.limited?'':'討伐目安は敵HP÷1使用の平均（継続込み）を切り上げ。')+'発動開始を0秒とし、'+(phase?'5秒ちょうどまで再使用。':'1回の直撃のみ。持続の後続分を除外。')+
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
