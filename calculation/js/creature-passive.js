
var passive_data = {};
var passiveLoadState = "loading";
var skillData = [
{ name: "メイン1", id: 9996, used: false, mainId: "test", mainLv: 20, sub1Id: "test", sub1IdLv: 10, sub2Id: "test", sub2IdLv: 10 },
{ name: "サブ１", id: 9997, used: false, mainId: "test", mainLv: 20, sub1Id: "test", sub1IdLv: 10, sub2Id: "test", sub2IdLv: 10 },
{ name: "サブ２", id: 9998, used: false, mainId: "test", mainLv: 20, sub1Id: "test", sub1IdLv: 10, sub2Id: "test", sub2IdLv: 10 },
{ name: "サブ３", id: 9999, used: false, mainId: "test", mainLv: 20, sub1Id: "test", sub1IdLv: 10, sub2Id: "test", sub2IdLv: 10 },]
;

function readTuboLevels() {
    var fields = ["sub_e1", "sub_e2", "sub_e3"].map(id => document.getElementById(id));
    var levels = fields.map(input => {
        var text = input.value.trim();
        var level = Number(text);
        var valid = text === "" || (/^[0-9]+$/.test(text) && level <= 50);
        var errorId = input.id + "_error";
        var error = document.getElementById(errorId);
        if (!valid) {
            if (!error) {
                error = document.createElement("div");
                error.id = errorId;
                error.className = "color-image1";
                error.textContent = "0～50の整数を入力";
                input.after(error);
            }
            input.setAttribute("aria-invalid", "true");
            input.setAttribute("aria-describedby", errorId);
            return null;
        }
        if (error) {
            error.remove();
            input.removeAttribute("aria-invalid");
            input.removeAttribute("aria-describedby");
        }
        return level;
    });
    var invalidIndex = levels.indexOf(null);
    if (invalidIndex !== -1) {
        fields[invalidIndex].focus();
        return null;
    }
    return levels;
}

function translateTubo(pos) {
    var levels = readTuboLevels();
    if (levels === null) {
        return null;
    }
    var [e1, e2, e3] = levels;
    var id = 9996 + pos;
    var names = ["自作メインクリーチャー", "自作サブクリーチャー１", "自作サブクリーチャー２", "自作サブクリーチャー３"];
    var index = skillData.findIndex(creature => creature.id === id);
    skillData[index] = {
        name: names[pos],
        id: id,
        used: true,
        mainId: document.getElementById("sub_d1").value,
        mainLv: e1,
        sub1Id: document.getElementById("sub_d2").value,
        sub1IdLv: e2,
        sub2Id: document.getElementById("sub_d3").value,
        sub2IdLv: e3
    };
    return id;
}

let formationApi;
const formationSlots = [null, null, null, null];
function startFormationFiles(creatures, passives) {
    const panel = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = '編成JSON';
    const host = document.createElement('div');
    panel.append(summary, host);
    document.keisannormal.prepend(panel);
    panel.addEventListener('toggle', async () => {
        if (!panel.open || formationApi) return;
        host.textContent = '読み込み中…';
        try {
            const bridge = await import('../../character_simulator/lib/creature_formation.js?v=0085b7aeb2e5');
            const db = {creatures:{}, passives};
            for (const row of Object.values(creatures)) {
                const id = String(row.id).padStart(4, '0');
                db.creatures[id] = {id, name:row.name, rank:row.rank, ...CreaturePassiveCalc.nativeRoles(row, passives)};
            }
            const current = () => set_c.map((id,i) => {
                if (id === -1) return null;
                const key = String(id).padStart(4,'0');
                if (!db.creatures[key]) throw Error('個体を選択してから編成を比較してください。');
                return formationSlots[i] || bridge.plainSlot(key);
            });
            bridge.mount(host, {db,current,key:()=>JSON.stringify(current()),
                async compare(slots) {
                    return {lines:[], apply() {
                        slots.forEach((slot,i)=>{
                            updateCreatureSlot(i,slot ? Number(slot.id) : -1);
                            formationSlots[i] = slot;
                        });
                        calc();
                    }};
                }
            });
            formationApi = (slot,role) => bridge.passive(slot,role,db);
        } catch {
            host.textContent = '読み込めませんでした。閉じて開き直してください。';
        }
    });
}

