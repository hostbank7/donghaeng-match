"use client";

import { missingDocsFor } from "@/lib/domain/seller-self";
import { DOC_LABEL } from "@/lib/domain/rules";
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
import { categoryName, regionKey, waitlistStatus } from "@/lib/domain/ops";
import { useDb } from "@/lib/hooks/use-db";
import { useViewer } from "@/lib/hooks/use-viewer";
import { today } from "@/lib/services";
import { routes } from "@/lib/routes";
import { mapUrl } from "@/lib/util";

const dday = (date: string) => {
  const diff = Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000);
  return diff === 0 ? "D-DAY" : diff > 0 ? `D-${diff}` : "마감";
};

const INTEREST = "관심";

export default function HomePage() {
  const db = useDb();
  const viewer = useViewer(db);
  const session = { sellerId: viewer.seller?.id ?? "" };
  const [region, setRegion] = useState("전체");
  const [onlyOpen, setOnlyOpen] = useState(true);
  const interestsKey = viewer.seller?.interestRegions?.join(",") ?? "";
  const interests = useMemo(() => (interestsKey ? interestsKey.split(",") : []), [interestsKey]);

  const events = useMemo(() => {
    if (!db) return [];
    return db.events
      .filter((e) => e.status !== "DRAFT")
      .filter((e) =>
        region === "전체" ? true : region === INTEREST ? interests.includes(regionKey(e.region)) : e.region.startsWith(region),
      )
      .filter((e) => !onlyOpen || (e.status === "OPEN" && e.applyDeadline >= today()))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [db, region, onlyOpen, interests]);

  if (!db) return <Loading />;
  const REGION_ORDER = ["서울", "경기", "인천"];
  const rank = (r: string) => (REGION_ORDER.includes(r) ? REGION_ORDER.indexOf(r) : REGION_ORDER.length);
  const regions = ["전체", ...(interests.length ? [INTEREST] : []), ...[...new Set(db.events.map((e) => e.region.split(" ")[0]))].sort((x, y) => rank(x) - rank(y))];
  const me = viewer.kind === "seller" ? viewer.seller : undefined;

  // 날짜별 그룹
  const groups = events.reduce<Record<string, MarketEvent[]>>((acc, e) => {
    (acc[e.startDate] ??= []).push(e);
    return acc;
  }, {});

  return (
    <div>
      {me ? (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">행사 찾기</h1>
            <p className="mt-1 text-sm text-slate-500">
              {getCategory(db, me.defaultCategoryId)?.emoji} {getCategory(db, me.defaultCategoryId)?.name} 기준으로 신청할 수 있는지 함께 보여 드려요.
            </p>
          </div>
          <Link href={routes.calendar} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            📅 달력으로 보기
          </Link>
        </div>
      ) : (
        <>
          <VisitorHero isAdmin={viewer.kind === "admin"} />
          <UpcomingMarkets db={db} />
        </>
      )}

      <h2 id="events" className="scroll-mt-32 text-lg font-extrabold">{me ? "모집 중인 행사" : "🙋 셀러 모집 중인 행사"}</h2>
      <p className="mb-3 text-sm text-slate-500">
        {me ? "카드를 누르면 배치도에서 빈 부스를 골라 신청할 수 있어요." : "셀러라면 남은 자리를 보고 바로 입점 신청할 수 있어요."}
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {regions.map((r) => (
          <button
            key={r}
            onClick={() => setRegion(r)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
              region === r ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-600"
            }`}
          >
            {r === INTEREST ? `⭐ 관심 지역 (${interests.join("·")})` : r}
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

      {!me && viewer.kind !== "admin" && (
        <Link
          href="/host"
          className="mt-10 flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-5 transition hover:shadow-md sm:flex-row sm:items-center"
        >
          <span className="text-3xl">🎪</span>
          <span className="flex-1">
            <span className="block font-extrabold text-slate-900">우리 동네에서도 마켓을 열고 싶다면</span>
            <span className="block text-sm text-slate-600">지자체·상가·아파트·회사 어디든 좋아요. 장소와 날짜를 남겨 주시면 지역 운영자가 연락드립니다.</span>
          </span>
          <span className="rounded-xl bg-orange-600 px-4 py-2.5 text-center text-sm font-bold text-white">행사 개최 문의 →</span>
        </Link>
      )}
    </div>
  );
}

/** 방문객용: 곧 열리는 마켓 (구경 가는 사람 기준: 언제·어디서) */
function UpcomingMarkets({ db }: { db: Database }) {
  const t = today();
  const list = db.events
    .filter((e) => e.status !== "DRAFT" && e.status !== "CANCELLED" && e.endDate >= t)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 3);
  if (list.length === 0) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-extrabold">📅 곧 열리는 마켓</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {list.map((e) => {
          const d = Math.round((new Date(`${e.startDate}T00:00:00`).getTime() - new Date(`${t}T00:00:00`).getTime()) / 86400000);
          return (
            <div key={e.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="slate">📍 {e.region}</Badge>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${d <= 0 ? "bg-rose-500 text-white" : "bg-orange-100 text-orange-700"}`}>
                  {d <= 0 ? "오늘 열려요" : `${d}일 뒤`}
                </span>
              </div>
              <h3 className="mt-2 font-bold leading-snug">{e.name}</h3>
              <p className="mt-1 text-sm text-slate-600">🗓 {formatEventPeriod(e)}</p>
              <p className="text-sm text-slate-600">📍 {e.venue}</p>
              <div className="mt-auto flex gap-2 pt-3 text-xs font-semibold">
                <a href={mapUrl(e.address || e.venue)} target="_blank" rel="noreferrer" className="rounded-lg bg-slate-100 px-3 py-1.5 text-slate-700 hover:bg-slate-200">
                  🗺 지도
                </a>
                <Link href={routes.event(e.id)} className="rounded-lg bg-orange-50 px-3 py-1.5 text-orange-700 hover:bg-orange-100">
                  자세히 →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** 방문객 첫 화면 */
function VisitorHero({ isAdmin }: { isAdmin: boolean }) {
  return (
    <>
      <section className="mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 p-5 text-white sm:p-7">
        <p className="text-sm font-semibold opacity-90">서울 · 경기 · 인천 프리마켓 · 푸드트럭</p>
        <h1 className="mt-1 text-2xl font-extrabold leading-snug sm:text-3xl">이번 주말, 어디서 열려요?</h1>
        <p className="mt-2 max-w-xl text-sm opacity-90">
          가까운 동네 마켓 일정과 장소를 한눈에. 셀러라면 가입하고 빈 부스를 골라 바로 입점 신청하세요.
        </p>
        {!isAdmin && (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/signup" className="rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-orange-600 shadow hover:bg-orange-50">
                🙋 셀러 가입하고 입점 신청
              </Link>
              <Link href="/guide" className="rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/40 hover:bg-white/25">
                📘 입점 안내 보기
              </Link>
            </div>
            <ol className="mt-4 grid max-w-xl grid-cols-3 gap-2 text-center text-[11px] font-semibold sm:text-xs">
              {[
                ["1", "셀러 가입", "1분이면 끝"],
                ["2", "서류 등록", "사업자등록증 등"],
                ["3", "부스 신청", "도면에서 골라 신청"],
              ].map(([n, t, d]) => (
                <li key={n} className="rounded-lg bg-white/10 px-2 py-2">
                  <span className="mx-auto mb-1 grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] font-extrabold text-orange-600">{n}</span>
                  {t}
                  <span className="block font-normal opacity-80">{d}</span>
                </li>
              ))}
            </ol>
          </>
        )}
        <p className="mt-3 text-[11px] opacity-75">※ 시연용 데이터: 실제 장소를 무대로 했지만 행사 일정·셀러·신청 내역은 가상의 예시입니다.</p>
      </section>
    </>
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
  const cancelled = event.status === "CANCELLED";
  const waiting = db.waitlist.find((w) => w.eventId === event.id && w.sellerId === sellerId);
  const wait = waiting && waitlistStatus(db, waiting);
  // 내 업종으로 신청할 때 아직 없는 필수 서류 (신청서 열기 전에 미리 알려 줌)
  const missing = seller && !myApp ? missingDocsFor(db, sellerId, getCategory(db, seller.defaultCategoryId), today()) : [];

  return (
    <Link
      href={routes.event(event.id)}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <Badge tone="slate">📍 {event.region}</Badge>
        {cancelled ? (
          <Badge tone="rose">행사 취소</Badge>
        ) : (
          <Badge tone={open ? "orange" : "slate"}>{open ? `모집 ${dday(event.applyDeadline)}` : "모집 마감"}</Badge>
        )}
      </div>
      {event.postponedFrom && !cancelled && (
        <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
          📆 일정 변경 — 기존 {formatDateKo(event.postponedFrom)}
        </p>
      )}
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
        {cancelled ? (
          <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 font-medium text-rose-700">행사가 취소되었습니다{event.cancelReason ? ` — ${event.cancelReason}` : ""}</p>
        ) : myApp ? (
          <p className="rounded-lg bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-700">
            ✔ 내가 신청한 행사 ({myApp.status === "APPROVED" ? "입점 확정" : "승인 대기"})
          </p>
        ) : conflict ? (
          <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 font-medium text-amber-800">
            ⚠ 같은 날 &lsquo;{getEvent(db, conflict.eventId)?.name}&rsquo;에 신청되어 있어 중복 신청 불가
          </p>
        ) : wait ? (
          <p className={`rounded-lg px-2.5 py-1.5 font-semibold ${wait.canApplyNow ? "bg-emerald-50 text-emerald-800" : "bg-sky-50 text-sky-800"}`}>
            {wait.canApplyNow ? "🔔 자리가 났어요 — 지금 신청 가능" : `⏳ ${categoryName(db, waiting.categoryId)} 대기 ${wait.position}순위`}
          </p>
        ) : myCatIssue ? (
          <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 font-medium text-rose-700">⛔ 내 업종 {myCatIssue.code === "CATEGORY_SOLD_OUT" ? "마감" : "미모집"}</p>
        ) : open && missing.length > 0 ? (
          <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 font-medium text-amber-800">
            📎 서류 {missing.length}개 부족: {missing.map((k) => DOC_LABEL[k]).join(", ")}
          </p>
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
