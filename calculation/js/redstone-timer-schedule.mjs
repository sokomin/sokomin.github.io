export const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;
const JST_OFFSET = 9 * 60 * MINUTE;
const ALTERNATE_START = 23 * 60 + 50;
const ALTERNATE_FINAL = 45;
const ALTERNATE_END = 50;
export const labels = {
  daily: "デイリーアラート",
  raid: "レイド予約",
  exchange: "かけら交換予約",
  alternate: "隔日デイリーアラート",
};
export const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

export function validWeekly(weekly) {
  return Number.isInteger(weekly?.day) && weekly.day >= 0 && weekly.day <= 6
    && Number.isInteger(weekly.hour) && weekly.hour >= 0 && weekly.hour <= 23
    && Number.isInteger(weekly.minute) && weekly.minute >= 0 && weekly.minute <= 59;
}

export function nextMinute(now) {
  return Math.floor(now / MINUTE) * MINUTE + MINUTE;
}

function japanDate(time) {
  return new Date(time + JST_OFFSET);
}

function triggersAt(time, weekly) {
  const date = japanDate(time);
  const hour = date.getUTCHours();
  const minute = date.getUTCMinutes();
  const kinds = [];
  if (hour === 23 && minute === 50) kinds.push("daily");
  if (minute === 0) kinds.push("raid");
  if (validWeekly(weekly) && time >= weekly.from && date.getUTCDay() === weekly.day
    && hour === weekly.hour && minute === weekly.minute) kinds.push("exchange");
  return kinds;
}

export function dueAlerts(now, firstMinute, weekly) {
  const current = nextMinute(now) - MINUTE;
  // A delayed background callback can still deliver a recent alert.
  const earliest = Math.max(firstMinute, nextMinute(now - 90_000 - 1));
  const due = [];
  for (let time = earliest; time <= current; time += MINUTE) {
    for (const kind of triggersAt(time, weekly)) due.push({ kind, time });
  }
  return due;
}

export function nextAlert(now, weekly, alternate) {
  const start = nextMinute(now);
  for (let time = start; time < start + 60 * MINUTE; time += MINUTE) {
    const kinds = triggersAt(time, weekly);
    if (unseenAlternatePhase(time, alternate)) kinds.push("alternate");
    if (kinds.length) return { time, kinds };
  }
  throw new Error("Hourly alert missing");
}

export function clockLabel(time) {
  const date = japanDate(time);
  return `${weekdays[date.getUTCDay()]} ${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
}

function japanDayAndMinute(time) {
  const local = time + JST_OFFSET;
  const day = Math.floor(local / DAY);
  return { day, minute: Math.floor((local - day * DAY) / MINUTE) };
}

export function alternateSessionDay(time) {
  const { day, minute } = japanDayAndMinute(time);
  return minute <= ALTERNATE_END ? day - 1 : day;
}

export function alternatePhase(time, state) {
  if (!state || state.paused) return null;
  const { day, minute } = japanDayAndMinute(time);
  const session = minute <= ALTERNATE_END ? day - 1 : day;
  if (state.dueDay > session || (minute > ALTERNATE_END && minute < ALTERNATE_START)) return null;
  return { session, phase: minute >= ALTERNATE_FINAL && minute <= ALTERNATE_END ? "final" : "start" };
}

export function unseenAlternatePhase(time, state) {
  const phase = alternatePhase(time, state);
  if (!phase) return null;
  const notice = state.notice;
  if (notice?.session === phase.session && (notice.phase === phase.phase || notice.phase === "final")) return null;
  return phase;
}

export function advanceAlternate(state, action, now, chosenDay) {
  if (action === "schedule") {
    if (!Number.isInteger(chosenDay)) return state;
    return { dueDay: chosenDay, paused: state?.paused ?? false, notice: null };
  }
  if (!state) return state;
  if (action === "pause") return { ...state, paused: true, notice: null };
  if (action === "resume") return { ...state, paused: false, notice: null };
  if (action === "silence") {
    if (!state.notice?.active) return state;
    return { ...state, notice: { ...state.notice, active: false } };
  }
  if (action === "completed" || action === "postponed") {
    const effective = alternateSessionDay(now);
    if (action === "completed" && state.dueDay > effective) return state;
    const days = action === "completed" ? 2 : 1;
    return { ...state, dueDay: Math.max(state.dueDay, effective) + days, notice: null };
  }
  throw new Error("Invalid alternate alarm action");
}