var set_c = [-1, -1, -1, -1];
var creatureSlotIds = ["main_c", "sub_c1", "sub_c2", "sub_c3"];
var creatureSlotTitles = ["メイン", "サブ１", "サブ２", "サブ３"];

function updateCreatureSlot(pos, num) {
    var src = num === -1
        ? "../calculation/image//interface2_0767" + (pos === 0 ? "" : "-1") + ".png"
        : "../information/creature2_files/creature_" + num + ".png";
    document.getElementById(creatureSlotIds[pos]).innerHTML =
        '<input onclick="setCreature(-1, ' + pos + ')" type="image" src="' + src +
        '" title="' + creatureSlotTitles[pos] + '">';
    set_c[pos] = parseInt(num);
    formationSlots[pos] = null;
}

function setCreature(num, pos) {
    if (num === -1) {
        updateCreatureSlot(pos, num);
        calc();
        return;
    }
    var slot = set_c.indexOf(-1);
    if (slot === -1) {
        console.log("インベントリが一杯です。(赤文字)" + set_c);
        return;
    }
    if (parseInt(num) === 9999) {
        num = translateTubo(slot);
        if (num === null) {
            return;
        }
    }
    updateCreatureSlot(slot, num);
    calc();
}

function resetCreature() {
    creatureSlotIds.forEach((id, pos) => updateCreatureSlot(pos, -1));
    calc();
}

function output1(mobname) {
    var result = mobname.map(function (e) {
        return "<" + e + ">\n";
    });
    return result;
}

function output2(skillset) {
    var result = skillset.map(function (e) {
        var creatureId = e.skillName;
        var out_slv = e.skillLv;
        var options = searchOption(creatureId, out_slv);
        if (e.rank === 1) {
            
            return '＜<span class="color-image1">' + passive_data[e.skillName].name + '</span> Lv <span class="color-image11">' + out_slv + '</span>＞<br>' + options;
        } else if (e.rank === 0) {
            
            return '＜<span class="color-image2">' + passive_data[e.skillName].name + '</span> Lv <span class="color-image11">' + out_slv + '</span>＞<br>' + options;
        } else {
            
            return '＜<span class="color-image1">' + passive_data[e.skillName].name + '</span> Lv <span class="color-image11">' + out_slv + '</span>＞<br>' + options;
        }
    });
    return result;
}

function passiveLoadFailed() {
    passiveLoadState = "failed";
    document.optionlist.res3.value = "データを読み込めませんでした。ページを再読み込みしてください。";
    document.getElementById("passive_state2").textContent = "";
}

function requestPassiveCSV(filename, onLoad) {
    var req = new XMLHttpRequest();
    req.open("get", "https://sokomin.github.io/sokomin_repository/db/" + filename, true);
    req.timeout = 20000;
    req.onerror = req.ontimeout = req.onabort = passiveLoadFailed;
    req.onload = function () {
        if (req.status < 200 || req.status >= 300) {
            passiveLoadFailed();
            return;
        }
        onLoad(req.responseText);
    };
    req.send(null);
}

function readPassiveCSV(text, requiredFields) {
    var rows = text.trim().split(/"\r?\n"/);
    if (rows.length < 2 || !rows[0].startsWith('"') || !rows[rows.length - 1].endsWith('"')) {
        throw new Error("Invalid creature passive CSV");
    }
    rows[0] = rows[0].slice(1);
    rows[rows.length - 1] = rows[rows.length - 1].slice(0, -1);
    var fields = rows.shift().split('","');
    if (fields[0] !== "id" || !requiredFields.every(field => fields.includes(field))) {
        throw new Error("Invalid creature passive CSV columns");
    }
    var entries = {};
    for (var row of rows) {
        var values = row.split('","');
        var id = values[0];
        if (!/^\d+$/.test(id) || Object.hasOwn(entries, id) || values.length !== fields.length) {
            throw new Error("Invalid creature passive CSV row");
        }
        entries[id] = Object.fromEntries(fields.map((field, index) => [field, values[index]]));
    }
    return entries;
}

