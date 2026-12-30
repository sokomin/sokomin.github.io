function matches(a,b){return a.reduce((n,v,i)=>n+(v===b[i]),0)}
function quant(rows,q=.5){
 const a=rows.map(r=>r[1]).sort((a,b)=>a-b), k=(a.length-1)*q, i=Math.floor(k)
 return Math.round(a[i]+(a[Math.ceil(k)]-a[i])*(k-i))
}
function estimate(rows,x){
 const close=rows.filter(r=>matches(r[2],x)>=2)
 return new Set(close.map(r=>String(r[2]))).size>=3 ? [quant(close,.25),quant(close),quant(close,.75),close.length] : null
}
function strongTitles(extra){
 return extra.split(' / ').slice(1).filter(t=>t.includes('スキルレベル+7')||t.includes('+1/レベル 2')).length
}
function displayOP(text){
 return text.replace(/スキルレベル\+7(?!\d)/g,'RSULT')
  .replace(/(力|知識|敏捷|健康|カリスマ|知恵|運) \+1\/レベル (\d+)/g,'$1比率1/$2')
}
function quote(model,x,titles=0,strong=0){
 if(!model||!Array.isArray(x)||x.length!==3||!Number.isInteger(titles)||!Number.isInteger(strong)||!(model.titles[titles]?.[strong]>=3))return null
 const terms=x.map((v,i)=>Number.isInteger(v)&&model.values[i][v])
 if(terms.some(t=>!t||t[1]<3||t[2]<1))return null
 const logPrice=model.offset+model.title*titles+model.premium*strong+terms.reduce((a,t)=>a+t[0],0)
 const raw=Math.max(1,Math.round(Math.exp(logPrice)))
 if(raw>model.maximum)return null
 const evidence=titles===0&&model.firstEvidence?.[x[0]]
 const adjust=evidence&&raw<evidence[0]
 const peer=model.cross?.[x[0]]
 const cross=!titles&&!evidence&&peer?.[0]>raw&&peer[3].some((ids,j)=>ids.includes(x[j+1]))
 const center=adjust?Math.round((raw+evidence[0])/2):cross?peer[0]:raw
 const price=d=>Math.max(1,Math.round(Math.exp((adjust||cross?Math.log(center):logPrice)+d)))
 return [price(Math.min(0,model.spread[0])),center,price(Math.max(0,model.spread[1])),model.n,adjust?evidence:null,cross]
}
function opPrice(ref,world,x){
 if(!ref||!Array.isArray(x)||x.length!==3||!['b','v','s'].includes(world))return null
 const ids=x.map((v,i)=>Number.isInteger(v)?ref.indices[i][v]:undefined)
 if(ids.some(i=>i===undefined))return null
 const values=ids.map(i=>ref.prices[world][i])
 let amount=Math.max(...values)
 for(const [left,right,multiplier] of ref.rules){
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   if(i!==j&&left.includes(ids[i])&&right.includes(ids[j])){
    amount=Math.max(amount,multiplier*Math.max(values[i],values[j]))
   }
  }
 }
 return Math.max(1,Math.round(amount||ref.base[world]))
}
function related(ref,world,rows,x,same){
 const ids=opts=>opts.map((v,i)=>ref.indices[i][v])
 const selected=ids(x)
 const price=i=>ref.prices[world][i]
 const top=Math.max(...selected.map(price))
 const main=selected.filter(i=>price(i)===top)
 function similarity(row){
  const rest=ids(row[2]), missing=[]
  const common=main.some(v=>rest.some(i=>Math.floor(i/3)===Math.floor(v/3)))
  let score=0,shared=0
  for(const v of selected){
   const j=rest.indexOf(v)
   if(j===-1)missing.push(v)
   else {rest.splice(j,1);score+=4;shared++}
  }
  for(const v of missing){
   const j=rest.findIndex(y=>Math.floor(y/3)===Math.floor(v/3))
   if(j!==-1){rest.splice(j,1);score++;shared++}
  }
  if(shared<2&&(!common||rest.some(i=>price(i)>top)))return 0
  return score+(common?5:0)
 }
 return rows.map(row=>({row,score:similarity(row)})).filter(a=>a.score>0)
  .sort((a,b)=>b.score-a.score||matches(b.row[2],x)-matches(a.row[2],x)||
    Number(same(b.row))-Number(same(a.row))||b.row[0].localeCompare(a.row[0]))
  .slice(0,6).map(a=>a.row)
}
if(typeof document==='undefined') module.exports={estimate,quant,matches,quote,strongTitles,opPrice,related,displayOP}
else {
 const el=id=>document.getElementById(id), selects=[0,1,2].map(i=>el('op'+i))
 const list=(node,values)=>node.replaceChildren(...values.map(t=>new Option(displayOP(t),t)))
 list(el('ring'),Object.keys(rings))
 el('ring').value='熱風のリング'
 let rows,pool,model
 const title=el('titles')
 for(let n=0;n<=3;n++)for(let h=0;h<=n;h++){
  title.add(new Option(n?n+'個（うちRSULT・比率1/2が'+h+'個）':'なし',n+','+h))
 }
 function choose(row){
  const x=row?.[2]||[0,0,0]
  title.value=row?row[4]+','+strongTitles(row[3]):'0,0'
  selects.forEach((s,i)=>s.selectedIndex=x[i])
  show()
 }
 function reset(){
  const d=rings[el('ring').value]
  pool=d.pool; rows=d[el('world').value]
  model=d.models[el('world').value]
  selects.forEach((s,i)=>list(s,pool[i]))
  choose(rows.find(r=>rows.some(y=>r[3]===y[3]&&matches(y[2],r[2])===2&&y[1]!==r[1]))||rows.find(r=>rows.some(y=>matches(y[2],r[2])===2&&y[1]!==r[1]))||rows[0])
 }
 function show(){
  const x=selects.map(s=>s.selectedIndex)
  const [n,h]=title.value.split(',').map(Number)
  const same=r=>r[4]===n&&strongTitles(r[3])===h
  const ref=rings[el('ring').value].reference
  const e=quote(model,x,n,h), amount=opPrice(ref,el('world').value,x)
  const summary='OPの目安 '+amount+'本'+(n?'（称号抜き）':'')
  el('band').textContent=e?'推定 '+e[1]+'本（目安 '+e[0]+'～'+e[2]+'本）':summary
  el('reference').hidden=!e||e[1]===amount
  el('reference').textContent=el('reference').hidden?'':summary
  const near=related(ref,el('world').value,rows,x,same)
  el('nearby').hidden=!near.length
  el('examples').replaceChildren(...near.map(row=>{
   const [date,price,y,extra]=row
   const btn=document.createElement('button')
   btn.textContent=date+'　'+price+' 本\n'+y.map((v,i)=>(x[i]===v?'':'【差】')+displayOP(pool[i][v])).join(' ／ ')+'\n基本性能・称号　'+displayOP(extra)
   btn.onclick=()=>choose(row)
   return btn
  }))
 }
 title.onchange=show
 el('ring').onchange=el('world').onchange=reset
 for(const s of selects)s.onchange=show
 el('judge').onclick=show
 reset()
}

