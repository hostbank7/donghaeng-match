"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Card } from "@/components/ui";
import { eventOnDay, eventsInMonth, monthGrid, monthOf, regionColor, shiftMonth, WEEKDAYS } from "@/lib/domain/calendar";
import { regionKey } from "@/lib/domain/ops";
import { boothSummary, formatEventPeriod, isActive } from "@/lib/domain/rules";
import type { Application, Database, MarketEvent } from "@/lib/domain/types";
import { today } from "@/lib/services";

interface Props {
  db: Database;
  events: MarketEvent[];
  /** seller: 내 신청 표시 · admin: 확정/대기 수 표시 */
  mode: "seller" | "admin";
  sellerId?: string;
  hrefFor: (e: MarketEvent) => string;
}

/** 여러 지역 행사를 한 달 달력으로 (모바일은 목록) */
export function EventCalendar({ db, events, mode, sellerId, hrefFor }: Props) {
  const t = today();
  const [month, setMonth] = useState(monthOf(t));
  const regions = [...new Set(events.map((e) => regionKey(e.region)))].sort((a, b) => ORDER(a) - ORDER(b));
  const [hidden, setHidden] = useState<string[]>([]);
  const shown = events.filter((e) => !hidden.includes(regionKey(e.region)) && e.status !== "DRAFT");
  const monthEvents = eventsInMonth(shown, month);
  const weeks = monthGrid(month);
  const myApp = (e: MarketEvent): Application | undefined =>
    sellerId ? db.applications.find((a) => a.eventId === e.id && a.sellerId === sellerId && isActive(a)) : undefined;
  const [y, m] = month.split("-");

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button aria-label="이전 달" className="rounded-lg px-3 py-1.5 text-lg hover:bg-slate-100" onClick={() => setMonth(shiftMonth(month, -1))}>
            ‹
          </button>
          <h2 className="min-w-28 text-center text-lg font-bold" data-testid="cal-month">
            {y}년 {Number(m)}월
          </h2>
          <button aria-label="다음 달" className="rounded-lg px-3 py-1.5 text-lg hover:bg-slate-100" onClick={() => setMonth(shiftMonth(month, 1))}>
            ›
          </button>
          {month !== monthOf(t) && (
            <button className="ml-1 rounded-lg border border-slate-200 px-2 py-1 text-xs" onClick={() => setMonth(monthOf(t))}>
              오늘
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {regions.map((r) => {
            const off = hidden.includes(r);
            return (
              <button
                key={r}
                onClick={() => setHidden(off ? hidden.filter((x) => x !== r) : [...hidden, r])}
                className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${off ? "border-slate-200 text-slate-400" : "border-transparent " + regionColor(r).chip}`}
              >
                <span className={`h-2 w-2 rounded-full ${off ? "bg-slate-300" : regionColor(r).dot}`} />
                {r}
              </button>
            );
          })}
        </div>
      </div>

      {/* 데스크톱: 달력 */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-500">
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={`py-1.5 ${i === 0 ? "text-rose-500" : i === 6 ? "text-sky-600" : ""}`}>
              {w}
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} className="grid grid-cols-7 border-b border-slate-100 last:border-0">
            {week.map((day) => {
              const list = monthEvents.filter((e) => eventOnDay(e, day));
              const other = monthOf(day) !== month;
              return (
                <div key={day} className={`min-h-24 border-r border-slate-100 p-1 last:border-0 ${other ? "bg-slate-50/60" : ""}`}>
                  <div className={`mb-0.5 text-right text-xs ${day === t ? "font-bold text-orange-600" : other ? "text-slate-300" : "text-slate-500"}`}>
                    {day === t ? "오늘 " : ""}
                    {Number(day.slice(8))}
                  </div>
                  <div className="space-y-0.5">
                    {list.map((e) => (
                      <CalChip key={e.id} db={db} e={e} mode={mode} app={myApp(e)} href={hrefFor(e)} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* 모바일: 목록 */}
      <div className="space-y-2 md:hidden">
        {monthEvents.length === 0 && <p className="py-8 text-center text-sm text-slate-500">이 달에는 행사가 없습니다.</p>}
        {monthEvents.map((e) => {
          const app = myApp(e);
          const s = boothSummary(db, e.id).all;
          return (
            <Link key={e.id} href={hrefFor(e)}>
              <Card className={`!p-3 ${e.status === "CANCELLED" ? "opacity-60" : ""}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-1 h-10 w-1.5 shrink-0 rounded-full ${regionColor(e.region).dot}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">{formatEventPeriod(e)} · {e.region}</p>
                    <p className={`font-semibold ${e.status === "CANCELLED" ? "line-through" : ""}`}>{e.name}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {e.status === "CANCELLED" && <Badge tone="rose">취소</Badge>}
                      {mode === "seller" && app && <Badge tone={app.status === "APPROVED" ? "indigo" : "amber"}>{app.status === "APPROVED" ? "내 확정" : "내 신청 대기"}</Badge>}
                      {mode === "admin" && e.status !== "CANCELLED" && (
                        <Badge>확정 {s.confirmed} · 대기 {s.pending} · 잔여 {s.available}</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const ORDER = (r: string) => ({ 서울: 0, 경기: 1, 인천: 2 })[r] ?? 9;

function CalChip({ db, e, mode, app, href }: { db: Database; e: MarketEvent; mode: Props["mode"]; app?: Application; href: string }) {
  const cancelled = e.status === "CANCELLED";
  const s = mode === "admin" ? boothSummary(db, e.id).all : null;
  const mine = app ? (app.status === "APPROVED" ? "ring-2 ring-indigo-500" : "ring-2 ring-amber-400") : "";
  return (
    <Link
      href={href}
      title={`${e.name} (${formatEventPeriod(e)})`}
      className={`block truncate rounded px-1 py-0.5 text-[11px] font-medium leading-tight ${regionColor(e.region).chip} ${mine} ${cancelled ? "line-through opacity-50" : ""}`}
    >
      {app ? (app.status === "APPROVED" ? "✔ " : "⏳ ") : ""}
      {e.name}
      {s && !cancelled && <span className="block text-[10px] opacity-75">확정 {s.confirmed} · 대기 {s.pending} · 잔여 {s.available}</span>}
    </Link>
  );
}