function init1() {
    if (!globalThis.CreaturePassiveCalc) return passiveLoadFailed();
    requestPassiveCSV("creatureInfo_creature.csv", creatureCSV => {
        requestPassiveCSV("creatureInfo_passiveskill.csv", passiveCSV => {
            var creatures;
            var passives;
            try {
                creatures = readPassiveCSV(creatureCSV,
                    ["name", "skill_0_id", "skill_0_lv", "skill_2_id", "skill_2_lv", "skill_3_id", "skill_3_lv"]);
                passives = readPassiveCSV(passiveCSV, ["name", "rank", "opid_0", "opvalue_0_0_50"]);
                createTable(creatures, passives);
            } catch (error) {
                passiveLoadFailed();
                return;
            }
            passive_data = passives;
            passiveLoadState = "ready";
            startFormationFiles(creatures, passives);
            document.optionlist.res3.value = "";
            if (set_c.some(id => id !== -1)) {
                calc();
            }
        });
    });
}

function createTable(creatures, passives) {
    const entries = [];
    for (var [id, data] of Object.entries(creatures)) {
        const { main, sub1, sub2, sub3 } = CreaturePassiveCalc.nativeRoles(data, passives);
        entries.push({
            id, name: data.name, rank: Number(data.rank), type: data.type,
            mainId: main.id, mainLv: main.lv,
            sub1Id: sub1.id, sub1IdLv: sub1.lv,
            sub2Id: sub2.id, sub2IdLv: sub2.lv,
            sub3Id: sub3?.id, sub3IdLv: sub3?.lv,
        });
    }

    skillData.push(...entries);
    var selects = ["sub_d1", "sub_d2", "sub_d3"].map(id => document.getElementById(id));
    selects.unshift(document.optionlist.a2);
    for (var [id, data] of Object.entries(passives)) {
        if (data.name) {
            for (var select of selects) {
                select.add(new Option(data.name, id));
            }
        }
    }
}

function nativePassive(creature, role) {
    const passiveId = creature[role + 'Id'];
    const baseLv = role === 'main' ? creature.mainLv : creature[role + 'IdLv'];
    return passiveId == null ? null : { passiveId, baseLv };
}

function calc() {
    if (passiveLoadState !== "ready") return;
    const team = set_c.map(id => skillData.find(entry => Number(entry.id) === id));
    const merged = CreaturePassiveCalc.aggregate(team.map((c,i) =>
        c && formationSlots[i] ? {...c, formation:formationSlots[i]} : c),
        (c,role) => c.formation ? formationApi(c.formation,role) : nativePassive(c,role));
    const skills = merged.filter(entry => passive_data[entry.passiveId]).map(entry => ({
        skillName: entry.passiveId,
        skillLv: entry.slv,
        rank: Number(passive_data[entry.passiveId].rank),
    }));
    document.keisannormal.res1.value = output1(team.filter(Boolean).map(c => c.name));
    document.getElementById("passive_state").innerHTML =
        '<p style="text-align: left">' + output2(skills) + '</p>';
}

function getParam(name, url) {
    if (!url) url = window.location.href;
    name = name.replace(/[\[\]]/g, "\\$&");
    var regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
        results = regex.exec(url);
    if (!results) return null;
    if (!results[2]) return '';
    return decodeURIComponent(results[2].replace(/\+/g, " "));
}

function searchOption(cid, slv) {
    if (slv <= 0) return "";
    const lines = [];
    for (let k = 0; k < 3; k++) {
        const row = CreaturePassiveCalc.creatureEffect(passive_data[cid], k, slv, option_text, base_option_text);
        if (!row?.values || !row.text) continue;
        const [a, b, c] = row.values;
        lines.push(createOpDetail(row.text, a, a, b, b, c) + "<br>");
    }
    return lines.join("");
}

