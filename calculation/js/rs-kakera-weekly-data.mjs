export const ROW_LIMIT = 100;
export const WEEK_MS = 604_800_000;
export const STORAGE_KEY = "rs-kakera-weekly-editor:v1";
export const CSV_COLUMNS = ["id", "キャラ名", "更新時刻", "性向", "鏡持ち？", "巨匠持ち？"];
const DATE_LIMIT = 8_640_000_000_000_000;

export function isOverdue(row, now) {
  return now - row.updatedAt > WEEK_MS;
}

export function validAlignment(value) {
  return Number.isInteger(value) && value >= -100 && value <= 100;
}

export function validateRows(rows) {
  if (!Array.isArray(rows)) throw new Error("キャラクター一覧の形式が正しくありません。");
  if (rows.length > ROW_LIMIT) throw new Error("登録できるのは100キャラまでです。");
  const ids = new Set();
  return rows.map((row, index) => {
    const error = (message) => new Error(`${index + 1}件目の${message}`);
    const { id, name, updatedAt, alignment, hasMirror, hasMaster } = row ?? {};
    if (typeof id !== "string" || !id || id !== id.trim()) throw error("idが正しくありません。");
    if (ids.has(id)) throw error("idが重複しています。");
    ids.add(id);
    if (typeof name !== "string" || !name.trim() || /[\r\n]/.test(name)) {
      throw error("キャラ名を1行で入力してください。");
    }
    if (!Number.isSafeInteger(updatedAt) || Math.abs(updatedAt) > DATE_LIMIT) {
      throw error("更新時刻にはUnixミリ秒を指定してください。");
    }
    if (!validAlignment(alignment)) throw error("性向には−100〜100の整数を指定してください。");
    if (typeof hasMirror !== "boolean" || typeof hasMaster !== "boolean") {
      throw error("鏡・巨匠にはTRUEまたはFALSEを指定してください。");
    }
    return { id, name, updatedAt, alignment, hasMirror, hasMaster };
  });
}

function parseRecords(source) {
  const records = [];
  let record = [];
  let field = "";
  let quoted = false;
  let closed = false;
  const invalidQuote = () => new Error(`${records.length + 1}行目の引用符が正しくありません。`);
  const finishField = () => {
    record.push(field);
    field = "";
    closed = false;
  };
  const finishRecord = () => {
    finishField();
    records.push(record);
    if (records.length > ROW_LIMIT + 1) throw new Error("登録できるのは100キャラまでです。");
    record = [];
  };

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char !== '"') field += char;
      else if (source[index + 1] === '"') {
        field += char;
        index += 1;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (char === ",") finishField();
    else if (char === "\r" || char === "\n") {
      finishRecord();
      if (char === "\r" && source[index + 1] === "\n") index += 1;
    } else if (closed) throw invalidQuote();
    else if (char === '"') {
      if (field) throw invalidQuote();
      quoted = true;
    } else field += char;
  }
  if (quoted) throw invalidQuote();
  if (field || closed || record.length) finishRecord();
  return records;
}

const integer = (value) => /^-?\d+$/.test(value) ? Number(value) : NaN;
const booleanValues = new Map([["TRUE", true], ["FALSE", false]]);
const spreadsheetFormula = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/u;
const requiresTextPrefix = (value) => spreadsheetFormula.test(value) || value.startsWith("'");
const encodeText = (value) => requiresTextPrefix(value) ? `'${value}` : value;
const decodeText = (value) => value.startsWith("'") && requiresTextPrefix(value.slice(1))
  ? value.slice(1) : value;
const quote = (value) => /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

export function parseCsv(source) {
  const [header, ...records] = parseRecords(source.replace(/^\uFEFF/, ""));
  if (header?.length !== CSV_COLUMNS.length || !CSV_COLUMNS.every((name, index) => header[index] === name)) {
    throw new Error("CSVの見出しを出力時と同じ6列にそろえてください。");
  }
  if (!records.length) throw new Error("CSVにキャラクターがありません。");
  return validateRows(records.map((record, index) => {
    if (record.length !== CSV_COLUMNS.length) throw new Error(`CSVの${index + 2}行目を6列にそろえてください。`);
    const [id, name, time, alignment, mirror, master] = record;
    return {
      id: decodeText(id), name: decodeText(name), updatedAt: integer(time), alignment: integer(alignment),
      hasMirror: booleanValues.get(mirror.toUpperCase()), hasMaster: booleanValues.get(master.toUpperCase()),
    };
  }));
}

export function exportCsv(rows) {
  const records = validateRows(rows).map(({ id, name, updatedAt, alignment, hasMirror, hasMaster }) => [
    encodeText(id), encodeText(name), String(updatedAt), String(alignment),
    String(hasMirror).toUpperCase(), String(hasMaster).toUpperCase(),
  ]);
  return `\uFEFF${[CSV_COLUMNS, ...records].map((record) => record.map(quote).join(",")).join("\r\n")}\r\n`;
}
