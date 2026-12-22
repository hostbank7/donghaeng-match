"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, Empty, Loading } from "@/components/ui";
import {
  boothSummary,
  checkEligibility,
  findDateConflicts,
  formatDateKo,
  formatEventPeriod,
  getCategory,
  getEvent,
  soldOutCategories,
} from "@/lib/domain/rules";
import type { Database, MarketEvent } from "@/lib/domain/types";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { today } from "@/lib/services";
import { routes } from "@/lib/routes";

const dday = (date: string) => {
  const diff = Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000);
  return diff === 0 ? "D-DAY" : diff > 0 ? `D-${diff}` : "마감";
};

export default function HomePage() {
  const db = useDb();
  const [session] = useSession();
  const [region, setRegion] = useState("전체");
  const [onlyOpen, setOnlyOpen] = useState(true);

  const events = useMemo(() => {
    if (!db) return [];
    return db.events
      .filter((e) => e.status !== "DRAFT")
      .filter((e) => region === "전체" || e.region.startsWith(region))
      .filter((e) => !onlyOpen || (e.status === "OPEN" && e.applyDeadline >= today()))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [db, region, onlyOpen]);

  if (!db) return <Loading />;
  const REGION_ORDER = ["서울", "경기", "인천"];
  const rank = (r: string) => (REGION_ORDER.includes(r) ? REGION_ORDER.indexOf(r) : REGION_ORDER.length);
  const regions = ["전체", ...[...new Set(db.events.map((e) => e.region.split(" ")[0]))].sort((x, y) => rank(x) - rank(y))];
  const me = db.sellers.find((s) => s.id === session.sellerId);

  // 날짜별 그룹
  const groups = events.reduce<Record<string, MarketEvent[]>>((acc, e) => {
    (acc[e.startDate] ??= []).push(e);
    return acc;
  }, {});

  return (
    <div>
      <section className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 p-5 text-white sm:p-7">
        <p className="text-sm font-semibold opacity-90">통합 행사 공지 보드</p>
        <h1 className="mt-1 text-2xl font-extrabold leading-snug sm:text-3xl">
          이번 주말, 어디서 팔까요?
        </h1>
        <p className="mt-2 max-w-xl text-sm opacity-90">
          여러 지역 프리마켓·푸드트럭 행사를 한눈에 보고, 도면에서 빈 부스를 골라 바로 신청하세요.
          같은 업종은 정원이 차면 자동 마감되고, 같은 날짜에는 한 행사만 신청할 수 있어요.
        </p>
        <p className="mt-2 text-xs opacity-75">
          ※ 데모 데이터: 서울·경기·인천의 실제 장소를 무대로 했지만, 행사 일정·셀러·신청 내역은 모두 가상의 예시입니다.
        </p>
        {me && (
          <p className="mt-3 inline-block rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium">
            {me.businessName} · {getCategory(db, me.defaultCategoryId)?.emoji} {getCategory(db, me.defaultCategoryId)?.name} 셀러로 보는 중
          </p>
        )}
      </section>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {regions.map((r) => (
          <button
            key={r}
            onClick={() => setRegion(r)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
              region === r ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-600"
            }`}
          >
            {r}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-1.5 text-sm text-slate-600">
          <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} className="accent-orange-600" />
          모집 중만 보기
        </label>
      </div>

      {events.length === 0 && <Empty>조건에 맞는 행사가 없습니다.</Empty>}

      <div className="space-y-6">
        {Object.entries(groups).map(([date, list]) => (
          <section key={date}>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-500">
              📅 {formatDateKo(date)}
              {list.length > 1 && <Badge tone="sky">같은 날 {list.length}개 지점 동시 진행</Badge>}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((e) => (
                <EventCard key={e.id} db={db} event={e} sellerId={session.sellerId} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function EventCard({ db, event, sellerId }: { db: Database; event: MarketEvent; sellerId: string }) {
  const { byZone } = boothSummary(db, event.id);
  const soldOut = soldOutCategories(db, event);
  const myApp = db.applications.find(
    (a) => a.eventId === event.id && a.sellerId === sellerId && (a.status === "PENDING" || a.status === "APPROVED"),
  );
  const conflict = !myApp && findDateConflicts(db, sellerId, event)[0];
  const seller = db.sellers.find((s) => s.id === sellerId);
  const myCatIssue =
    seller &&
    !myApp &&
    checkEligibility(db, { sellerId, eventId: event.id, categoryId: seller.defaultCategoryId, today: today() }).find(
      (v) => v.code === "CATEGORY_SOLD_OUT" || v.code === "CATEGORY_NOT_ALLOWED",
    );
  const open = event.status === "OPEN" && event.applyDeadline >= today();

  return (
    <Link
      href={routes.event(event.id)}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <Badge tone="slate">📍 {event.region}</Badge>
        <Badge tone={open ? "orange" : "slate"}>{open ? `모집 ${dday(event.applyDeadline)}` : "모집 마감"}</Badge>
      </div>
      <h3 className="mt-2 text-lg font-bold leading-snug group-hover:text-orange-700">{event.name}</h3>
      <dl className="mt-2 space-y-1 text-sm text-slate-600">
        <div className="flex gap-2">
          <dt className="w-10 shrink-0 text-slate-400">일시</dt>
          <dd>{formatEventPeriod(event)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-10 shrink-0 text-slate-400">위치</dt>
          <dd>{event.venue}</dd>
        </div>
      </dl>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Remain label="🚚 푸드트럭" left={byZone.FOOD_TRUCK.available} total={byZone.FOOD_TRUCK.total} />
        <Remain label="⛺ 일반부스" left={byZone.GENERAL.available} total={byZone.GENERAL.total} />
      </div>

      {soldOut.length > 0 && (
        <div className="mt-3">
          <p className="mb-1 text-xs font-semibold text-slate-400">마감된 업종</p>
          <div className="flex flex-wrap gap-1">
            {soldOut.map((q) => (
              <Badge key={q.categoryId} tone="rose">
                {q.category?.emoji} {q.category?.name} 마감
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto pt-3 text-xs">
        {myApp ? (
          <p className="rounded-lg bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-700">
            ✔ 내가 신청한 행사 ({myApp.status === "APPROVED" ? "입점 확정" : "승인 대기"})
          </p>
        ) : conflict ? (
          <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 font-medium text-amber-800">
            ⚠ 같은 날 &lsquo;{getEvent(db, conflict.eventId)?.name}&rsquo;에 신청되어 있어 중복 신청 불가
          </p>
        ) : myCatIssue ? (
          <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 font-medium text-rose-700">⛔ 내 업종 {myCatIssue.code === "CATEGORY_SOLD_OUT" ? "마감" : "미모집"}</p>
        ) : null}
      </div>
    </Link>
  );
}

function Remain({ label, left, total }: { label: string; left: number; total: number }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-base font-bold">
        <span className={left === 0 ? "text-rose-600" : "text-emerald-600"}>{left}</span>
        <span className="text-xs font-medium text-slate-400"> / {total} 잔여</span>
      </p>
    </div>
  );
}