function createOpDetail(txt, n0min, n0max, n1min, n1max, n2) {
    if (!txt) {
        return txt;
    }
    var replace_txt = "";
    var re = /スキルレベル\+\[0\]\(\[1\]系列職業\)/;
    if (re.test(txt)) {
        var job = chara_code[n1max].name;
        if (n0min == n0max) {
            replace_txt = '<span class="color-image11">' + job + '</span> スキルレベル +<span class="color-image11">' + n0max +'</span>';
        } else {
            replace_txt = '<span class="color-image11">' + job + '</span> スキルレベル +<span class="color-image11">[' + n0min + '~' + n0max + ']</span>';
        }
        txt = txt.replace(re, replace_txt);
        return txt;
    }

    re = /(.*?)(\[0\])(.*?)/g;
    if (n0min == n0max) {
        replace_txt = '$1<span class="color-image11">' + n0max + '</span>$3';
    } else {
        replace_txt = '$1<span class="color-image11">[' + n0min + '~' + n0max + ']</span>$3';
    }
    txt = txt.replace(re, replace_txt);

    re = /(.*?)(\[1\])(.*?)/g;
    if (n1min == n1max) {
        replace_txt = '$1<span class="color-image11">' + n1max + '</span>$3';
    } else {
        replace_txt = '$1<span class="color-image11">[' + n1min + '~' + n1max + ']</span>$3';
    }
    txt = txt.replace(re, replace_txt);

    re = /(.*?)(\[2\])(.*?)/g;
    replace_txt = '$1<span class="color-image11">' + n2 + '</span>$3';
    txt = txt.replace(re, replace_txt);

    return txt;
}

function selectableCreatures() {
    var ids = new Set();
    for (var input of document.querySelectorAll('input[onclick^="setCreature("]')) {
        var match = /^setCreature\('(\d+)'\)$/.exec(input.getAttribute("onclick"));
        if (match && Number(match[1]) < 9996) {
            ids.add(Number(match[1]));
        }
    }
    var creatures = [];
    for (var creature of skillData) {
        if (ids.delete(Number(creature.id))) {
            creatures.push(creature);
        }
    }
    return creatures;
}

function matchSkill(creatures, skillId) {
    const score = team => CreaturePassiveCalc.aggregate(team, nativePassive)
        .find(entry => entry.passiveId === String(skillId));
    const scored = creatures.map(creature => {
        const subLevel = score([null, creature])?.total ?? 0;
        const mainLevel = Number(creature.mainId) === skillId ? Number(creature.mainLv) : 0;
        return { creature, subLevel, mainLevel };
    });
    var holders = scored.filter(entry => entry.subLevel > 0 || entry.mainLevel > 0);
    var subs = holders.filter(entry => entry.subLevel > 0)
        .sort((a, b) => b.subLevel - a.subLevel);

    var mains = holders.filter(entry => entry.mainLevel > 0);
    var best = { holders: holders.map(entry => entry.creature), main: null, subs: [], level: 0 };
    
    for (var main of mains.length ? mains : [null]) {
        var team = subs.filter(entry => entry !== main).slice(0, 3);
        const entry = score([main?.creature, ...team.map(member => member.creature)]);
        const level = entry?.total ?? 0;
        if (level > best.level) {
            best.main = main ? main.creature : null;
            best.subs = team.map(entry => entry.creature);
            best.level = level;
            best.slv = entry.slv;
        }
    }
    return best;
}

function searchPassiveSkill() {
    var form = document.optionlist;
    var details = document.getElementById("passive_state2");
    if (passiveLoadState !== "ready") {
        if (passiveLoadState === "loading") {
            form.res3.value = "データを読み込み中です。";
        }
        return;
    }

    var selected = form.a2.value;
    if (!selected || !passive_data[selected]) {
        alert("何も選ばれてないよ");
        return;
    }

    var creatures = selectableCreatures();
    var names = new Map();
    for (var creature of creatures) {
        names.set(creature.name, (names.get(creature.name) || 0) + 1);
    }
    var label = creature => names.get(creature.name) > 1
        ? creature.name + " (ID " + String(creature.id).padStart(4, "0") + ")"
        : creature.name;
    var result = matchSkill(creatures, Number(selected));
    if (result.level === 0) {
        form.res3.value = "選択できるクリーチャーに、このパッシブを持つ個体はいません。";
        details.textContent = "";
        return;
    }

    var team = [result.main, ...result.subs];
    var roles = team.map((creature, slot) =>
        creatureSlotTitles[slot] + "：" + (creature ? label(creature) : "空欄"));
    form.res3.value = "最大SLv " + result.level + "\n" + roles.join("\n") +
        "\n\n[該当スキルを所持しているクリーチャー]\n" + result.holders.map(label).join(", ");
    details.innerHTML = '<p style="text-align: left">' + output2([{
        skillName: Number(selected),
        skillLv: result.slv,
        rank: Number(passive_data[selected].rank),
    }]) + '</p>';
}
