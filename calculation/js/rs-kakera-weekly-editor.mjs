import { exportCsv, isOverdue, parseCsv, ROW_LIMIT, STORAGE_KEY, validAlignment, validateRows, WEEK_MS } from "./rs-kakera-weekly-data.mjs";

const byId = (id) => document.getElementById(id);
const add = byId("kakera-add");
const search = byId("kakera-search");
const overdueOnly = byId("kakera-overdue-only");
const body = byId("kakera-rows");
const list = byId("kakera-list");
const empty = byId("kakera-empty");
const form = byId("kakera-form");
const editor = byId("kakera-editor");
const name = byId("kakera-name");
const alignment = byId("kakera-alignment");
const slider = byId("kakera-slider");
const mirror = byId("kakera-mirror");
const master = byId("kakera-master");
const dateInput = byId("kakera-date");
const timeInput = byId("kakera-time");
const remove = byId("kakera-remove");
const csvFile = byId("kakera-csv");
const download = byId("kakera-download");
const importDialog = byId("kakera-import-dialog");
const message = byId("kakera-message");
const formError = byId("kakera-form-error");
const rowTemplate = byId("kakera-row-template");
const formatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const JST_OFFSET = 9 * HOUR_MS;

let rows = [];
let saved = null;
let storageReadable = false;
let editing = null;
let editorTime;
let editorSource = null;
let importRequest = null;
let busy = false;
let statusTimer;
const rowNodes = new Map();

function displayMessage(text = "", error = false) {
  message.textContent = text;
  message.classList.toggle("kakera-error", error);
  message.hidden = !text;
}

function setEditorTime(timestamp) {
  const localTime = timestamp + JST_OFFSET;
  const dayStart = Math.floor(localTime / DAY_MS) * DAY_MS;
  dateInput.valueAsNumber = dayStart;
  timeInput.valueAsNumber = Math.floor((localTime - dayStart) / MINUTE_MS) * MINUTE_MS;
  editorTime = { date: dateInput.value, time: timeInput.valueAsNumber, timestamp };
}

function editedTimestamp() {
  if (!timeInput.validity.valid) return NaN;
  const time = timeInput.valueAsNumber;
  // Preserve the exact saved or stamped time when the visible date and time match.
  if (dateInput.value === editorTime.date && time === editorTime.time) return editorTime.timestamp;
  return dateInput.valueAsNumber + time - JST_OFFSET;
}

function currentFields() {
  return {
    name: name.value, alignment: alignment.valueAsNumber, hasMirror: mirror.checked,
    hasMaster: master.checked, updatedAt: editedTimestamp(),
  };
}

function hasDraft() {
  return editing && Object.entries(currentFields()).some(([field, value]) => editing[field] !== value);
}

function setEditor(row, source) {
  editing = row;
  editorSource = source;
  byId("kakera-edit-prompt").hidden = !!row;
  form.hidden = !row;
  byId("kakera-editor-title").textContent = row && !row.id ? "キャラクターを追加" : "キャラクターを編集";
  formError.textContent = "";
  if (row) {
    name.value = row.name;
    slider.value = alignment.value = String(row.alignment);
    mirror.checked = row.hasMirror;
    master.checked = row.hasMaster;
    remove.hidden = !row.id;
    setEditorTime(row.updatedAt);
  }
}

function openEditor(row, source) {
  if (busy) return;
  if (editing && editing.id === row.id) {
    name.focus();
    return;
  }
  if (hasDraft() && !confirm("入力中の変更を破棄しますか？")) return;
  setEditor(row, source);
  refreshStatus();
  editor.scrollIntoView({ block: "nearest" });
  name.focus({ preventScroll: true });
}

function closeEditor() {
  const source = editorSource;
  setEditor(null, null);
  refreshStatus();
  if (source?.isConnected && source.getClientRects().length && !source.disabled) source.focus();
  else search.focus();
}

