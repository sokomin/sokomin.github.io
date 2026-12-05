import { alternatePhase, alternateSessionDay, clockLabel, DAY, labels, nextAlert, nextMinute, validWeekly, weekdays } from "./redstone-timer-schedule.mjs";
import { claimAlerts, openTimerStorage, readSetting, updateAlternate, writeSetting } from "./redstone-timer-storage.mjs";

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
const alternateControls = byId("timer-alternate");
const alternateActions = byId("timer-alternate-actions");
const alternateSettings = byId("timer-alternate-settings");
const alternateForm = byId("timer-alternate-date-form");
const alternateDate = byId("timer-alternate-date");
const alternateStatus = byId("timer-alternate-state");
const alternateNotice = byId("timer-alternate-notice");
const alternateError = byId("timer-alternate-error");
const alternateComplete = byId("timer-alternate-complete");
const alternatePostpone = byId("timer-alternate-postpone");
const alternatePause = byId("timer-alternate-pause");
const alternateSilence = byId("timer-alternate-silence");
const alternateChannel = typeof BroadcastChannel === "function" ? new BroadcastChannel("redstone-timer-alternate") : null;

let db;
let audioFile;
let decoded;
let weekly;
let alternate;
let context;
let decoder;
let source;
let alternateSource;
let alternateSourceDay;
let enabled = false;
let session;
let wake;
let pending = false;
let ticking = false;
let savingAlternate = false;

function showNext() {
  if (!enabled) {
    if (nextLabel.textContent !== "—") nextLabel.textContent = "—";
    return;
  }
  const { time, kinds } = nextAlert(Date.now(), weekly, alternate);
  const value = `${clockLabel(time)}　${kinds.map((kind) => labels[kind]).join("・")}`;
  if (nextLabel.textContent !== value) nextLabel.textContent = value;
}

