import { serializeSession, validateSessionData } from './persistence.js';

export const limit = 128 * 1024;
const keys = ['str','agi','con','int','wiz','chs','luc'];
const slots = ['weapon','sub_weapon','neck','head','back_ear','waist','hand','body','foot',
  ...Array.from({length:10}, (_,i) => 'ring_' + i)];
function check(ok) {
  if (!ok) throw Error('共有データの形式・版・装備を確認してください。');
}
const integer = (n,min,max) => Number.isInteger(n) && min <= n && n <= max;
const number = n => Number.isFinite(n) && Math.abs(n) <= 1e15;
const text = s => typeof s === 'string' && s.length <= 512 && !/[\x00-\x1f]/.test(s);
const flag = x => typeof x === 'boolean';
const code = x => text(x) || number(x);
const list = (type,max) => ({type,max});
const option = {
  npcEnhancement:{stage:number,stat:code,marketSlot:code},
  familyId:number, value:number, addValue:number, divisor:number, jobIdx:number,
  rowId:code, name:text, opId:number, revisions:list(number,3),
  displayOnly:flag, seirenSel:code, seirenName:text, seirenTier:code,
};
const conversion = {key:code,name:text,value:number,converter:text,id:code,grade:code,tier:code,stage:number};
const nxConversion = {
  ...conversion,
  value: x => number(x) || (text(x) && /^[1-9]\d*\/[1-9]\d*$/.test(x) && x.split('/').every(n => number(Number(n))))
};
const equipment = {
  itemId:n => integer(n,0,1e7), equippedSlot:s => slots.includes(s),
  revisions:list(number,3), exRevision:number, durabilityRevision:number,
  ops:list(option,3), daybreak:flag, nxActive:flag, seirenStage:n => integer(n,1,15),
  seirenOps:list(option,5), nxUnlockedCount:n => integer(n,0,4),
  nxUnlockedOps:list(nxConversion,4), bfop:conversion, ultLv:number, incusedRingLv:number,
  arcana:{table:text,key:code,tier:number}, scroll:{type:code,id:code,stage:number},
  nonstandard:{grade:text,slotCount:number,ops:list(conversion,5),openConverter:text,openOps:list(conversion,5)},
  customBaseOps:list({source:text,nsName:text,nsTier:code,nsMin:number,nsMax:number,
    ultKey:code,abrKey:code,abrTier:code,arcanaKey:code,arcanaTier:code,arcanaTable:text,
    familyId:number,opId:number,statId:code,stats:list(code,16),value:number,vals:list(number,16),
    addValue:number,divisor:number,isDisplayOnly:flag},5)
};


function project(value, schema, sending) {
  if (typeof schema === 'function') {
    check(schema(value));
    return value;
  }
  if (schema.max) {
    check(Array.isArray(value) && value.length <= schema.max);
    return value.map(x => x === null ? null : project(x,schema.type,sending));
  }
  check(value && typeof value === 'object' && !Array.isArray(value));
  const out = {};
  for (const [k,x] of Object.entries(value)) {
    if (!Object.hasOwn(schema,k)) { check(sending); continue; }
    if (x == null && sending) continue;
    out[k] = project(x,schema[k],sending);
  }
  return out;
}

export function makeShare({character:c, inventory}, stats) {
  const data = {v:'rs-share-1',job:c.job,level:c.realLv,rebirth:c.rebirth,grace:c.grace,
    base:keys.map(k => c.base[k]), stats,
    equipment:inventory.filter(x => x.equippedSlot != null).map(x => project(x,equipment,true))};
  return parseShare(JSON.stringify(data));
}

export function parseShare(raw) {
  check(typeof raw === 'string' && raw.length <= limit && new TextEncoder().encode(raw).length <= limit);
  const d = project(JSON.parse(raw), {
    v:x => x === 'rs-share-1',job:n => integer(n,0,25),level:n => integer(n,1,2000),
    rebirth:n => integer(n,0,5),grace:n => integer(n,-1,5),
    base:list(number,7),stats:list(code,11),equipment:list(equipment,19)
  },false);
  check(Object.keys(d).length === 8 && d.base.length === 7 && d.base.every(number)
    && d.stats.length === 11 && d.stats.every((x,i) => i === 9
      ? typeof x === 'string' && /^-?[\d.]+(?:～-?[\d.]+)?$/.test(x) : number(x)));
  const used = new Set();
  for (const item of d.equipment) {
    check(item && item.itemId != null && item.equippedSlot && !used.has(item.equippedSlot));
    used.add(item.equippedSlot);
  }
  return d;
}

