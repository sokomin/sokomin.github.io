import { alertMinute, ALTERNATE_END_OFFSET, alternatePhase, alternateSessionDay, clockLabel, DAY, jstClockLabel, labels, nextAlert, nextMinute, timerAllows, validWeekly, weekdays } from "./redstone-timer-schedule.mjs";
import { claimAlerts, openTimerStorage, readSetting, updateAlternate, updateTimerSetting, writeSetting } from "./redstone-timer-storage.mjs";

const byId = (id) => document.getElementById(id);
const toggle = byId("timer-toggle");
const browserToggle = byId("timer-browser");
const browserError = byId("timer-browser-error");
const preview = byId("timer-preview");
const fileInput = byId("timer-audio");
const fileName = byId("timer-audio-name");
const resetAudio = byId("timer-reset-audio");
const defaultAudioUrl = new URL("../audio/confirmation_004.ogg", import.meta.url);
const weeklyForm = byId("timer-weekly");
const weeklyState = byId("timer-weekly-state");
const dayInput = byId("timer-day");
const timeInput = byId("timer-time");
const clearWeekly = byId("timer-weekly-clear");
const status = byId("timer-status");
const error = byId("timer-error");
const audioError = byId("timer-audio-error");
const nextLabel = byId("timer-next");
const last = byId("timer-last");
const operationError = byId("timer-settings-error");
const dailyForm = byId("timer-daily-form");
const dailyInput = byId("timer-daily-time");
const dailyStatus = byId("timer-daily-state");
const dailyError = byId("timer-daily-error");
const alternateActions = byId("timer-alternate-actions");
const alternateSettings = byId("timer-alternate-settings");
const alternateForm = byId("timer-alternate-date-form");
const alternateDate = byId("timer-alternate-date");
const alternateTime = byId("timer-alternate-time");
const alternateStatus = byId("timer-alternate-state");
const alternateNotice = byId("timer-alternate-notice");
const alternateError = byId("timer-alternate-error");
const alternateComplete = byId("timer-alternate-complete");
const alternatePostpone = byId("timer-alternate-postpone");
const alternateSilence = byId("timer-alternate-silence");
const switches = Object.fromEntries(Array.from(document.querySelectorAll("[data-timer-kind]"),
  (button) => [button.dataset.timerKind, button]));
const alternateChannel = typeof BroadcastChannel === "function" ? new BroadcastChannel("redstone-timer-alternate") : null;
const supportsBrowserNotices = typeof Notification !== "undefined" && "serviceWorker" in navigator;

let db;
let audioFile;
let decoded;
let defaultBuffer;
let weekly;
let dailyTime;
let alternate;
let timerSettings;
let context;
let decoder;
let source;
let sourceKinds = [];
let alternateSource;
let alternateSourceDay;
let enabled = false;
let session;
let wake;
let pending = false;
let ticking = false;
let savingAlternate = false;
let browserNotices = false;
let browserNoticeSetup;
let browserNoticeWorker;
let savingBrowserNotices = false;
const savingTimers = new Map();

function showNext() {
  const next = enabled && nextAlert(Date.now(), weekly, alternate, timerSettings, dailyTime);
  const value = next ? `${clockLabel(next.time)}　${next.kinds.map((kind) => labels[kind]).join("・")}` : "—";
  if (nextLabel.textContent !== value) nextLabel.textContent = value;
}