function showAlternate(state) {
  const firstSchedule = !alternate && state;
  alternate = state;
  alternateActions.hidden = !state;
  if (firstSchedule) {
    alternateDate.valueAsNumber = state.dueDay * DAY;
    alternateSettings.open = false;
  }

  const now = Date.now();
  const sessionDay = alternateSessionDay(now);
  let summary = "予定日を設定";
  if (state) {
    const date = new Date(state.dueDay * DAY);
    const day = `${date.getUTCFullYear()}/${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
    const status = state.paused ? "（停止中）" : state.dueDay < sessionDay ? "（繰越）" : "";
    summary = `${day} 23:50〜翌0:50${status}`;
  }
  if (alternateStatus.textContent !== summary) alternateStatus.textContent = summary;

  const notice = state?.notice;
  if (alternateSource && (!notice?.active || alternateSourceDay !== notice.session)) stopAlternateSound();
  const showingNotice = notice?.active && (alternateSource || alternatePhase(now, state));
  const ending = notice?.phase === "final";
  const message = showingNotice ? (ending ? "隔日デイリーの終了確認" : "隔日デイリーの作業時間です") : "";
  if (alternateNotice.textContent !== message) alternateNotice.textContent = message;
  alternateSilence.hidden = !showingNotice;
  alternateSilence.disabled = savingAlternate;
  const silenceLabel = ending ? "確認して音を止める" : "音を止めて作業開始";
  if (alternateSilence.textContent !== silenceLabel) alternateSilence.textContent = silenceLabel;
  alternateComplete.disabled = savingAlternate || !state || state.dueDay > sessionDay;
  alternatePostpone.disabled = savingAlternate;
  alternatePause.disabled = savingAlternate;
  const pauseLabel = state?.paused ? "隔日通知を再開" : "隔日通知を停止";
  if (alternatePause.textContent !== pauseLabel) alternatePause.textContent = pauseLabel;
  showNext();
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

function playSound(loopDay) {
  if (context.state !== "running") throw new Error("Audio suspended");
  const looping = loopDay !== undefined;
  if (looping) stopAlternateSound();
  const sound = context.createBufferSource();
  sound.buffer = decoded;
  sound.loop = looping;
  sound.connect(context.destination);
  sound.onended = () => {
    sound.disconnect();
    if (source === sound) source = undefined;
    if (alternateSource === sound) alternateSource = undefined;
  };
  if (!looping && source) source.stop();
  sound.start();
  if (looping) {
    alternateSource = sound;
    alternateSourceDay = loopDay;
  } else {
    source = sound;
  }
}

function stopAlternateSound() {
  if (alternateSource) alternateSource.stop();
  alternateSource = undefined;
}

function setEnabled(value) {
  enabled = value;
  toggle.textContent = value ? "停止" : "有効にする";
  status.textContent = value ? "通知オン" : "通知オフ";
  if (!value) {
    session = undefined;
    clearTimeout(wake);
    if (source) source.stop();
    stopAlternateSound();
    showAlternate(alternate);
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
    const result = await claimAlerts(db, Date.now(), activeSession.firstMinute, () =>
      stillActive() && context.state === "running");
    if (stillActive()) {
      showAlternate(result.alternate);
      const names = result.alerts.map(({ kind, time }) => `${clockLabel(time)} ${labels[kind]}`);
      if (result.alternateStarted) {
        playSound(result.alternate.notice.session);
        names.push(`${clockLabel(Date.now())} ${labels.alternate}`);
        alternateChannel?.postMessage("alternate");
      } else if (names.length) {
        playSound();
      }
      if (names.length) last.textContent = names.join("・");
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
    void tick();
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

async function changeAlternate(action, day) {
  if (savingAlternate) return;
  savingAlternate = true;
  alternateError.textContent = "";
  showAlternate(alternate);
  try {
    const result = await updateAlternate(db, action, Date.now(), day, alternate);
    showAlternate(result.state);
    if (result.stale) {
      alternateError.textContent = "別のタブで予定が変わりました。確認してから操作してください。";
      return;
    }
    if (action === "schedule") alternateSettings.open = false;
    alternateChannel?.postMessage("alternate");
    if (enabled) void tick();
  } catch {
    alternateError.textContent = "隔日デイリーの設定を保存できませんでした。";
  } finally {
    savingAlternate = false;
    showAlternate(alternate);
  }
}

alternateForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const day = alternateDate.valueAsNumber / DAY;
  if (Number.isInteger(day)) void changeAlternate("schedule", day);
});
alternateComplete.addEventListener("click", () => void changeAlternate("completed"));
alternatePostpone.addEventListener("click", () => void changeAlternate("postponed"));
alternateSilence.addEventListener("click", () => void changeAlternate("silence"));
alternatePause.addEventListener("click", () => void changeAlternate(alternate?.paused ? "resume" : "pause"));

alternateChannel?.addEventListener("message", async () => {
  if (!db) return;
  try {
    showAlternate(await readSetting(db, "alternate"));
    if (enabled) void tick();
  } catch {
    alternateError.textContent = "隔日デイリーの設定を読み込めませんでした。";
  }
});

document.addEventListener("visibilitychange", () => {
  if (enabled) void tick();
  else if (!document.hidden) showAlternate(alternate);
});

window.addEventListener("pagehide", () => setEnabled(false));

try {
  db = await openTimerStorage();
  const [savedAudio, savedWeekly, savedAlternate] = await Promise.all([
    readSetting(db, "audio"), readSetting(db, "weekly"), readSetting(db, "alternate"),
  ]);
  audioFile = savedAudio;
  weekly = savedWeekly;
  if (audioFile) fileName.textContent = audioFile.name;
  showWeekly();
  showAlternate(savedAlternate);
  byId("timer-controls").disabled = false;
  alternateControls.disabled = false;
  setBusy(false);
} catch {
  error.textContent = "設定を読み込めません。ブラウザーの保存設定を確認してください。";
}