export function duplicate(d,gender) {
  const session = serializeSession({job:d.job,realLv:d.level,gender,
    stats:{base:Object.fromEntries(keys.map((k,i)=>[k,d.base[i]]))}}, {items:()=>[]}, d);
  session.inventory = d.equipment.map((x,slotIndex) => ({...structuredClone(x),slotIndex}));
  return validateSessionData(session);
}

function buildLink(bytes,href,marker) {
  const u = new URL(href);
  u.search = u.hash = '';
  if (!/^https?:$/.test(u.protocol)) return {link:null};
  u.hash = 'share=' + marker;
  
  const length = u.href.length + Math.ceil(bytes.length * 4 / 3);
  if (length > 2000) return {link:null,length};
  const link = u.href + btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  return {link,length};
}

export function encodeLink(d,href) {
  return buildLink(new TextEncoder().encode(JSON.stringify(d)),href,'').link;
}

export async function shareLink(d,href) {
  return (await shareLinkInfo(d,href)).link;
}


const longKeys = new Map(Object.entries({
  A:'revisions', B:'familyId', C:'value', D:'rowId', E:'daybreak', F:'nxActive',
  G:'seirenStage', H:'seirenOps', I:'seirenSel', J:'seirenName', K:'seirenTier',
  L:'bfop', M:'id', N:'grade', O:'tier', P:'nxUnlockedCount', Q:'arcana', R:'table',
  S:'key', T:'customBaseOps', U:'source', V:'arcanaKey', W:'arcanaTier', X:'arcanaTable',
  Y:'isDisplayOnly', Z:'nxUnlockedOps', a:'converter', b:'scroll', c:'type', d:'stage',
  e:'addValue', f:'divisor', g:'incusedRingLv'
}));
const shortKeys = new Map([...longKeys].map(([key,name])=>[name,key]));
function renameFields(value, names) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key,v])=>{
    check(!names.has(key) || !Object.hasOwn(value,names.get(key)));
    return [names.get(key) ?? key,v];
  }));
}
async function compressedLink(bytes,href,marker) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
  return buildLink(new Uint8Array(await new Response(stream).arrayBuffer()),href,marker);
}

export async function shareLinkInfo(d,href) {
  const bytes = new TextEncoder().encode(JSON.stringify(d));
  if (bytes.length > limit) return {link:null};
  const plain = buildLink(bytes,href,'');
  if (plain.link || typeof CompressionStream !== 'function') return plain;
  try {
    const original = await compressedLink(bytes,href,'z1.');
    if (original.link || !original.length) return original;
    const compact = new TextEncoder().encode(JSON.stringify(d,(_,v)=>renameFields(v,shortKeys)));
    if (compact.length >= bytes.length) return original;
    const shorter = await compressedLink(compact,href,'z2.');
    return shorter.length < original.length ? shorter : original;
  } catch {
    return plain;
  }
}

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  const reader = stream.getReader();
  const output = new Uint8Array(limit);
  let offset = 0;
  for (;;) {
    const {done,value} = await reader.read();
    if (done) return output.subarray(0,offset);
    if (offset + value.length > limit) {
      await reader.cancel();
      throw Error('共有データが大きすぎます。');
    }
    output.set(value,offset);
    offset += value.length;
  }
}

function linkBytes(href,pattern) {
  check(href.length <= 2000);
  const match = pattern.exec(new URL(href).hash);
  check(match);
  const binary = atob(match[1].replaceAll('-','+').replaceAll('_','/'));
  return Uint8Array.from(binary,c=>c.charCodeAt(0));
}

function decodeBytes(raw) {
  return parseShare(new TextDecoder('utf-8',{fatal:true}).decode(raw));
}

export function readLink(href) {
  return decodeBytes(linkBytes(href,/^#share=([\w-]+)$/));
}

export async function openLink(href) {
  check(href.length <= 2000);
  const hash = new URL(href).hash;
  if (hash.startsWith('#share=z2.')) {
    const bytes = await inflate(linkBytes(href,/^#share=z2\.([\w-]+)$/));
    const json = new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    const data = JSON.parse(json,(_,v)=>renameFields(v,longKeys));
    check(JSON.stringify(data,(_,v)=>renameFields(v,shortKeys)) === json);
    const expanded = JSON.stringify(data);
    check(expanded.length > json.length);
    return parseShare(expanded);
  }
  if (!hash.startsWith('#share=z1.')) return readLink(href);
  return decodeBytes(await inflate(linkBytes(href,/^#share=z1\.([\w-]+)$/)));
}
