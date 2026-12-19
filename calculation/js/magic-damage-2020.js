function calcIntOption(intParam) { 

    if (!intParam) {
        return 1.00;
    } else if (intParam <= 99) {
        return 1.00;
    } else if (intParam <= 131) {
        return 1.02;
    } else if (intParam <= 173) {
        return 1.04;
    } else if (intParam <= 229) {
        return 1.06;
    } else if (intParam <= 303) {
        return 1.08;
    } else if (intParam <= 401) {
        return 1.10;
    } else if (intParam <= 530) {
        return 1.12;
    } else if (intParam <= 701) {
        return 1.14;
    } else if (intParam <= 927) {
        return 1.16;
    } else if (intParam <= 1226) {
        return 1.18;
    } else if (intParam <= 1576) {
        return 1.20;
    } else if (intParam <= 1926) {
        return 1.22;
    } else if (intParam <= 2276) {
        return 1.24;
    } else if (intParam <= 2676) {
        return 1.26;
    } else if (intParam <= 2976) {
        return 1.28;
    } else if (intParam <= 3326) {
        return 1.30;
    } else if (intParam <= 3676) {
        return 1.32;
    } else if (intParam <= 4026) {
        return 1.34;
    } else if (intParam <= 4376) {
        return 1.36;
    } else if (intParam <= 4726) {
        return 1.38;
    } else if (intParam <= 5126) {
        return 1.40;
    } else if (intParam <= 5526) {
        return 1.42;
    } else if (intParam <= 5926) {
        return 1.44;
    } else if (intParam <= 6326) {
        return 1.46;
    } else if (intParam <= 6726) {
        return 1.48;
    } else if (intParam <= 7126) {
        return 1.50;
    } else {
        var overInt = parseInt((intParam - 7126) / 400);
        var additional = 0.02 * overInt + 1.50;
        return additional;

    }

}