function refreshStatus() {
  clearTimeout(statusTimer);
  const now = Date.now();
  const query = search.value.trim().normalize("NFKC").toLocaleLowerCase("ja");
  let visible = 0;
  let overdue = 0;
  let nextChange = 60_000;
  for (const row of rows) {
    const node = rowNodes.get(row.id);
    const late = isOverdue(row, now);
    if (late) overdue += 1;
    else nextChange = Math.min(nextChange, row.updatedAt + WEEK_MS + 1 - now);
    const badge = node.querySelector(".kakera-badge");
    const label = late ? "7日超" : "7日以内";
    if (badge.textContent !== label) badge.textContent = label;
    node.classList.toggle("is-overdue", late);
    node.classList.toggle("is-selected", editing?.id === row.id);
    node.hidden = (overdueOnly.checked && !late) || !row.name.normalize("NFKC").toLocaleLowerCase("ja").includes(query);
    if (!node.hidden) visible += 1;
  }
  updateText(byId("kakera-total"), String(rows.length));
  updateText(byId("kakera-overdue"), String(overdue));
  const count = rows.length && (query || overdueOnly.checked) ? visible + "件を表示" : "";
  updateText(byId("kakera-visible"), count);
  list.hidden = !visible;
  empty.hidden = !!visible;
  updateText(empty, rows.length ? "条件に合うキャラクターがいません。" : "キャラクターを追加するか、CSVを読み込んでください。");
  add.disabled = busy || !storageReadable || rows.length >= ROW_LIMIT;
  download.disabled = !rows.length;
  if (rows.length) statusTimer = setTimeout(refreshStatus, nextChange);
}

function updateText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function renderRows() {
  const fragment = document.createDocumentFragment();
  // Keep the row nodes in place when editing in the same order.
  const sameOrder = rows.length === rowNodes.size && rows.every((row, index) => body.children[index]?.dataset.id === row.id);
  const activeId = document.activeElement.closest("tr")?.dataset.id;
  const activeScroll = list.scrollTop;
  const wanted = new Set(rows.map(({ id }) => id));
  for (const [id, node] of rowNodes) {
    if (!wanted.has(id)) {
      node.remove();
      rowNodes.delete(id);
    }
  }
  for (const row of rows) {
    const node = rowNodes.get(row.id) ?? rowTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.id = row.id;
    const time = node.querySelector("time");
    const values = {
      ".kakera-row-name": row.name,
      "time": formatter.format(row.updatedAt).replace(":", "時") + "分",
      ".kakera-row-alignment": row.alignment > 0 ? "+" + row.alignment : String(row.alignment),
      ".kakera-row-mirror": row.hasMirror ? "あり" : "なし",
      ".kakera-row-master": row.hasMaster ? "あり" : "なし",
    };
    for (const [selector, value] of Object.entries(values)) {
      updateText(node.querySelector(selector), value);
    }
    const timestamp = new Date(row.updatedAt).toISOString();
    if (time.dateTime !== timestamp) time.dateTime = timestamp;
    const button = node.querySelector("button");
    if (button.ariaLabel !== row.name + "を編集") button.ariaLabel = row.name + "を編集";
    rowNodes.set(row.id, node);
    if (!sameOrder) fragment.append(node);
  }
  if (!sameOrder) {
    body.replaceChildren(fragment);
    list.scrollTop = activeScroll;
    if (activeId) rowNodes.get(activeId)?.querySelector("button").focus({ preventScroll: true });
  }
  refreshStatus();
}

function readStorage() {
  try {
    saved = localStorage.getItem(STORAGE_KEY);
    rows = saved === null ? [] : validateRows(JSON.parse(saved));
    storageReadable = true;
    displayMessage();
  } catch {
    rows = [];
    storageReadable = false;
    displayMessage("ブラウザーの保存済みデータを開けません。", true);
  }
}

function setBusy(value) {
  busy = value;
  csvFile.disabled = value;
  add.disabled = value || !storageReadable || rows.length >= ROW_LIMIT;
}

async function commit(expected, update) {
  const write = () => {
    if (!storageReadable) throw new Error("ブラウザーの保存領域を利用できません。");
    if (localStorage.getItem(STORAGE_KEY) !== expected) {
      throw new Error("別のタブで一覧が変わりました。再読み込みして内容を確認してください。");
    }
    const next = validateRows(update());
    const encoded = JSON.stringify(next);
    try {
      localStorage.setItem(STORAGE_KEY, encoded);
    } catch {
      throw new Error("一覧を保存できませんでした。");
    }
    saved = encoded;
    rows = next;
  };
  if (navigator.locks) await navigator.locks.request(STORAGE_KEY, write);
  else write();
}

