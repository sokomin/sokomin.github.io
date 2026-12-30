export function recoverSeirenSelection(op, pool, stage) {
  if (!op || op.seirenSel || !Array.isArray(pool) || stage < 1) return '';
  const name = op.seirenName || op.name;
  const value = op.addValue ?? op.value;
  if ((!name && !(op.familyId >= 0 && op.familyId != null)) || !Number.isFinite(value)) return '';
  let match = '';
  for (const [ei, entry] of pool.entries()) {
    for (const [ni, option] of entry.names.entries()) {
      if (name && option.name !== name) continue;
      if (op.familyId != null && op.familyId >= 0 && option.familyId !== op.familyId) continue;
      if (op.statId && option.statId && option.statId !== op.statId) continue;
      if (op.stats && option.stats && JSON.stringify(op.stats) !== JSON.stringify(option.stats)) continue;
      for (const tier of ['lower', 'middle', 'upper']) {
        if (op.seirenTier && op.seirenTier !== tier) continue;
        if ((option.tiers || entry.tiers)?.[tier]?.[stage - 1] !== value) continue;
        if (match) return '';
        match = `ent:${ei}:nm:${ni}:tier:${tier}`;
      }
    }
  }
  return match;
}

export function compatibleSeirenSelection(current, pool) {
  if (!current?.seirenName || !current?.seirenTier || !Array.isArray(pool)) return '';
  const saved = /^ent:(\d+):nm:(\d+):tier:/.exec(current.seirenSel);
  const previous = saved && pool[saved[1]]?.names?.[saved[2]];
  if (previous?.stats && Array.isArray(pool[saved[1]].tiers?.[current.seirenTier]) &&
      previous.name === current.seirenName &&
      (!current.stats || JSON.stringify(previous.stats) === JSON.stringify(current.stats))) {
    return `ent:${saved[1]}:nm:${saved[2]}:tier:${current.seirenTier}`;
  }
  for (let ei = 0; ei < pool.length; ei++) {
    const entry = pool[ei];
    if (!Array.isArray(entry?.tiers?.[current.seirenTier])) continue;
    const ni = (entry.names || []).findIndex((name) =>
      name.name === current.seirenName
      && (!name.stats && Number(name.familyId ?? -1) === Number(current.familyId ?? -1)
        || name.statId && name.statId === current.statId
        || name.stats && JSON.stringify(name.stats) === JSON.stringify(current.stats)));
    if (ni >= 0) return `ent:${ei}:nm:${ni}:tier:${current.seirenTier}`;
  }
  return '';
}

export function skillDamageIssue(skill, row, mode, weaponMagic = false,
  attackCount = effectiveSkillAttackCount(skill, row, 0)) {
  if (!row) return '現在の条件では計算結果を表示できません。';
  if (weaponMagic) return '';
  const keys = mode === 'phys' ? ['physDmgPct'] : ['magicDmgMin', 'magicDmgMax'];
  if (mode === 'mixed') keys.push('physDmgPct');
  if (keys.some((key) => typeof row[key] !== 'number' || !Number.isFinite(row[key]))) {
    return '現在の条件では計算結果を表示できません。';
  }
  if ((skill.hasAttackCount || mode === 'mixed') && attackCount == null) {
    return '現在の条件では計算結果を表示できません。';
  }
  return '';
}

export function readSkillAttackCount(value) {
  if (typeof value === 'string' && /^\d+(?:\.\d+)?回$/.test(value)) value = Number(value.slice(0, -1));
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}


const physicalHits = {
  22:[300,10,6], 23:[200,10,12], 44:[100,10,4], 179:[200,10,5],
  218:[200,10,12], 240:[100,10,6], 245:[200,10,10],
  379:[300,10,12], 403:[300,10,11], 434:[300,6,7], 438:[700,10,12],
  478:[200,5,5], 479:[200,10,6], 493:[100,20,12],
  780:[404,4,8], 783:[608,8,12], 855:[445,5,8], 860:[1100,20,12], 862:[300,2,6],
  1168:[700,10,12], 1317:[200,3,4], 1814:[200,4,8], 1826:[325,25,5],
  1853:[1000,10,12], 1855:[1000,10,12], 1858:[1000,10,12], 1859:[600,6,7],
  1856:[1000,10,15], 1869:[800,10,11], 1889:[700,10,10],
};

export function effectiveSkillAttackCount(skill, row, attackSpeedPercent, effectiveLv) {
  const rule = physicalHits[skill.id];
  if (rule && Number.isFinite(effectiveLv)) {
    const [base, growth, cap] = rule;
    const level = Math.max(0, Math.round(effectiveLv));
    
    if (skill.id === 780 && level >= 60 || skill.id === 783 && level >= 67 ||
        skill.id === 1814 && level >= 110) return cap;
    return Math.min(cap, Math.round((base + growth * level) / 100));
  }
  if (skill.id === 464 || skill.id === 1191) return 2;
  if (skill.id === 1192) return 6;
  
  if (Number.isFinite(effectiveLv)) {
    if (skill.id === 391) return effectiveLv >= 40 ? 4 : effectiveLv >= 20 ? 3 : 2;
    if (skill.id === 1809) return effectiveLv >= 50 ? 3 : effectiveLv >= 30 ? 2 : 1;
    if (skill.id === 1811 && effectiveLv >= 124) return 12;
  }
  if (skill.id === 1292 || skill.id === 1293) return 3;
  const speed = skill.attackCountBySpeed;
  if (speed) {
    const bonus = Math.max(0, Number(attackSpeedPercent) || 0);
    return Math.min(speed.max, speed.base + Math.floor(bonus / speed.stepPercent));
  }
  const count = readSkillAttackCount(skill.calculationHitCount) ?? readSkillAttackCount(row?.attackCount);
  return count != null && skill.hasPhysDmgPct && Number.isFinite(effectiveLv) ? Math.round(count) : count;
}


export function serialTaskQueue(task) {
  let tail = Promise.resolve();
  return (...args) => {
    const result = tail.then(() => task(...args));
    tail = result.then(() => undefined, () => undefined);
    return result;
  };
}
