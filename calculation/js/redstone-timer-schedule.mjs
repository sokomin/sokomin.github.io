export const MINUTE = 60_000;
const JST_OFFSET = 9 * 60 * MINUTE;
export const labels = {
  daily: "デイリーアラート",
  raid: "レイド予約",
  exchange: "かけら交換予約",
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
  const minute = date.getUTCMinutes();
  const kinds = [];
  if (minute === 50) kinds.push("daily");
  if (minute === 0) kinds.push("raid");
  if (validWeekly(weekly) && time >= weekly.from && date.getUTCDay() === weekly.day
    && date.getUTCHours() === weekly.hour && minute === weekly.minute) kinds.push("exchange");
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

export function nextAlert(now, weekly) {
  const start = nextMinute(now);
  for (let time = start; time < start + 60 * MINUTE; time += MINUTE) {
    const kinds = triggersAt(time, weekly);
    if (kinds.length) return { time, kinds };
  }
  throw new Error("Hourly alert missing");
}

export function clockLabel(time) {
  const date = japanDate(time);
  return `${weekdays[date.getUTCDay()]} ${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
}