function timeText(minute) {
  const hour = Math.floor(minute / 60) % 24;
  return `${String(hour).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

function inputMinute(input) {
  const [hour, minute] = input.value.split(":").map(Number);
  return hour * 60 + minute;
}

function showDaily(value) {
  dailyTime = value;
  dailyInput.value = timeText(alertMinute(value?.minute));
  dailyStatus.textContent = `毎日${dailyInput.value}`;
  showNext();
}

function showSwitch(kind, on) {
  const button = switches[kind];
  const checked = String(on);
  if (button.getAttribute("aria-checked") === checked) return;
  button.setAttribute("aria-checked", checked);
  button.textContent = on ? "ON" : "OFF";
}

function showTimerSettings(settings) {
  timerSettings = settings;
  for (const kind of ["daily", "raid", "exchange"]) showSwitch(kind, settings?.[kind] !== false);
  if (source && sourceKinds.length && sourceKinds.every((kind) => settings?.[kind] === false)) source.stop();
  showNext();
}

function closeAlternateSettings() {
  if (alternateForm.contains(document.activeElement)) alternateSettings.querySelector("summary").focus();
  alternateSettings.open = false;
}

function showAlternate(state) {
  const hasSchedule = Number.isInteger(state?.dueDay);
  const firstSchedule = hasSchedule && !Number.isInteger(alternate?.dueDay);
  const start = alertMinute(state?.startMinute);
  if (start !== alertMinute(alternate?.startMinute)) alternateTime.value = timeText(start);
  if (hasSchedule && state.dueDay !== alternate?.dueDay) alternateDate.valueAsNumber = state.dueDay * DAY;
  alternate = state;
  alternateActions.hidden = !hasSchedule;
  if (firstSchedule) closeAlternateSettings();

  const now = Date.now();
  const sessionDay = alternateSessionDay(now, state);
  let summary = "予定日を設定";
  if (hasSchedule) {
    const date = new Date(state.dueDay * DAY);
    const day = `${date.getUTCFullYear()}/${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
    const status = !state.paused && state.dueDay < sessionDay ? "（繰越）" : "";
    const end = start + ALTERNATE_END_OFFSET;
    const endLabel = end >= 24 * 60 ? `翌${timeText(end).replace(/^0/, "")}` : timeText(end);
    summary = `${day} ${timeText(start)}〜${endLabel}${status}`;
  }
  if (alternateStatus.textContent !== summary) alternateStatus.textContent = summary;

  const notice = state?.notice;
  if (alternateSource && (!notice?.active || alternateSourceDay !== notice.session)) stopAlternateSound();
  const showingNotice = notice?.active && (alternateSource || alternatePhase(now, state));
  const ending = notice?.phase === "final";
  const message = showingNotice ? (ending ? "隔日デイリーの終了確認" : "隔日デイリーの作業時間です") : "";
  if (alternateNotice.textContent !== message) alternateNotice.textContent = message;
  if (!showingNotice && document.activeElement === alternateSilence) toggle.focus();
  alternateSilence.hidden = !showingNotice;
  if (savingAlternate) alternateSilence.setAttribute("aria-disabled", "true");
  else alternateSilence.removeAttribute("aria-disabled");
  const silenceLabel = session && !session.audio
    ? (ending ? "確認" : "確認して作業開始")
    : (ending ? "確認して音を止める" : "音を止めて作業開始");
  if (alternateSilence.textContent !== silenceLabel) alternateSilence.textContent = silenceLabel;
  alternateComplete.disabled = savingAlternate || !hasSchedule || state.dueDay > sessionDay;
  alternatePostpone.disabled = savingAlternate;
  showSwitch("alternate", !state?.paused);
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

function showAudioChoice() {
  fileName.textContent = audioFile?.name ?? "既定の通知音";
  if (resetAudio) resetAudio.hidden = !audioFile;
}

function setBusy(value) {
  pending = value;
  toggle.disabled = value;
  preview.disabled = value;
  fileInput.disabled = value;
  if (resetAudio) resetAudio.disabled = value;
}

function canNotify() {
  return browserNotices && browserNoticeWorker?.active && Notification.permission === "granted";
}

function canPlay() {
  return session?.audio && context?.state === "running";
}

function renderBrowserNotices() {
  const on = Boolean(canNotify());
  browserToggle.setAttribute("aria-checked", String(on));
  browserToggle.textContent = on ? "ON" : "OFF";
}

function prepareBrowserNotices() {
  browserNoticeSetup ??= navigator.serviceWorker.register(
    new URL("../redstone-timer-notifications-sw.js", import.meta.url),
    { scope: new URL("../redstone-timer.html", import.meta.url).href },
  ).then(async (registration) => {
    if (!registration.active) {
      const worker = registration.installing || registration.waiting;
      if (!worker) throw new Error("Notification worker unavailable");
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => finish(reject), 10_000);
        function finish(settle) {
          clearTimeout(timeout);
          worker.removeEventListener("statechange", check);
          settle();
        }
        function check() {
          if (worker.state === "activated") finish(resolve);
          if (worker.state === "redundant") finish(reject);
        }
        worker.addEventListener("statechange", check);
        check();
      });
    }
    return registration;
  }).catch((failure) => {
    browserNoticeSetup = undefined;
    throw failure;
  });
  return browserNoticeSetup;
}

