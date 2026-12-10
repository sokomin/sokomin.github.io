export const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;
const JST_OFFSET = 9 * 60 * MINUTE;
const HOUR = 60 * MINUTE;
const WEEK = 7 * DAY;
export const DEFAULT_ALERT_MINUTE = 23 * 60 + 50;
const ALTERNATE_FINAL_OFFSET = 55;
export const ALTERNATE_END_OFFSET = 60;
const DAY_MINUTES = DAY / MINUTE;
export const labels = {
  daily: "デイリーアラート",
  raid: "レイド予約",
  exchange: "かけら交換予約",
  alternate: "隔日デイリーアラート",
};
export const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

export function alertMinute(value) {
  return Number.isInteger(value) && value >= 0 && value < DAY_MINUTES ? value : DEFAULT_ALERT_MINUTE;
}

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

export function jstClockLabel(time) {
  const iso = japanDate(time).toISOString();
  return iso.slice(0, 10).replaceAll("-", "/") + " " + iso.slice(11, 19);
}

function triggersAt(time, weekly, daily) {
  const date = japanDate(time);
  const hour = date.getUTCHours();
  const minute = date.getUTCMinutes();
  const kinds = [];
  if (hour * 60 + minute === alertMinute(daily?.minute) && time >= (daily?.from ?? -Infinity)) kinds.push("daily");
  if (minute === 0) kinds.push("raid");
  if (validWeekly(weekly) && time >= weekly.from && date.getUTCDay() === weekly.day
    && hour === weekly.hour && minute === weekly.minute) kinds.push("exchange");
  return kinds;
}

export function timerAllows(settings, kind, time) {
  const from = settings?.[kind];
  return from !== false && (from === undefined || time >= from);
}

export function dueAlerts(now, firstMinute, weekly, settings, daily) {
  const current = nextMinute(now) - MINUTE;
  // A delayed background callback can still deliver a recent alert.
  const earliest = Math.max(firstMinute, nextMinute(now - 90_000 - 1));
  const due = [];
  for (let time = earliest; time <= current; time += MINUTE) {
    for (const kind of triggersAt(time, weekly, daily)) {
      if (timerAllows(settings, kind, time)) due.push({ kind, time });
    }
  }
  return due;
}

function nextOccurrence(start, anchor, interval) {
  return anchor + Math.ceil((start - anchor) / interval) * interval;
}

export function nextAlert(now, weekly, alternate, settings, daily) {
  const start = nextMinute(now);
  const candidates = {};
  if (settings?.daily !== false) {
    candidates.daily = nextOccurrence(Math.max(start, settings?.daily ?? start, daily?.from ?? start),
      alertMinute(daily?.minute) * MINUTE - JST_OFFSET, DAY);
  }
  if (settings?.raid !== false) {
    candidates.raid = nextOccurrence(Math.max(start, settings?.raid ?? start), -JST_OFFSET, HOUR);
  }
  if (settings?.exchange !== false && validWeekly(weekly) && Number.isFinite(weekly.from)) {
    const sunday = 3 * DAY - JST_OFFSET;
    const anchor = sunday + weekly.day * DAY + weekly.hour * HOUR + weekly.minute * MINUTE;
    candidates.exchange = nextOccurrence(Math.max(start, settings?.exchange ?? start, weekly.from), anchor, WEEK);
  }
  if (Number.isInteger(alternate?.dueDay) && !alternate.paused) {
    const day = Math.max(alternate.dueDay, alternateSessionDay(start, alternate));
    const opening = day * DAY - JST_OFFSET + alertMinute(alternate.startMinute) * MINUTE;
    const final = opening + ALTERNATE_FINAL_OFFSET * MINUTE;
    candidates.alternate = [Math.max(start, opening), final, opening + DAY].find((time) =>
      time >= start && unseenAlternatePhase(time, alternate));
  }
  const time = Math.min(...Object.values(candidates).filter(Number.isFinite));
  if (!Number.isFinite(time)) return null;
  return { time, kinds: Object.keys(candidates).filter((kind) => candidates[kind] === time) };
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

export function alternateSessionDay(time, state) {
  const { day, minute } = japanDayAndMinute(time);
  const end = alertMinute(state?.startMinute) + ALTERNATE_END_OFFSET;
  return minute + DAY_MINUTES <= end ? day - 1 : day;
}

export function alternatePhase(time, state) {
  if (!Number.isInteger(state?.dueDay) || state.paused) return null;
  const { day, minute } = japanDayAndMinute(time);
  const session = alternateSessionDay(time, state);
  const elapsed = (day - session) * DAY_MINUTES + minute - alertMinute(state.startMinute);
  if (state.dueDay > session || elapsed < 0 || elapsed > ALTERNATE_END_OFFSET) return null;
  return { session, phase: elapsed >= ALTERNATE_FINAL_OFFSET ? "final" : "start" };
}

export function unseenAlternatePhase(time, state) {
  const phase = alternatePhase(time, state);
  if (!phase) return null;
  const notice = state.notice;
  if (notice?.session === phase.session && (notice.phase === phase.phase || notice.phase === "final")) return null;
  return phase;
}

export function advanceAlternate(state, action, now, chosenDay, startMinute) {
  if (action === "schedule") {
    if (!Number.isInteger(chosenDay) && startMinute === undefined) return state;
    const dueDay = Number.isInteger(chosenDay) ? chosenDay : state?.dueDay;
    const next = { ...state, dueDay, paused: state?.paused ?? false, notice: null };
    if (startMinute !== undefined) {
      next.startMinute = alertMinute(startMinute);
      if (dueDay === state?.dueDay && state?.notice && next.startMinute !== alertMinute(state.startMinute)) {
        next.notice = { ...state.notice, active: false };
      }
    }
    return next;
  }
  if (action === "pause") return { ...state, paused: true, notice: null };
  if (action === "resume") return Number.isInteger(state?.dueDay) || state?.startMinute !== undefined
    ? { ...state, paused: false, notice: null } : undefined;
  if (!Number.isInteger(state?.dueDay)) return state;
  if (action === "silence") {
    if (!state.notice?.active) return state;
    return { ...state, notice: { ...state.notice, active: false } };
  }
  if (action === "completed" || action === "postponed") {
    const effective = alternateSessionDay(now, state);
    if (action === "completed" && state.dueDay > effective) return state;
    const days = action === "completed" ? 2 : 1;
    return { ...state, dueDay: Math.max(state.dueDay, effective) + days, notice: null };
  }
  throw new Error("Invalid alternate alarm action");
}
