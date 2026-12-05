import { clockLabel, labels, nextAlert, nextMinute, validWeekly, weekdays } from "./redstone-timer-schedule.mjs";
import { claimAlerts, openTimerStorage, readSetting, writeSetting } from "./redstone-timer-storage.mjs";

const byId = (id) => document.getElementById(id);
const toggle = byId("timer-toggle");
const preview = byId("timer-preview");
const fileInput = byId("timer-audio");
const fileName = byId("timer-audio-name");
const weeklyForm = byId("timer-weekly");
const weeklyState = byId("timer-weekly-state");
const dayInput = byId("timer-day");
const timeInput = byId("timer-time");
const clearWeekly = byId("timer-weekly-clear");
const status = byId("timer-status");
const error = byId("timer-error");
const nextLabel = byId("timer-next");
const last = byId("timer-last");
const operationError = byId("timer-settings-error");

let db;
let audioFile;
let decoded;
let weekly;
let context;
let decoder;
let source;
let enabled = false;
let session;
let wake;
let pending = false;
let ticking = false;

function showNext() {
  if (!enabled) {
    if (nextLabel.textContent !== "—") nextLabel.textContent = "—";
    return;
  }
  const { time, kinds } = nextAlert(Date.now(), weekly);
  const value = `${clockLabel(time)}　${kinds.map((kind) => labels[kind]).join("・")}`;
  if (nextLabel.textContent !== value) nextLabel.textContent = value;
}

function showWeekly() {
  const exists = validWeekly(weekly);
  dayInput.value = exists ? String(weekly.day) : "";
  timeInput.value = exists
    ? `${String(weekly.hour).padStart(2, "0")}:${String(weekly.minute).padStart(2, "0")}` : "";
  weeklyState.textContent = exists ? `毎週 ${weekdays[weekly.day]}曜 ${timeInput.value}` : "曜日・時刻を設定";
  clearWeekly.disabled = !exists;
  showNext();
}

function setBusy(value) {
  pending = value;
  toggle.disabled = value || !audioFile;
  preview.disabled = value || !audioFile;
  fileInput.disabled = value;
}

function audioContext() {
  if (!context) context = new AudioContext();
  return context;
}

async function resumeFromClick() {
  const audio = audioContext();
  await audio.resume();
  if (audio.state !== "running") throw new Error("Audio unavailable");
  decoded ??= await audio.decodeAudioData(await audioFile.arrayBuffer());
}

function playSound() {
  if (context.state !== "running") throw new Error("Audio suspended");
  const sound = context.createBufferSource();
  sound.buffer = decoded;
  sound.connect(context.destination);
  sound.onended = () => {
    sound.disconnect();
    if (source === sound) source = undefined;
  };
  if (source) source.stop();
  sound.start();
  source = sound;
}

function setEnabled(value) {
  enabled = value;
  toggle.textContent = value ? "停止" : "有効にする";
  status.textContent = value ? "通知オン" : "通知オフ";
  if (!value) {
    session = undefined;
    clearTimeout(wake);
    if (source) source.stop();
    showNext();
  }
}

function scheduleWake() {
  if (!enabled) return;
  clearTimeout(wake);
  const now = Date.now();
  wake = setTimeout(tick, nextMinute(now) - now);
}

async function tick() {
  if (!enabled || ticking) return;
  ticking = true;
  const activeSession = session;
  const stillActive = () => session === activeSession;
  try {
    if (context.state !== "running") throw new Error("Audio suspended");
    const alerts = await claimAlerts(db, Date.now(), activeSession.firstMinute, () =>
      stillActive() && context.state === "running");
    if (stillActive() && alerts.length) {
      playSound();
      last.textContent = alerts.map(({ kind, time }) => `${clockLabel(time)} ${labels[kind]}`).join("・");
    }
  } catch {
    if (stillActive()) {
      setEnabled(false);
      error.textContent = "通知音を鳴らせませんでした。もう一度有効にしてください。";
    }
  } finally {
    ticking = false;
    showNext();
    scheduleWake();
  }
}

toggle.addEventListener("click", async () => {
  if (pending) return;
  error.textContent = "";
  if (enabled) {
    setEnabled(false);
    return;
  }
  setBusy(true);
  try {
    await resumeFromClick();
    session = { firstMinute: nextMinute(Date.now()) };
    setEnabled(true);
    showNext();
    scheduleWake();
  } catch {
    error.textContent = "通知音を再生できません。音声ファイルを選び直してください。";
  } finally {
    setBusy(false);
  }
});

preview.addEventListener("click", async () => {
  error.textContent = "";
  setBusy(true);
  try {
    await resumeFromClick();
    playSound();
  } catch {
    error.textContent = "通知音を再生できません。音声ファイルを選び直してください。";
  } finally {
    setBusy(false);
  }
});

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = "";
  error.textContent = "";
  setBusy(true);
  try {
    decoder ??= new OfflineAudioContext(1, 1, 44_100);
    const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
    try {
      await writeSetting(db, "audio", file);
    } catch {
      error.textContent = "音声を保存できませんでした。ブラウザーの保存設定を確認してください。";
      return;
    }
    audioFile = file;
    decoded = buffer;
    fileName.textContent = file.name;
  } catch {
    error.textContent = "この音声ファイルは再生できません。別のファイルを選んでください。";
  } finally {
    setBusy(false);
  }
});

async function saveWeekly(value) {
  const controls = [...weeklyForm.elements];
  for (const control of controls) control.disabled = true;
  operationError.textContent = "";
  try {
    await writeSetting(db, "weekly", value);
    weekly = value;
    showWeekly();
  } catch {
    operationError.textContent = "時刻を保存できませんでした。もう一度お試しください。";
  } finally {
    for (const control of controls) control.disabled = false;
    clearWeekly.disabled = !validWeekly(weekly);
  }
}

weeklyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const [hour, minute] = timeInput.value.split(":").map(Number);
  const value = { day: Number(dayInput.value), hour, minute, from: nextMinute(Date.now()) };
  if (dayInput.value && validWeekly(value)) void saveWeekly(value);
});

clearWeekly.addEventListener("click", () => void saveWeekly(undefined));

document.addEventListener("visibilitychange", () => {
  if (enabled) void tick();
  else if (!document.hidden) showNext();
});

window.addEventListener("pagehide", () => setEnabled(false));

try {
  db = await openTimerStorage();
  [audioFile, weekly] = await Promise.all([readSetting(db, "audio"), readSetting(db, "weekly")]);
  if (audioFile) fileName.textContent = audioFile.name;
  showWeekly();
  byId("timer-controls").disabled = false;
  setBusy(false);
} catch {
  error.textContent = "設定を読み込めません。ブラウザーの保存設定を確認してください。";
}