// Per connected hit, before rounding. Mixed skills use only their magic component.
function magicResult(x) {
    const dragon = x.b1 === 2;
    const low = dragon ? 30 + x.a14 : x.a1;
    const high = dragon ? low : x.a2;
    const enhance = x.a4 + x.attr;
    const resist = Math.max(0, 100 - x.a6 + x.a5) / 100;
    const cap = x.cap + x.flat;
    const crit = x.crit / 100;
    const strong = (1 - crit) * (x.strong / 100);
    const critMultiplier = x.rule === 2 ? 1.48 : 2.2;
    const strongMultiplier = x.rule === 2 ? 2 : 4;
    const knowledge = 1 + calcIntOption(x.a3) * (x.a3 / 200);
    function hit(base) {
        let value = base * knowledge;
        value *= (100 + enhance + 2 * x.a7 + x.a11 + x.a12 + x.a13) / 100;
        value *= resist;
        value *= 1 + x.a8 / 100;
        value *= 1 - x.a9 / 100;
        const limited = value > cap ? cap + (value - cap) * (x.pct / 100) : value;
        const field = 1 + x.blood / 100;
        const n = limited * field;
        const c = limited * critMultiplier * field;
        const s = limited * strongMultiplier * field;
        return [n, c, s, (1 - strong - crit) * n + crit * c + strong * s, value];
    }
    // The old form accepted integers and rounded mixed and weapon hits before final damage.
    function legacy(base) {
        const t = Math.trunc;
        const k = t(x.a3);
        let v;
        if (x.b1 === 0) {
            v = t(base) * (1 + calcIntOption(k) * (k / 200));
            v *= (100 + t(enhance) + 2 * x.a7 + t(x.a11)) / 100;
        } else if (dragon) {
            v = (1 + t(x.a10)) * (1 + k / 200) * 0.5;
            v *= 1 + 0.6 * x.a14 / 100;
            v *= (100 + t(x.a11) + t(x.a13)) / 100;
            v *= (100 + t(enhance) + t(x.a12)) / 100;
        } else {
            v = t(base) * (1 + k / 200) * ((100 + t(enhance)) / 100);
        }
        v *= Math.max(0, 100 - t(x.a6) + t(x.a5)) / 100;
        if (x.b1) v = Math.floor(v);
        return Math.floor(v * (1 + t(x.a8) / 100) * (1 + t(x.a12) / 100) * (1 - t(x.a9) / 100));
    }
    return {hits: [low, (low + high) / 2, high].map(hit), cap, crit, strong,
        old: [legacy(low), legacy(high)]};
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.forms.f;
    const fields = form.elements;
    const byId = id => document.getElementById(id);
    const error = form.querySelector('[role=alert]');
    const answer = byId('answer');
    const format = new Intl.NumberFormat('ja-JP', {maximumFractionDigits: 2});
    const fmt = n => format.format(n);
    const inputs = Array.from(form.querySelectorAll('input,select'));
    const key = 'magic-damage:2';
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved) {
            if (!['1', '2'].includes(saved.rule)) saved.rule = '1';
            for (const el of inputs) if (typeof saved[el.name] === 'string') el.value = saved[el.name];
        } else {
            const cookie = document.cookie.split('; ').find(c => c.startsWith('mvalue' + location.pathname + '='));
            if (cookie) {
                const values = cookie.slice(cookie.indexOf('=') + 1).split('|');
                'a1 a2 a3 a4 a5 a6 a7 a8 a9 a10 a11 a14 a12 a13 b1'.split(' ').forEach((name, i) => {
                    if (/^-?\d+(\.\d+)?$/.test(values[i])) fields[name].value = values[i];
                });
            }
        }
    } catch { /* Storage can be disabled. */ }
    function mode() {
        const index = fields.b1.selectedIndex;
        byId('ruleHint').textContent = fields.rule.value === '2'
            ? '対人　魔法致命打 1.48倍 ／ 魔法強打 2.00倍'
            : '対Mob　魔法致命打 2.20倍 ／ 魔法強打 4.00倍';
        byId('dragon').hidden = index !== 2;
        byId('range').hidden = index === 2;
        byId('hint').textContent = ['スキルの基礎ダメージを入力します。','物理分を除いた魔法の基礎値を入力します。','水ダメージは30＋SLv。武器攻撃力は旧式との比較に使います。'][index];
    }
    function fail(el, message, focus) {
        answer.hidden = true;
        error.textContent = message;
        if (focus) {
            const details = el.closest('details');
            if (details) details.open = true;
            el.focus();
        }
    }
    function calculate(focus) {
        mode();
        const x = {};
        for (const el of inputs) {
            if (el.closest('[hidden]')) continue;
            const name = el.name;
            const raw = el.value.trim();
            const value = Number(raw);
            const min = ['cap','a14'].includes(name) ? 1 : name === 'a6' ? -1000000 : 0;
            const max = ['a9','crit','strong'].includes(name) ? 100 : 1000000000;
            const integer = ['a7','a14','a3'].includes(name);
            if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(raw) || value < min || value > max || (integer && !Number.isInteger(value))) {
                return fail(el, el.labels[0].firstChild.textContent + 'は' + min + '～' + max + 'の' + (integer ? '整数' : '数値') + 'で入力してください。', focus);
            }
            x[name] = value;
        }
        if (x.a1 > x.a2) return fail(fields.a1, '基礎ダメージ下限は上限以下にしてください。', focus);
        const r = magicResult(x);
        if ([...r.hits.flat(), ...r.old].some(n => !Number.isFinite(n) || n > Number.MAX_SAFE_INTEGER))
            return fail(fields.a3, '計算範囲を超えました。入力値を小さくしてください。', focus);
        error.textContent = '';
        answer.hidden = false;
        answer.querySelectorAll('td').forEach((cell,i) => cell.textContent = fmt(r.hits[i % 3][Math.floor(i / 3)]));
        byId('detail').textContent = '中央の上限適用前 ' + fmt(r.hits[1][4]) + ' ／ 上限 ' + fmt(r.cap) +
            ' ｜ 実効致命打率 ' + fmt(r.crit * 100) + '%・実効強打率 ' + fmt(r.strong * 100) + '%';
        byId('center').textContent = fmt(r.hits[1][3]);
        byId('ratio').textContent = fields.rule.selectedOptions[0].textContent + '　期待倍率 ' +
            (r.hits[1][0] > 0 ? fmt(r.hits[1][3] / r.hits[1][0]) + '倍' : '―');
        byId('old').textContent = '旧式の表記幅　' + r.old.map(fmt).join(' ～ ');
        try { localStorage.setItem(key, JSON.stringify(Object.fromEntries(inputs.map(el => [el.name, el.value])))); } catch {}
        if (focus) answer.querySelector('h2').focus();
    }
    form.addEventListener('submit', e => { e.preventDefault(); calculate(true); });
    form.addEventListener('input', () => calculate(false));
    form.addEventListener('reset', () => queueMicrotask(() => calculate(false)));
    byId('example').onclick = () => {
        const selected = fields.b1.value, rule = fields.rule.value;
        form.reset();
        fields.b1.value = selected;
        fields.rule.value = rule;
        for (const [name, value] of Object.entries({a4:100,a5:30,a6:30,crit:50,strong:20,a10:99})) fields[name].value = value;
        calculate(true);
    };
    calculate(false);
});

