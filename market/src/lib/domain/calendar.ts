/** 월간 캘린더 계산 (순수 함수) */
import { addDays } from "../util";
import { regionKey } from "./ops";
import type { MarketEvent } from "./types";

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export const monthOf = (date: string) => date.slice(0, 7);

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

/** 일요일 시작 주 단위 날짜 (앞뒤 달 날짜 포함) */
export function monthGrid(month: string): string[][] {
  const first = `${month}-01`;
  const start = addDays(first, -new Date(`${first}T00:00:00Z`).getUTCDay());
  const weeks: string[][] = [];
  for (let d = start; weeks.length === 0 || monthOf(d) === month; ) {
    const week = Array.from({ length: 7 }, (_, i) => addDays(d, i));
    weeks.push(week);
    d = addDays(d, 7);
  }
  return weeks;
}

export const eventOnDay = (e: MarketEvent, day: string) => e.startDate <= day && day <= e.endDate;

/** 이 달에 하루라도 걸친 행사 (시작일 순) */
export function eventsInMonth(events: MarketEvent[], month: string) {
  const first = `${month}-01`;
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1);
  return events.filter((e) => e.startDate <= last && e.endDate >= first).sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name));
}

/** 지역별 색 (Tailwind 클래스) */
export function regionColor(region: string) {
  switch (regionKey(region)) {
    case "서울":
      return { chip: "bg-indigo-100 text-indigo-800", dot: "bg-indigo-500" };
    case "경기":
      return { chip: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-500" };
    case "인천":
      return { chip: "bg-sky-100 text-sky-800", dot: "bg-sky-500" };
    default:
      return { chip: "bg-slate-100 text-slate-700", dot: "bg-slate-400" };
  }
}
