import {computePetStats, calculatePetFinalDamage, isPetCapableJob} from '../character_simulator/lib/pet_calc.js';
import pets from './pet-types.js';

const byId = id => document.getElementById(id);
const job = byId('job'), pet = byId('pet');
const inputs = [...document.querySelectorAll('input')];
const format = new Intl.NumberFormat('ja-JP',{maximumFractionDigits:4});
const fmt = n => format.format(n);

function chooseJob() {
  const previous = pet.value;
  const available = isPetCapableJob(job.value)
    ? pets.filter(m => job.value !== '14' || m.species === 0) : [];
  pet.replaceChildren(...available.map(m => new Option(m.name.slice(3),m.id)));
  if (available.some(m => String(m.id) === previous)) pet.value = previous;
  pet.disabled = !available.length;
  render();
}

function render() {
  const mob = pets.find(m => m.id === Number(pet.value));
  const bad = inputs.find(input => !input.validity.valid);
  const error = !mob || !isPetCapableJob(job.value)
    ? '対象はビーストテイマーとネクロマンサーです。'
    : bad ? bad.labels[0].textContent+'は'+bad.min+'～'+bad.max+'の'+(bad.step ? '数値（小数第2位まで）' : '整数')+'で入力してください。' : '';
  byId('error').textContent = error;
  byId('result').hidden = !!error;
  if (error) {
    for (const id of ['stats','da','db','diff','math']) byId(id).textContent = '';
    return;
  }
  const value = id => byId(id).valueAsNumber;
  const base = value('base'), a = value('a'), b = value('b');
  const damage = percent => calculatePetFinalDamage(base,{petFinalDamage:percent});
  const first = damage(a), second = damage(b);
  byId('da').textContent = fmt(first);
  byId('db').textContent = fmt(second);
  byId('diff').textContent = (second > first ? '+' : '')+fmt(second-first);
  byId('math').textContent = 'A：'+fmt(base)+' ＋ '+fmt(first-base)+'（'+fmt(a)+'%）\nB：'+fmt(base)+' ＋ '+fmt(second-base)+'（'+fmt(b)+'%）';
  const s = computePetStats(mob,value('lv'),{
    str:value('str'),int:value('int'),petAllStat:value('all'),petPhysAtk:value('phys')
  },job.value);
  byId('stats').textContent = mob.name.slice(3)+' Lv'+s.lvApplied+'　力 '+fmt(s.str)+' ／ 知識 '+fmt(s.intl)+' ／ 物理攻撃力 '+fmt(s.atcMin)+'～'+fmt(s.atcMax)+' ／ スキルLv ＋'+s.petSkillLvBonus;
}

job.onchange = chooseJob;
pet.onchange = render;
for (const input of inputs) input.oninput = render;
byId('swap').onclick = () => {
  const a = byId('a'), b = byId('b');
  [a.value,b.value] = [b.value,a.value];
  render();
};
byId('clear').onclick = () => { byId('b').value = '0'; render(); };
byId('reset').onclick = () => {
  for (const input of inputs) input.value = input.defaultValue;
  job.value = '8';
  pet.value = '';
  chooseJob();
};
chooseJob();