body.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) openEditor(rows.find((row) => row.id === button.closest("tr").dataset.id), button);
});
add.addEventListener("click", () => openEditor({
  id: null, name: "", alignment: 0, hasMirror: false, hasMaster: false, updatedAt: Date.now(),
}, add));
byId("kakera-stamp").addEventListener("click", () => {
  if (!busy) setEditorTime(Date.now());
});
byId("kakera-cancel").addEventListener("click", () => {
  if (!busy && (!hasDraft() || confirm("入力中の変更を破棄しますか？"))) closeEditor();
});
alignment.addEventListener("input", () => {
  if (validAlignment(alignment.valueAsNumber)) slider.value = alignment.value;
});
slider.addEventListener("input", () => { alignment.value = slider.value; });

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy || !editing) return;
  const fields = currentFields();
  if (!fields.name.trim() || !validAlignment(fields.alignment)) {
    formError.textContent = "キャラ名と、−100〜100の整数の性向を入力してください。";
    return;
  }
  if (!Number.isFinite(fields.updatedAt)) {
    formError.textContent = "更新日と時刻を分単位で入力してください。";
    return;
  }
  setBusy(true);
  formError.textContent = "";
  const existingId = editing.id;
  try {
    const id = existingId ?? crypto.randomUUID();
    await commit(saved, () => {
      const updated = { id, ...fields };
      return existingId ? rows.map((row) => row.id === id ? updated : row) : [...rows, updated];
    });
    setEditor(rows.find((row) => row.id === id), null);
    renderRows();
    editorSource = rowNodes.get(id).querySelector("button");
    displayMessage();
  } catch (error) {
    formError.textContent = error.message;
  } finally {
    setBusy(false);
  }
});

remove.addEventListener("click", async () => {
  if (busy || !editing?.id || !confirm("このキャラクターを一覧から削除しますか？")) return;
  setBusy(true);
  const id = editing.id;
  try {
    await commit(saved, () => rows.filter((row) => row.id !== id));
    renderRows();
    closeEditor();
  } catch (error) {
    formError.textContent = error.message;
  } finally {
    setBusy(false);
  }
});

async function saveImport() {
  setBusy(true);
  try {
    await commit(importRequest.saved, () => importRequest.rows);
    setEditor(null, null);
    renderRows();
    displayMessage(rows.length + "キャラを読み込みました。");
  } catch (error) {
    displayMessage(error.message, true);
  } finally {
    importRequest = null;
    setBusy(false);
  }
}

csvFile.addEventListener("change", async () => {
  const file = csvFile.files[0];
  csvFile.value = "";
  if (!file || busy || importDialog.open) return;
  setBusy(true);
  displayMessage();
  try {
    let source;
    try {
      source = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      throw new Error("UTF-8のCSVファイルを選んでください。");
    }
    importRequest = { saved, rows: parseCsv(source) };
    if (rows.length || hasDraft()) {
      byId("kakera-import-question").textContent = "現在の一覧をCSVの" + importRequest.rows.length
        + "キャラで置き換えますか？" + (hasDraft() ? " 入力中の変更も破棄されます。" : "");
      importDialog.returnValue = "";
      importDialog.showModal();
    } else await saveImport();
  } catch (error) {
    displayMessage(error.message, true);
  } finally {
    setBusy(false);
  }
});
importDialog.addEventListener("close", () => {
  if (importDialog.returnValue === "replace") void saveImport();
  else importRequest = null;
});
download.addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([exportCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "rs-kakera-weekly.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5_000);
});

search.addEventListener("input", refreshStatus);
overdueOnly.addEventListener("change", refreshStatus);
window.addEventListener("focus", refreshStatus);
window.addEventListener("pageshow", refreshStatus);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshStatus(); });
window.addEventListener("storage", (event) => {
  if ((event.key !== STORAGE_KEY && event.key !== null) || event.newValue === saved) return;
  if (editing || busy || importDialog.open) {
    displayMessage("別のタブで一覧が変わりました。再読み込みして内容を確認してください。", true);
    return;
  }
  readStorage();
  renderRows();
});

readStorage();
renderRows();
csvFile.disabled = false;
