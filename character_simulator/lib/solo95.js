export const bosses = [
  {name:'ヒペリオン', expanded:true, image:'01b4', limit:1800, map:'太陽の関門', form:'本体', hp:400e9, def:4998000, res:150, cut:99.5, url:'hyperion', pause:'回避・移動', danger:'最大HP90%の一撃・連続5%'},
  {name:'ラリカ', expanded:true, image:'01f9', limit:1800, map:'鏡の宮殿', form:'登場時のゲージ', hp:202e9, def:9690000, res:140, cut:99.5, url:'larica', pause:'段階移行・鏡・分身', danger:'光・水・物理／HP吸収なし'},
  {name:'ヌケロン', image:'01ef', limit:1800, map:'クリペの墓', form:'本体', hp:10e12, def:10251000, res:350, cut:99.5, url:'nukeron', pause:'移動・段階移行', danger:'HP吸収・心臓不可。属性抵抗はマップ補正前の値'},
  {name:'エルシュカ', image:'01c6', limit:600, map:'静寂の星棺', form:'2形態合計', hp:4004e9, def:20000160, res:150, cut:99.5, cut2:99.75, url:'elshuka', pause:'回避・段階移行', danger:'各形態のHPは総HPの半分。討伐時間は両形態の合計'},
  {name:'タビアクート', image:'0172', limit:1800, group:'精鋭討伐', level:1250, down:35, attr:100, map:'ヤティカヌの深層部', form:'初級・2段階', hp:2702492220, def:81792, res:520, cut:90, url:'eliteboss', folder:'secret', pause:'回避・段階移行', danger:'泡の連続被弾に注意'},
  {name:'アスタロト', image:'0137', limit:1800, group:'ウィークリー討伐', level:800, down:25, attr:40, map:'アスタロトの洞窟', form:'本体・基礎HP', hp:4445010, def:67895, res:242, cut:0, url:'areaboss_astaroth', pause:'移動・回避', danger:'Lv800の基礎HPを使用。戦闘倍率は含まない'}
];

const valid = x => Number.isFinite(x) && x >= 0;
export function estimate({limit=1800,hp,dps,immune,transition,life,peak,incoming,recovery}) {
  const delay = valid(immune) && valid(transition) ? immune + transition : null;
  const budget = delay == null ? null : limit - delay;
  const required = valid(hp) && hp > 0 && budget > 0 ? hp / budget : null;
  const delta = required != null && valid(dps) ? dps - required : null;
  const duration = delay != null && valid(hp) && hp > 0 && valid(dps) && dps > 0 ? hp/dps + delay : null;
  const margin = duration == null ? null : limit-duration;
  const onTime = budget != null && budget <= 0 ? false : delta == null ? null : delta >= 0;
  const burst = valid(life) && valid(peak) ? life-peak : null;
  const reserve = valid(life) && valid(incoming) && valid(recovery) && duration != null
    ? life - Math.max(0,incoming-recovery)*duration : null;
  const alive = (burst != null && burst<=0) || (reserve != null && reserve<=0) ? false
    : burst == null || reserve == null ? null : true;
  return {required,delta,duration,margin,onTime,alive,burst,reserve};
}

