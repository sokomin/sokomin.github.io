export const waterAwakening = {
  job:4, skills:[1225,1226,1227], parts:waterWizardParts,
};

export function combineSkills(parts, interval, evaluate) {
  if (!(interval > 0 && Number.isFinite(interval))) throw new RangeError('発動間隔を正の数で入力してください。');
  let cast = 0, hits = 0, shock = 0, periodic = 0, periodicShock = 0;
  const rows = parts.map(part => {
    const { count = 1, chance = 1, period, shockRate = 0, trigger = 'cast' } = part;
    if (!['cast','periodic','setup'].includes(trigger) || !Number.isInteger(count) || count < 1 ||
        !(chance >= 0 && chance <= 1) || (trigger === 'periodic' && !(period > 0))) {
      throw new RangeError('連携の打数・発動率・周期を確認してください。');
    }
    const hit = evaluate(part);
    const value = hit.expected * count * chance;
    const extra = (hit.shock ?? 0) * chance;
    if (trigger === 'cast') {
      cast += value + extra;
      hits += count * chance;
      shock += extra;
    } else if (trigger === 'periodic') {
      periodic += (value + extra) / period;
      periodicShock += extra / period;
    }
    return { key: part.key, label: part.label, trigger, count, chance, period, shockRate, ...hit, value, extra };
  });
  const dps = cast / interval + periodic;
  if (!Number.isFinite(dps)) throw new RangeError('連携の計算条件を確認してください。');
  return { rows, hits, interval, cast, shock, periodic, periodicShock, dps };
}

function waterWizardParts({ field, frost, area, shockRate, stage, level }) {
  const chance = field ? 1 : 0.2;
  const water = { attr:'water', level };
  const parts = [
    { ...water, key:'cannon', label:'クーラントキャノン', id:1225, count:2, stage, shockRate },
    ...(frost ? [{ ...water, key:'bonus', label:'単体追撃', id:1225, count:2, stage }] : []),
    { ...water, key:'ice', label:'氷柱', id:799, chance, count:6,
      range:[345 + 5.93*level, 345 + 6.07*level] },
  ];
  parts.push({ ...parts.at(-1), key:'iceMain', label:'氷柱の主打撃', count:1, shockRate });
  if (field) parts.push({ key:'field', label:'アイスフィールド', id:1226, level,
    attr:'water', second:'earth', trigger:'periodic', period:0.5, shockRate });
  if (area) parts.push({ key:'area', label:'エレクトリックエリア', id:1231, level,
    attr:'wind', trigger:'periodic', period:0.5, shockRate });
  if (frost) parts.push({ ...water, key:'frost', label:'フロストシャード', id:1227, trigger:'setup', shockRate });
  return parts;
}
