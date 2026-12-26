(()=>{
'use strict';
const box=document.getElementById('npc-search'),get=s=>box.querySelector(s);
const input=get('input'),status=get('[role=status]'),more=get('.more'),list=get('.matches');
const norm=s=>s.normalize('NFKC').toLowerCase();
let pending,partial=false,results=[],offset=0,serial=0,words=[];
async function load(){
 if(!window.questDialoguePages)await new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='npc-dialogue-data.js';script.onload=resolve;script.onerror=reject;document.head.append(script);
 });
 const rows=[],docs=new Map(),updates=[];
 for(const [file,title,scenes] of window.questDialoguePages){
  const url='dialogue/'+file+'.html';
  for(const [id,heading,turns] of scenes){
   rows.push({url,title,id,heading,turns});
   turns.forEach((turn,i)=>turn.forEach((value,k)=>{
    if(value!==null)return;
    if(location.protocol==='file:'){partial=true;return}
    if(!docs.has(url))docs.set(url,fetch(url,{signal:AbortSignal.timeout(8000)}).then(r=>{
      if(!r.ok)throw Error();
      return r.text();
    }).then(s=>new DOMParser().parseFromString(s,'text/html')));
    updates.push(docs.get(url).then(doc=>{
      const node=Array.from(doc.getElementById(id).querySelectorAll('.turn')).filter(n=>n.querySelector('blockquote'))[i];
      if(!node.closest('.dialogue-window').textContent.includes(turn[1]))throw Error();
      const text=(k===2?node.querySelector('blockquote'):node.querySelectorAll('.choices li')[k-3]).textContent.trim();
      if(!text||(k>2&&!node.textContent.includes(turn[2])))throw Error();
      turn[k]=text;
    }).catch(()=>{partial=true}));
   }));
  }
 }
 await Promise.all(updates);
 return rows;
}
function excerpt(parent,text){
 const key=norm(text);
 const positions=words.map(w=>key.indexOf(w)).filter(i=>i>=0);
 let start=Math.max(0,(positions.length?Math.min(...positions):0)-32);
 const part=text.slice(start,start+145);
 if(start)parent.append('…');
 let i=0;
 while(i<part.length){
  const word=words.find(w=>norm(part.slice(i,i+w.length))===w);
  if(word){
   const mark=document.createElement('mark');mark.textContent=part.slice(i,i+word.length);parent.append(mark);i+=word.length;
  }else{const ch=String.fromCodePoint(part.codePointAt(i));parent.append(ch);i+=ch.length}
 }
 if(text.length>start+145)parent.append('…');
}
function show(){
 for(const {row,turn,text} of results.slice(offset,offset+12)){
  const card=document.createElement('article'),a=document.createElement('a'),sub=document.createElement('small'),p=document.createElement('p');
  a.href=row.url+'#'+encodeURIComponent(turn[0]||row.id);
  const label=document.createElement('strong');label.textContent=row.title.replace(/　赤石の民衆$/,'');
  sub.textContent=row.heading;a.append(label,sub);
  p.append(turn[1]+(text===turn[2]?'「':'への返答「'));excerpt(p,text);p.append('」');
  a.append(p);card.append(a);list.append(card);
 }
 offset+=12;more.hidden=offset>=results.length;
}
async function search(){
 const id=++serial,q=input.value.trim();
 list.replaceChildren();more.hidden=true;offset=0;results=[];
 if(!q){status.textContent='';return}
 status.textContent='会話を読み込んでいます…';
 try{
  const rows=await(pending??=load());
  if(id!==serial)return;
  words=[...new Set(norm(q).split(/\s+/).filter(Boolean))];
  for(const row of rows){
   const title=norm(row.title+' '+row.heading),need=words.filter(w=>!title.includes(w));
   let best=null,score=-1;
   for(const turn of row.turns){
    const fields=turn.slice(2).filter(Boolean),key=norm([turn[1],...fields].join(' '));
    if(!need.every(w=>key.includes(w)))continue;
    for(const text of fields){
         const value=norm(text),points=words.filter(w=>value.includes(w)).length;
     if(points>score){best={row,turn,text};score=points}
    }
    if(score===words.length)break;
   }
   if(best)results.push(best);
  }
  status.textContent=(results.length?'「'+q+'」に一致する場面 '+results.length+'件':'該当する会話がありません。短い言葉でもお試しください。')+(partial?' 一部の台詞・選択肢を読み込めませんでした。':'');
  show();
 }catch(e){pending=null;status.textContent='会話を読み込めませんでした。もう一度検索してください。'}
}
get('form').onsubmit=e=>{e.preventDefault();search()};
get('.hint button').onclick=e=>{input.value=e.target.textContent;search()};
more.onclick=show;
input.oninput=()=>{if(!input.value.trim())search()};
})();