async function applyBrowserNotices(on, allowPrompt = false) {
  browserNotices = on;
  if (on && supportsBrowserNotices) {
    const permission = allowPrompt && Notification.permission === "default"
      ? await Notification.requestPermission() : Notification.permission;
    if (permission === "granted") {
      browserNoticeWorker = await prepareBrowserNotices();
    } else {
      browserError.textContent = permission === "denied"
        ? "ブラウザーのサイト設定で通知を許可してください。" : "ブラウザー通知を使うには通知を許可してください。";
    }
  }
  renderBrowserNotices();
}

browserToggle.addEventListener("click", async () => {
  if (savingBrowserNotices) return;
  const previous = browserNotices;
  const on = browserToggle.getAttribute("aria-checked") === "false";
  savingBrowserNotices = true;
  browserError.textContent = "";
  try {
    await applyBrowserNotices(on, true);
    await writeSetting(db, "browserNotices", Boolean(canNotify()));
    browserNotices = Boolean(canNotify());
    alternateChannel?.postMessage("browserNotices");
    if (enabled && !session.audio && !canNotify()) setEnabled(false);
  } catch {
    browserNotices = previous;
    renderBrowserNotices();
    browserError.textContent = "ブラウザー通知を設定できませんでした。もう一度お試しください。";
  } finally {
    savingBrowserNotices = false;
  }
});

async function notifyBrowser(names, silent) {
  if (!canNotify()) return;
  try {
    await browserNoticeWorker.showNotification("REDSTONE用タイマー", {
      body: names.join("\n"),
      icon: new URL("../../design/RedStoneLogo.png", import.meta.url).href,
      silent,
    });
  } catch {
    browserError.textContent = "ブラウザー通知を表示できませんでした。";
  }
}

function audioContext() {
  if (!context) context = new AudioContext();
  return context;
}

async function loadDefaultAudio(audio) {
  if (!defaultBuffer) {
    const response = await fetch(defaultAudioUrl);
    if (!response.ok) throw new Error("Default audio unavailable");
    defaultBuffer = await audio.decodeAudioData(await response.arrayBuffer());
  }
  return defaultBuffer;
}

async function resumeFromClick() {
  const audio = audioContext();
  await audio.resume();
  if (audio.state !== "running") throw new Error("Audio unavailable");
  decoded ??= audioFile
    ? await audio.decodeAudioData(await audioFile.arrayBuffer())
    : await loadDefaultAudio(audio);
}

function playSound(loopDay, kinds = []) {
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
    sourceKinds = kinds;
  }
}

function stopAlternateSound() {
  if (alternateSource) alternateSource.stop();
  alternateSource = undefined;
}