const fmt = n => Number.isFinite(n) ? n.toLocaleString('ja-JP',{maximumFractionDigits:2}) : '—';
const seconds = n => Math.abs(n)>=1e7 ? (n/1e8).toLocaleString('ja-JP',{maximumFractionDigits:4})+'億' : fmt(n);
const signed = n => n>0 ? '+'+fmt(n) : fmt(n);
export function createSoloReview(root, skill, calculate) {
  const panels = bosses.map(b=>{
    const panel=document.createElement('section');
    const levelMin=b.level??1250;
    const heading='<img width="44" height="44" alt="" src="https://sokomin.github.io/monster/design/image/monster/'+b.image+'0000.png">'+
      '<strong>'+b.name+' ・ '+b.form+'<small>'+(b.group??'位相ボス')+' ｜ '+b.limit/60+'分（'+b.limit+'秒）</small></strong>';
    const fields=[
      ['hp','総HP',b.hp],['def','防御',b.def],['res','属性抵抗%',b.res],['cut',b.cut2 == null ? 'カット%' : '第1形態カット%',b.cut],
      ...(b.cut2 == null ? [] : [['cut2','第2形態カット%',b.cut2]]),
      ['immune','無敵 秒',0],['transition',b.pause+' 秒',0],
      ['peak','最大被弾HP',''],['incoming','平均被ダメ/秒',''],['recovery','自己回復/秒','']
    ];
    panel.innerHTML='<div role="status"></div>'+
      '<details><summary>'+b.map+' ｜ 条件・調整</summary><div></div>'+
      fields.map(([key,label,value])=>'<label>'+label+' <input type="number" step="any" min="0" data-field="'+key+'" value="'+value+'"></label>').join('')+
      '<button type="button">調整解除</button> <a href="../'+(b.folder??'monster')+'/'+b.url+'.html">'+b.name+'攻略</a></details>';
    const fold=b.expanded ? null : document.createElement('details');
    if (fold) {
      fold.innerHTML='<summary class="solo-heading">'+heading+'</summary>';
      fold.append(panel);
      root.append(fold);
      fold.addEventListener('toggle',()=>{if(fold.open)update();});
    } else {
      panel.insertAdjacentHTML('afterbegin','<div class="solo-heading">'+heading+'</div>');
      root.append(panel);
    }
    const inputs=[...panel.querySelectorAll('input')];
    panel.querySelector('button').onclick=()=>{ for(const i of inputs)i.value=i.defaultValue; update(); };
    return ()=>{
      if (fold && !fold.open) return;
      const v=Object.fromEntries(inputs.map(i=>[i.dataset.field,i.valueAsNumber]));
      const manual=inputs.some(i=>i.value!==i.defaultValue || i.validity.badInput);
      const cutsValid=valid(v.cut)&&v.cut<=100&&(b.cut2==null || (valid(v.cut2)&&v.cut2<=100));
      const enemy=valid(v.def)&&valid(v.res)&&cutsValid;
      const result=enemy ? calculate(v,b) : {reason:'敵条件を入力'};
      const {life,reason,level,interval,nonOverlap}=result;
      let dps=result.dps;
      if (b.cut2!=null && valid(dps)) {
        const second=calculate({...v,cut:v.cut2},b).dps;
        dps=!valid(second) ? null : dps && second ? 2/(1/dps+1/second) : 0;
      }
      const r=estimate({limit:b.limit,...v,dps,life});
      const time=r.duration==null ? (dps===0 ? '攻撃不能' : '時間 —')
        : seconds(r.duration)+'秒（'+(r.onTime?'余裕 ':'超過 ')+seconds(Math.abs(r.margin))+'秒）';
      const survival=r.alive==null?'最大被弾・被ダメ・回復を入力':r.alive?'入力内で維持'
        : r.burst!=null && r.burst<=0?'一撃にHP '+fmt(Math.floor(-r.burst)+1)+'不足':'回復不足';
      panel.querySelector('[role]').textContent=[
        time+' ／ '+(manual?'手動・':'')+(cutsValid?'カット率 '+v.cut+'%'+(b.cut2==null?'':' → '+v.cut2+'%'):'カット率を入力'),
        '実効DPS '+fmt(dps)+' ／ 必要 '+fmt(r.required),
        'DPS差 '+signed(r.delta),
        '生存 '+survival,
        [level<levelMin?'入場Lv不足':null,reason,!valid(v.hp)||!v.hp||!valid(v.immune)||!valid(v.transition)?'HP・時間を入力':null,
          r.delta<0?'火力不足':null, valid(v.immune)&&valid(v.transition)&&v.immune+v.transition>=b.limit?'攻撃時間なし':null, r.onTime && r.alive && level>=levelMin && !b.group ? '数値目標内・ギミック別' : null].filter(Boolean).join(' ／ ')
      ].join('\n');
      panel.querySelector(':scope > details > div').textContent='Lv'+levelMin+'・能力低下'+(b.down??30)+'% ／ 基本SLv '+(result.skillLv||'—')+' ／ HP '+fmt(life)+' ／ 攻撃周期（CT込）'+fmt(interval)+'秒'+(nonOverlap?'（重ね掛けなし）':'')+' ／ '+b.danger;
    };
  });
  function update(){for(const render of panels)render();}
  root.addEventListener('input',update);
  skill.addEventListener('change',update);
  return update;
}
