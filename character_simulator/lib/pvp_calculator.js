import { pvpSetDefense, pvpCasts, pvpGraceDamage } from './pvp_battle.js';

export function createPvpCalculator({ $, DamageCalc, readCharacter, getEffectiveLv, esc, state }) {
  function pvpReadNumber(id) {
    const el = $(id);
    return el ? Number(el.value) || 0 : 0;
  }

  function pvpSetNumber(id, value) {
    const el = $(id);
    if (!el) return;
    el.value = String(Math.max(0, Math.floor(Number(value) || 0)));
  }

  function pvpSetText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  function pvpFmt(value, digits = 0) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '-';
    return n.toLocaleString('ja-JP', {
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    });
  }

  let pvpDamageRefreshInProgress = false;

  function pvpSyncAttackerFromDamageCalc() {
    const auto = $('pvp-auto-attacker');
    if (!auto || !auto.checked) {
      pvpSetText('pvp-atk-sync-status', '手動設定（表示中の値で計算）');
      return;
    }
    if (!pvpDamageRefreshInProgress && DamageCalc.refresh) {
      pvpDamageRefreshInProgress = true;
      try {
        DamageCalc.refresh();
      } finally {
        pvpDamageRefreshInProgress = false;
      }
    }
    const selectedResult = DamageCalc.getFirstCast?.() ?? DamageCalc.getLastResult?.();
    const result = selectedResult?.physical ?? (selectedResult?.beforeGraceExpected == null ? selectedResult
      : { ...selectedResult, expected: selectedResult.beforeGraceExpected, expectedOnHit: selectedResult.beforeGraceOnHit });
    const status = $('pvp-atk-sync-status');
    if (!result || !Number.isFinite(Number(result.expected))) {
      if (status) status.textContent = $('damage-skill-select').value
        ? 'スキルのダメージを計算できないため、表示中の値で計算します。'
        : 'スキル未選択のため、表示中の値で計算します。ダメージ計算タブでスキルを選択すると自動入力します。';
      return;
    }

    const ch = readCharacter();
    const st = state.lastFinalStats || {};
    const hits = Math.max(1, Number(result.attackCount) || 1);
    const humanStat = result.mode === 'magic'
      ? (st.vsHumanoidMagic || 0) + (st.vsHumanoidMagicBonus || 0)
      : (st.vsHumanoidPhys || 0);
    const attackerLv = getEffectiveLv(ch);

    pvpSetNumber('pvp-atk-power', result.expectedOnHit ?? result.expected);
    pvpSetNumber('pvp-atk-lv', attackerLv);
    pvpSetNumber('pvp-atk-pvp', (st.pvpDamage || 0) + (st.pvpAtkBonus || 0));
    pvpSetNumber('pvp-atk-human', humanStat);
    pvpSetNumber('pvp-atk-final', 0);
    pvpSetNumber('pvp-hit-count', hits);
    if (status) {
      const modeLabel = result.mode === 'magic' ? '知識/魔法' : '物理';
      const skillLv = result.effectiveLv ? ` / スキルLv ${pvpFmt(result.effectiveLv)}` : '';
      status.textContent = `自動取得（${selectedResult.physical ? '混合の物理分・' : ''}最終補正込み） ${modeLabel}: 期待値1発 ${pvpFmt(result.expected)} / HIT ${pvpFmt(hits)}${skillLv}`;
    }
  }

  let manualDefender = null;
  function pvpSyncDefenderFromCharacter() {
    const auto = $('pvp-auto-defender');
    if (!auto) return;
    if (!auto.checked) {
      pvpSetText('pvp-def-sync-status', '手動設定（表示中の値で計算）');
      if (manualDefender) {
        for (const [field, value] of manualDefender) {
          field.value = value;
          field.readOnly = false;
        }
        manualDefender = null;
      }
      return;
    }
    if (!manualDefender) {
      manualDefender = ['hp', 'defense', 'lv', 'pvp', 'human-reduce'].map(key => {
        const field = $('pvp-def-' + key);
        field.readOnly = true;
        return [field, field.value];
      });
    }
    const ch = readCharacter();
    const st = state.lastFinalStats || {};
    pvpSetText('pvp-def-sync-status', Number.isFinite(state.lastAbilitySummary?.hpMax) && Number.isFinite(state.lastAbilitySummary?.def)
      ? '左パネルから自動取得（防御補正%は手動）'
      : '最大HP・防御力を取得できない場合は表示中の値で計算します。');
    pvpSetNumber('pvp-def-hp', state.lastAbilitySummary?.hpMax);
    pvpSetNumber('pvp-def-defense', state.lastAbilitySummary?.def);
    pvpSetNumber('pvp-def-lv', getEffectiveLv(ch));
    pvpSetNumber('pvp-def-pvp', (st.pvpDefense || 0) + (st.pvpDefBonus || 0));
    const attack = $('pvp-auto-attacker')?.checked && (DamageCalc.getFirstCast?.() ?? DamageCalc.getLastResult?.());
    const magic = (attack?.physical ?? attack)?.mode === 'magic';
    const received = magic ? st.vsHumanoidMagicReceived : st.vsHumanoidPhysReceived;
    pvpSetNumber('pvp-def-human-reduce', (st.fromHumanoidDmgReduce || 0) + (received || 0));
  }

  function pvpLevelCoefficient(attackerLv, defenderLv) {
    const diff = Math.max(-224, Math.min(224, (Number(attackerLv) || 0) - (Number(defenderLv) || 0)));
    const v = diff * (-0.00000003 * diff * diff + 0.0045) + 1;
    return Math.sqrt(Math.max(0, v));
  }

  function updatePvpCalculator() {
    if (!$('pvp-r-total')) return;
    pvpSyncAttackerFromDamageCalc();
    pvpSyncDefenderFromCharacter();

    const atkPower = Math.max(0, pvpReadNumber('pvp-atk-power'));
    const atkLv = pvpReadNumber('pvp-atk-lv');
    const pvpAtk = pvpReadNumber('pvp-atk-pvp');
    const humanAtk = pvpReadNumber('pvp-atk-human');
    const finalDmg = pvpReadNumber('pvp-atk-final');
    const hits = Math.max(1, Math.floor(pvpReadNumber('pvp-hit-count') || 1));

    const hp = Math.max(0, pvpReadNumber('pvp-def-hp'));
    const defBase = Math.max(0, pvpReadNumber('pvp-def-defense'));
    const defLv = pvpReadNumber('pvp-def-lv');
    const pvpDef = pvpReadNumber('pvp-def-pvp');
    const defExtra = pvpReadNumber('pvp-def-extra');
    const humanReduce = pvpReadNumber('pvp-def-human-reduce');

    const auto = $('pvp-auto-attacker')?.checked;
    const status = DamageCalc.readAilments(auto ? undefined : null,undefined,undefined,true);
    const selectedResult = auto ? DamageCalc.getFirstCast() ?? DamageCalc.getLastResult() : null;
    const damageResult = selectedResult?.physical ?? selectedResult;
    const ignore = damageResult?.mode === 'phys' && $('damage-auto-sync')?.checked
      ? Math.max(0, Math.min(100, Number(state.lastFinalStats?.targetFinalDefenseIgnorePercent) || 0)) : 0;
    const reduceCoef = Math.max(0, 1 - humanReduce / 100);
    const grace = selectedResult?.pvpGrace;
    function cast(active, graceCap) {
      const s = active ? status : null;
      const magic = damageResult?.mode === 'magic';
      const step = grace?.step;
      const scale = step?.applied > 0 ? 1 + Math.min(step.overflow, graceCap) / step.applied : 1;
      const power = s && magic ? DamageCalc.getLastResult()?.statusMagicPower ?? atkPower : atkPower * scale;
      const atk = power * (1 + pvpAtk / 100) * (1 + humanAtk / 100) * (1 + finalDmg / 100);
      const def = defBase * (1 + pvpDef / 100) * (1 + defExtra / 100) * (1 - ignore / 100)
        * (magic ? 1 : Math.max(0, 1 - (s?.def || 0) / 100));
      const raw = atk > 0 ? atk / (1 + def / atk) : 0;
      const base = Math.sqrt(Math.max(0, raw));
      const lvCoef = pvpLevelCoefficient(atkLv, s?.level ? Math.max(1, defLv - s.level) : defLv);
      const beforeAbsorb = base * lvCoef * reduceCoef * (1 + (s?.shock || 0) / 100) * Math.max(0,1 - (s?.stone || 0) / 100);
      const hitChance = magic ? (s ? DamageCalc.getLastResult()?.hitChance ?? damageResult.hitChance : damageResult.hitChance) / 100 : 1;
      const defender = $('pvp-auto-defender')?.checked ? state.lastFinalStats : null;
      const direct = pvpSetDefense(defender, !magic, beforeAbsorb, s);
      let graceExtra = 0;
      if (grace) {
        const {g, cap, white} = grace;
        const a = white * scale * (1 + pvpAtk / 100) * (1 + humanAtk / 100) * (1 + finalDmg / 100);
        const damage = Math.sqrt(a > 0 ? a / (1 + def / a) : 0) * lvCoef * reduceCoef
          * (1 + (s?.shock || 0) / 100) * Math.max(0, 1 - (s?.stone || 0) / 100);
        const attr = ['Fire','Water','Wind','Earth','Light','Dark'][g.id];
        const resistance = g.resistance ?? ((defender?.['attr' + attr + 'Resist'] || 0)
          - (s?.resByAttr?.[attr.toLowerCase()] ?? s?.res ?? 0));
        graceExtra = pvpGraceDamage(g, pvpSetDefense(defender, !magic, damage, s).perHit, resistance, cap);
      }
      const perHit = direct.perHit + graceExtra;
      return {power,atk,def,raw,base,lvCoef,perHit,absorbed:direct.absorbed,dot:direct.dot,graceCap,graceExtra,total:perHit * hits * hitChance};
    }
    const result = pvpCasts(cast, status.phase, grace?.step && state.lastFinalStats?.gracePhysicalCapMax);
    const first = result.first ?? (status.phase === 2 ? cast(false,0) : result);
    const {power,atk,def,raw,base,lvCoef,perHit,absorbed,dot,total,graceExtra} = result;
    const interval = damageResult?.timing?.activationIntervalSec || damageResult?.interval || status.sec;
    const lines = ['初回 ' + pvpFmt(first.total,2)];
    if (result.second) lines.push('2回目 ' + pvpFmt(result.second.total,2), '継続 ' + pvpFmt(total,2)
      + '（物理限界 +' + pvpFmt(result.graceCap,2) + '）');
    else if (status.phase === 2) lines.push('2回目以降 ' + pvpFmt(total,2));
    if (graceExtra) lines.push('恩寵 +' + pvpFmt(graceExtra,2) + '（1HIT）');
    if (interval > 0) lines.push('DPS ' + pvpFmt(total / interval + dot,2));
    pvpSetText('pvp-ailment-result', status.phase || graceExtra || result.second ? lines.join(' ／ ') : '');
    const hpLeft = hp ? Math.min(hp, hp - total + absorbed * hits) : 0;
    const hitsToKill = perHit > absorbed && hp > 0 ? Math.ceil(hp / (perHit - absorbed)) : 0;

    pvpSetText('pvp-r-atk', pvpFmt(atk));
    pvpSetText('pvp-r-def', pvpFmt(def));
    pvpSetText('pvp-r-raw', pvpFmt(raw, 2));
    pvpSetText('pvp-r-lvcoef', pvpFmt(lvCoef, 4));
    pvpSetText('pvp-r-perhit', pvpFmt(perHit));
    pvpSetText('pvp-r-total', pvpFmt(total));
    pvpSetText('pvp-r-hp-left', hp ? pvpFmt(hpLeft) : '-');
    pvpSetText('pvp-r-hits-to-kill', hitsToKill ? pvpFmt(hitsToKill) : '-');

    const hpField = $('pvp-def-hp');
    pvpSetText('pvp-hit-reason', hitsToKill ? ''
      : perHit === 0 ? '1HITのダメージが0のため、必要耐久HITは算出できません。'
      : hpField.validity?.badInput || hpField.valueAsNumber < 0 ? '最大HPに正の数を入力してください。'
      : hpField.value === '' ? '必要耐久HITを求めるには最大HPを入力してください。'
      : '最大HPが0のため、必要耐久HITは算出できません。');

    const detail = $('pvp-breakdown');
    if (detail) {
      const active = status.phase === 2;
      const defenseNote = active && status.def && damageResult?.mode !== 'magic' ? ' × 防御低下後 ' + pvpFmt(Math.max(0, 1 - status.def / 100), 3) : '';
      const finalNote = active ? ' × 感電 ' + pvpFmt(1 + status.shock / 100, 3) + ' × 石化 ' + pvpFmt(Math.max(0, 1 - status.stone / 100), 3) : '';
      detail.innerHTML = [
        `補正後の攻撃力 = 基準ダメージ ${pvpFmt(power)} × PVP ${pvpFmt(1 + pvpAtk / 100, 3)} × 対人 ${pvpFmt(1 + humanAtk / 100, 3)} × 最終 ${pvpFmt(1 + finalDmg / 100, 3)} = ${pvpFmt(atk)}`,
        `補正後の防御力 = 防御力 ${pvpFmt(defBase)} × PVP防御 ${pvpFmt(1 + pvpDef / 100, 3)} × 防御補正 ${pvpFmt(1 + defExtra / 100, 3)}${ignore ? ` × 最終防御 ${pvpFmt(1 - ignore / 100, 3)}` : ''}${defenseNote} = ${pvpFmt(def)}`,
        `防御適用後のダメージ = √(補正後の攻撃力 ÷ (1 + 補正後の防御力 ÷ 補正後の攻撃力)) = ${pvpFmt(base, 2)}`,
        `1HIT被ダメ = 防御適用後のダメージ × Lv補正 ${pvpFmt(lvCoef, 4)} × 人間型被ダメ係数 ${pvpFmt(reduceCoef, 3)}${finalNote}${absorbed ? ' − 吸収回復 ' + pvpFmt(absorbed,2) : ''}${graceExtra ? ' + 恩寵 ' + pvpFmt(graceExtra,2) : ''} = ${pvpFmt(perHit, 2)}`,
      ].map(esc).join('<br>');
    }
  }

  return updatePvpCalculator;
}