function setEnabled(value) {
  enabled = value;
  toggle.textContent = value ? "ページ内通知を停止" : "ページ内通知を有効にする";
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
    if (!canPlay() && !canNotify()) throw new Error("Notifications unavailable");
    const result = await claimAlerts(db, Date.now(), activeSession.firstMinute, () =>
      stillActive() && (canPlay() || canNotify()));
    if (stillActive()) {
      showAlternate(result.alternate);
      const alerts = result.alerts.filter(({ kind, time }) =>
        savingTimers.get(kind) !== false && timerAllows(timerSettings, kind, time));
      const names = alerts.map(({ kind, time }) => `${clockLabel(time)} ${labels[kind]}`);
      let sound = Boolean(canPlay());
      if (sound) {
        try {
          if (result.alternateStarted) playSound(result.alternate.notice.session);
          else if (names.length) playSound(undefined, alerts.map(({ kind }) => kind));
        } catch (failure) {
          if (!canNotify()) throw failure;
          sound = false;
        }
      }
      if (result.alternateStarted) {
        names.push(`${clockLabel(Date.now())} ${labels.alternate}`);
        alternateChannel?.postMessage("alternate");
      }
      if (names.length) {
        last.textContent = names.join("・");
        const noticeNames = result.alternateStarted && result.alternate.notice.phase === "final"
          ? [...names.slice(0, -1), `${clockLabel(Date.now())} 隔日デイリーの終了確認`] : names;
        void notifyBrowser(noticeNames, sound);
      }
    }
  } catch {
    if (stillActive()) {
      setEnabled(false);
      error.textContent = "通知できませんでした。設定を確認して、もう一度有効にしてください。";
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
    let audio = true;
    try {
      await resumeFromClick();
    } catch (failure) {
      if (!canNotify()) throw failure;
      audio = false;
      error.textContent = "通知音を再生できません。音声ファイルを選んでください。";
    }
    session = { firstMinute: nextMinute(Date.now()), audio };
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
  audioError.textContent = "";
  setBusy(true);
  try {
    await resumeFromClick();
    playSound();
  } catch {
    audioError.textContent = "通知音を再生できません。音声ファイルを選び直してください。";
  } finally {
    setBusy(false);
  }
});

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = "";
  audioError.textContent = "";
  setBusy(true);
  try {
    decoder ??= new OfflineAudioContext(1, 1, 44_100);
    const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
    try {
      await writeSetting(db, "audio", file);
    } catch {
      audioError.textContent = "音声を保存できませんでした。ブラウザーの保存設定を確認してください。";
      return;
    }
    audioFile = file;
    decoded = buffer;
    showAudioChoice();
  } catch {
    audioError.textContent = "この音声ファイルは再生できません。別のファイルを選んでください。";
  } finally {
    setBusy(false);
  }
});

