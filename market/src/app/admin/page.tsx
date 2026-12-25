"use client";

import Link from "next/link";
import { Badge, Card, Loading, PageHeader } from "@/components/ui";
import { boothSummary, formatEventPeriod, getEvent, quotaUsage } from "@/lib/domain/rules";
import { pendingDocuments } from "@/lib/domain/docs";
import { today } from "@/lib/services";
import { addDays } from "@/lib/util";
import type { AdminUser, Database, MarketEvent } from "@/lib/domain/types";
import { inquiriesInScope, notificationsInScope } from "@/lib/domain/scope";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import { routes } from "@/lib/routes";

export default function AdminDashboard() {
  const db = useDb();
  const scope = useAdmin(db);
  if (!db) return <Loading />;
  const events = [...scope.events].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const ids = new Set(events.map((e) => e.id));
  const pendingTotal = db.applications.filter((a) => a.status === "PENDING" && ids.has(a.eventId)).length;
  const totals = events.reduce(
    (acc, e) => {
      const s = boothSummary(db, e.id).all;
      acc.total += s.total;
      acc.confirmed += s.confirmed;
      acc.pending += s.pending;
      acc.available += s.available;
      return acc;
    },
    { total: 0, confirmed: 0, pending: 0, available: 0 },
  );

  // 업종 마감 매트릭스: 행사 × 업종
  const catIds = [...new Set(events.flatMap((e) => e.quotas.map((q) => q.categoryId)))];
  const cats = db.categories.filter((c) => catIds.includes(c.id));

  return (
    <div>
      <PageHeader
        title="오늘 할 일"
        desc={scope.hq ? `${scope.label} · 전 지역에서 처리할 일입니다.` : `${scope.label} · ${scope.admin?.regions.join("·")} 지역에서 처리할 일입니다.`}
        actions={
          <Link href="/admin/events/new" className="rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700">
            + 새 행사 등록
          </Link>
        }
      />

      <TodayTodo db={db} events={events} pendingTotal={pendingTotal} admin={scope.admin} sellerIds={scope.sellerIds} />

      <h2 className="mb-3 mt-8 text-lg font-extrabold">{scope.hq ? "지점별 모집 현황" : `${scope.admin?.regions.join("·")} 지역 모집 현황`}</h2>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label="진행 행사" value={events.filter((e) => e.status === "OPEN").length} unit="곳" />
        <Stat label="전체 부스" value={totals.total} unit="개" />
        <Stat label="입점 확정" value={totals.confirmed} tone="text-indigo-600" />
        <Stat label="승인 대기" value={pendingTotal} tone="text-amber-600" href={routes.adminApplications(undefined, "PENDING")} />
        <Stat label="잔여 부스" value={totals.available} tone="text-emerald-600" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {events.map((e) => (
          <EventSummaryCard key={e.id} db={db} event={e} />
        ))}
      </div>

      <Card className="mt-5 overflow-x-auto">
        <h2 className="mb-3 font-bold">업종별 마감 현황 (지점 비교)</h2>
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-slate-500">
              <th className="py-2 pr-2">업종</th>
              {events.map((e) => (
                <th key={e.id} className="px-2 py-2">{e.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cats.map((c) => (
              <tr key={c.id} className="border-b last:border-0">
                <td className="py-2 pr-2 font-medium">{c.emoji} {c.name}</td>
                {events.map((e) => {
                  const q = quotaUsage(db, e).find((x) => x.categoryId === c.id);
                  if (!q) return <td key={e.id} className="px-2 text-slate-300">미모집</td>;
                  return (
                    <td key={e.id} className="px-2 py-2">
                      <div className="flex items-center gap-2">
                        <QuotaBar approved={q.approved} pending={q.pending} max={q.maxTeams} />
                        <span className={`whitespace-nowrap text-xs ${q.soldOut ? "font-bold text-rose-600" : "text-slate-500"}`}>
                          {q.soldOut ? "마감" : `${q.used}/${q.maxTeams}`}
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-slate-500">
          <span className="mr-1 inline-block h-2 w-3 rounded-sm bg-indigo-500" />확정
          <span className="ml-3 mr-1 inline-block h-2 w-3 rounded-sm bg-amber-400" />대기 · 행사마다 자리 계산 기준(신청+확정 / 확정)이 다를 수 있습니다.
        </p>
      </Card>
    </div>
  );
}

function Stat({ label, value, unit = "건", tone = "text-slate-900", href }: { label: string; value: number; unit?: string; tone?: string; href?: string }) {
  const body = (
    <Card className="!p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${tone}`}>
        {value}
        <span className="ml-0.5 text-sm font-medium text-slate-400">{unit}</span>
      </p>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function QuotaBar({ approved, pending, max }: { approved: number; pending: number; max: number }) {
  return (
    <div className="flex h-2 w-20 overflow-hidden rounded-full bg-slate-100">
      <div className="bg-indigo-500" style={{ width: `${Math.min(100, (approved / max) * 100)}%` }} />
      <div className="bg-amber-400" style={{ width: `${Math.min(100 - (approved / max) * 100, (pending / max) * 100)}%` }} />
    </div>
  );
}

function EventSummaryCard({ db, event }: { db: Database; event: MarketEvent }) {
  const { all, byZone } = boothSummary(db, event.id);
  const pct = (n: number) => (all.total ? (n / all.total) * 100 : 0);
  const soldOut = quotaUsage(db, event).filter((q) => q.soldOut);
  const pending = db.applications.filter((a) => a.eventId === event.id && a.status === "PENDING").length;
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-slate-500">{event.region}</p>
          <h3 className="font-bold leading-snug">{event.name}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{formatEventPeriod(event)}</p>
        </div>
        <Badge tone={event.status === "OPEN" ? "green" : "slate"}>{{ OPEN: "모집중", CLOSED: "마감", DRAFT: "임시저장", CANCELLED: "취소" }[event.status]}</Badge>
      </div>

      <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-slate-100">
        <div className="bg-indigo-500" style={{ width: `${pct(all.confirmed)}%` }} title="확정" />
        <div className="bg-amber-400" style={{ width: `${pct(all.pending)}%` }} title="대기" />
        <div className="bg-emerald-400" style={{ width: `${pct(all.available)}%` }} title="잔여" />
        <div className="bg-slate-300" style={{ width: `${pct(all.unavailable)}%` }} title="이용 불가" />
      </div>
      <div className="mt-2 grid grid-cols-4 text-center text-xs">
        <div><p className="font-bold text-slate-900">{all.total}</p><p className="text-slate-500">총 부스</p></div>
        <div><p className="font-bold text-indigo-600">{all.confirmed}</p><p className="text-slate-500">확정</p></div>
        <div><p className="font-bold text-amber-600">{all.pending}</p><p className="text-slate-500">대기</p></div>
        <div><p className="font-bold text-emerald-600">{all.available}</p><p className="text-slate-500">잔여</p></div>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        🚚 푸드트럭 잔여 {byZone.FOOD_TRUCK.available}/{byZone.FOOD_TRUCK.total} · ⛺ 일반 잔여 {byZone.GENERAL.available}/{byZone.GENERAL.total}
      </p>
      {soldOut.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {soldOut.map((q) => (
            <Badge key={q.categoryId} tone="rose">{q.category?.name} 마감</Badge>
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2 border-t pt-3 text-xs font-semibold">
        <Link href={routes.adminApplications(event.id)} className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-800 hover:bg-amber-100">
          신청 관리{pending ? ` (${pending})` : ""}
        </Link>
        <Link href={routes.adminEditEvent(event.id)} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-700 hover:bg-slate-200">도면·자리 수</Link>
        <Link href={routes.adminRecruit(event.id)} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-700 hover:bg-slate-200">공석 안내</Link>
        <Link href={routes.adminPrint(event.id)} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-700 hover:bg-slate-200">배치표</Link>
      </div>
    </Card>
  );
}

/** 오늘 할 일: 누르면 바로 처리 화면으로 */
function TodayTodo({ db, events, pendingTotal, admin, sellerIds }: { db: Database; events: MarketEvent[]; pendingTotal: number; admin: AdminUser | undefined; sellerIds: Set<string> | null }) {
  const t = today();
  const ids = new Set(events.map((e) => e.id));
  const todayEvents = events.filter((e) => e.status !== "CANCELLED" && e.startDate <= t && e.endDate >= t);
  const soon = addDays(t, 3);
  const closing = events.filter((e) => e.status === "OPEN" && e.applyDeadline >= t && e.applyDeadline <= soon);
  const docs = pendingDocuments(db).filter((d) => !sellerIds || sellerIds.has(d.sellerId)).length;
  const queued = notificationsInScope(db, admin, db.notifications).filter((n) => n.sms === "QUEUED").length;
  const payReported = db.applications.filter((a) => a.status === "APPROVED" && a.payStatus === "REPORTED" && ids.has(a.eventId)).length;
  const withdraws = db.applications.filter((a) => a.status === "APPROVED" && a.withdrawRequestedAt && ids.has(a.eventId)).length;
  const inquiries = inquiriesInScope(admin, db.inquiries).filter((q) => q.status === "NEW").length;
  const unacked = db.applications.filter((a) => a.status === "APPROVED" && ids.has(a.eventId) && !a.guideAckAt && (getEvent(db, a.eventId)?.endDate ?? "") >= t).length;

  const items = [
    { icon: "📝", label: "신청 승인 대기", n: pendingTotal, href: routes.adminApplications(undefined, "PENDING"), act: "승인·반려하기" },
    { icon: "🙋", label: "셀러 불참 알림", n: withdraws, href: routes.adminApplications(undefined, "WITHDRAW"), act: "확인·취소하기" },
    { icon: "💳", label: "입금 확인 대기", n: payReported, href: routes.adminApplications(undefined, "PAY"), act: "통장 확인하기" },
    { icon: "📁", label: "서류 확인 대기", n: docs, href: routes.adminDocs, act: "서류 확인하기" },
    { icon: "✉️", label: "문자 발송 대기", n: queued, href: routes.adminOutbox, act: "발송함 열기" },
    { icon: "🎪", label: "오늘 열리는 행사", n: todayEvents.length, href: routes.adminOps(todayEvents[0]?.id), act: "현장 운영" },
    { icon: "⏰", label: "3일 안에 모집 마감", n: closing.length, href: routes.adminEvents, act: "행사 보기" },
    { icon: "🎪", label: "새 개최 문의", n: inquiries, href: "/admin/inquiries", act: "문의 확인하기" },
    { icon: "📄", label: "안내문 미확인 셀러", n: unacked, href: routes.adminApplications(undefined, "APPROVED"), act: "확정 목록 보기" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {items.map((it) => (
        <Link
          key={it.label}
          href={it.href}
          className={`flex flex-col rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md ${
            it.n > 0 ? "border-orange-200 bg-white" : "border-slate-200 bg-slate-50"
          }`}
        >
          <span className="text-sm font-semibold text-slate-600">
            {it.icon} {it.label}
          </span>
          <span className={`mt-1 text-3xl font-extrabold ${it.n > 0 ? "text-orange-600" : "text-slate-300"}`}>{it.n}</span>
          <span className={`mt-1 text-xs font-semibold ${it.n > 0 ? "text-orange-700" : "text-slate-400"}`}>{it.n > 0 ? `${it.act} →` : "없음 ✓"}</span>
        </Link>
      ))}
    </div>
  );
}