resetAudio?.addEventListener("click", async () => {
  if (pending || !audioFile) return;
  audioError.textContent = "";
  setBusy(true);
  try {
    const replacement = session?.audio ? await loadDefaultAudio(context) : defaultBuffer;
    await writeSetting(db, "audio", undefined);
    audioFile = undefined;
    decoded = replacement;
    showAudioChoice();
  } catch {
    audioError.textContent = "既定音に戻せませんでした。もう一度お試しください。";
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

dailyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const minute = inputMinute(dailyInput);
  if (minute === alertMinute(dailyTime?.minute)) return;
  const value = { minute, from: nextMinute(Date.now()) };
  const controls = [...dailyForm.elements];
  for (const control of controls) control.disabled = true;
  dailyError.textContent = "";
  try {
    await writeSetting(db, "dailyTime", value);
    showDaily(value);
    alternateChannel?.postMessage("dailyTime");
  } catch {
    dailyError.textContent = "時刻を保存できませんでした。もう一度お試しください。";
  } finally {
    for (const control of controls) control.disabled = false;
  }
});

async function changeAlternate(action, day, startMinute) {
  if (savingAlternate) return;
  savingAlternate = true;
  alternateError.textContent = "";
  showAlternate(alternate);
  try {
    const result = await updateAlternate(db, action, Date.now(), day, alternate, startMinute);
    showAlternate(result.state);
    if (result.stale) {
      alternateError.textContent = "別のタブで予定が変わりました。確認してから操作してください。";
      return;
    }
    if (action === "schedule" && Number.isInteger(result.state?.dueDay)) {
      alternateDate.valueAsNumber = result.state.dueDay * DAY;
      closeAlternateSettings();
    }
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
  void changeAlternate("schedule", alternateDate.valueAsNumber / DAY, inputMinute(alternateTime));
});
alternateComplete.addEventListener("click", () => void changeAlternate("completed"));
alternatePostpone.addEventListener("click", () => void changeAlternate("postponed"));
alternateSilence.addEventListener("click", () => void changeAlternate("silence"));
switches.alternate.addEventListener("click", () => void changeAlternate(alternate?.paused ? "resume" : "pause"));

async function changeTimer(kind) {
  if (savingTimers.has(kind)) return;
  const on = timerSettings?.[kind] === false;
  savingTimers.set(kind, on);
  byId("timer-switch-error").textContent = "";
  try {
    showTimerSettings(await updateTimerSetting(db, kind, on, Date.now()));
    alternateChannel?.postMessage("enabledTimers");
  } catch {
    byId("timer-switch-error").textContent = "通知設定を保存できませんでした。";
  } finally {
    savingTimers.delete(kind);
  }
}

for (const kind of ["daily", "raid", "exchange"]) {
  switches[kind].addEventListener("click", () => void changeTimer(kind));
}

alternateChannel?.addEventListener("message", async ({ data }) => {
  if (!db) return;
  try {
    if (data === "enabledTimers") {
      showTimerSettings(await readSetting(db, "enabledTimers"));
    } else if (data === "dailyTime") {
      showDaily(await readSetting(db, "dailyTime"));
    } else if (data === "browserNotices") {
      browserError.textContent = "";
      await applyBrowserNotices(await readSetting(db, "browserNotices") === true);
      if (enabled && !session.audio && !canNotify()) setEnabled(false);
    } else if (data === "alternate") {
      showAlternate(await readSetting(db, "alternate"));
      if (enabled) void tick();
    }
  } catch {
    byId("timer-switch-error").textContent = "通知設定を読み込めませんでした。";
  }
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) renderBrowserNotices();
  if (enabled) void tick();
  else if (!document.hidden) showAlternate(alternate);
});

window.addEventListener("pagehide", () => setEnabled(false));

const jstClock = byId("timer-jst-clock");
if (jstClock) {
  let clockWake;

  function refreshClock() {
    clearTimeout(clockWake);
    const now = Date.now();
    const label = jstClockLabel(now);
    if (jstClock.textContent !== label) jstClock.textContent = label;
    if (!document.hidden) clockWake = setTimeout(refreshClock, 1000 - now % 1000);
  }

  document.addEventListener("visibilitychange", refreshClock);
  window.addEventListener("pageshow", refreshClock);
  refreshClock();
}

try {
  db = await openTimerStorage();
  const [savedAudio, savedWeekly, savedAlternate, savedTimers, savedBrowserNotices, savedDailyTime] = await Promise.all([
    readSetting(db, "audio"), readSetting(db, "weekly"), readSetting(db, "alternate"),
    readSetting(db, "enabledTimers"), readSetting(db, "browserNotices"), readSetting(db, "dailyTime"),
  ]);
  audioFile = savedAudio;
  weekly = savedWeekly;
  showAudioChoice();
  showDaily(savedDailyTime);
  showWeekly();
  showAlternate(savedAlternate);
  showTimerSettings(savedTimers);
  byId("timer-controls").disabled = false;
  setBusy(false);
  browserToggle.disabled = !supportsBrowserNotices;
  if (supportsBrowserNotices && savedBrowserNotices) {
    savingBrowserNotices = true;
    void applyBrowserNotices(true).catch(() => {
      browserError.textContent = "ブラウザー通知を準備できませんでした。";
    }).finally(() => { savingBrowserNotices = false; });
  }
} catch {
  error.textContent = "設定を読み込めません。ブラウザーの保存設定を確認してください。";
}
