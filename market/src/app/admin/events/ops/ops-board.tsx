"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, Empty, ErrorList, Field, inputCls, Loading, Modal, PageHeader, errorText, useToast } from "@/components/ui";
import {
  attendanceSummary,
  categoryName,
  noShowCandidates,
  validateReschedule,
  waitlistOf,
  type RescheduleInput,
} from "@/lib/domain/ops";
import { formatDateKo, formatEventPeriod, getBooth, getSeller, quotaUsage } from "@/lib/domain/rules";
import type { Application, Database, MarketEvent } from "@/lib/domain/types";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import { routes } from "@/lib/routes";
import { cancelEvent, markNoShows, rescheduleEvent, setAttendance, today } from "@/lib/services";

/** 기본 선택: 오늘 진행 중 → 가장 가까운 예정 행사 */
function defaultEvent(all: MarketEvent[]): MarketEvent | undefined {
  const t = today();
  const live = all.filter((e) => e.status !== "DRAFT" && e.status !== "CANCELLED");
  return (
    live.find((e) => e.startDate <= t && t <= e.endDate) ??
    [...live].filter((e) => e.startDate >= t).sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ??
    live[0]
  );
}

export function OpsBoard() {
  const db = useDb();
  const params = useSearchParams();
  const router = useRouter();
  const scope = useAdmin(db);
  if (!db) return <Loading />;
  const event = scope.events.find((e) => e.id === params.get("id")) ?? defaultEvent(scope.events);
  const events = [...scope.events].filter((e) => e.status !== "DRAFT").sort((a, b) => a.startDate.localeCompare(b.startDate));

  return (
    <div>
      <PageHeader
        title="현장 운영"
        desc="확정 셀러의 안내문 확인·당일 체크인·무단 불참 처리, 대기자 현황, 우천 연기/행사 취소를 한 화면에서 처리합니다."
      />
      <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {events.map((e) => {
          const live = e.startDate <= today() && today() <= e.endDate;
          return (
            <button
              key={e.id}
              onClick={() => router.replace(routes.adminOps(e.id))}
              className={`shrink-0 rounded-xl border px-3 py-2 text-left text-sm ${
                e.id === event?.id ? "border-orange-500 bg-orange-50 ring-2 ring-orange-200" : "border-slate-200 bg-white hover:border-orange-300"
              }`}
            >
              <span className="block font-semibold">
                {live && <span className="mr-1 text-rose-600">● 오늘</span>}
                {e.name}
              </span>
              <span className="text-xs text-slate-500">
                {formatDateKo(e.startDate)}
                {e.status === "CANCELLED" ? " · 취소됨" : ""}
              </span>
            </button>
          );
        })}
      </div>
      {event ? <EventOps key={event.id} db={db} event={event} /> : <Empty>행사가 없습니다.</Empty>}
    </div>
  );
}

function EventOps({ db, event }: { db: Database; event: MarketEvent }) {
  const toast = useToast();
  const [rescheduling, setRescheduling] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [conflicts, setConflicts] = useState<string[] | null>(null);
  const t = today();
  const started = t >= event.startDate;
  const cancelled = event.status === "CANCELLED";
  const sum = attendanceSummary(db, event.id);
  const approved = db.applications
    .filter((a) => a.eventId === event.id && a.status === "APPROVED")
    .sort((a, b) => (getBooth(db, a.boothId)?.number ?? "").localeCompare(getBooth(db, b.boothId)?.number ?? ""));
  const notAcked = approved.filter((a) => !a.guideAckAt);
  const candidates = noShowCandidates(db, event.id);
  const waitCats = event.quotas.map((q) => ({ q, list: waitlistOf(db, event.id, q.categoryId) })).filter((x) => x.list.length);
  const usage = quotaUsage(db, event);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast(ok);
      return true;
    } catch (err) {
      toast(errorText(err), "error");
      return false;
    }
  };

  const copyUnacked = async () => {
    const lines = notAcked.map((a) => `${getSeller(db, a.sellerId)?.phone ?? ""} ${a.businessName}`);
    const text = [
      `[마켓메이트] ${event.name} 입점 안내문 확인 요청`,
      `${formatEventPeriod(event)} / ${event.venue}`,
      "'내 신청'에서 행사 안내문을 확인하고 '확인했어요'를 눌러 주세요.",
      "",
      "— 받는 사람 —",
      ...lines,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast(`미확인 ${notAcked.length}팀 연락처와 문구를 복사했습니다.`);
    } catch {
      toast("복사에 실패했습니다.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>📍 {event.region}</Badge>
              {cancelled && <Badge tone="rose">행사 취소</Badge>}
              {event.postponedFrom && !cancelled && <Badge tone="amber">일정 변경 (기존 {formatDateKo(event.postponedFrom)})</Badge>}
              {started && !cancelled && t <= event.endDate && <Badge tone="rose">● 오늘 진행</Badge>}
            </div>
            <h2 className="mt-1 text-xl font-extrabold">{event.name}</h2>
            <p className="text-sm text-slate-500">
              {formatEventPeriod(event)} · {event.venue}
            </p>
            {cancelled && event.cancelReason && <p className="mt-1 text-sm text-rose-700">취소 사유: {event.cancelReason}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={routes.adminNotices(event.id)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
              📢 공지 쓰기
            </Link>
            <Link href={routes.adminPrint(event.id)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
              🖨 배치표
            </Link>
            {!cancelled && (
              <>
                <Button variant="secondary" onClick={() => setRescheduling(true)}>
                  📆 일정 변경 (우천 연기)
                </Button>
                <Button variant="danger" onClick={() => setCancelling(true)}>
                  행사 취소
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="입점 확정" value={`${sum.approved}팀`} />
          <Stat label="안내문 확인" value={`${sum.acked} / ${sum.approved}`} warn={sum.acked < sum.approved} />
          <Stat label="체크인" value={`${sum.checkedIn} / ${sum.approved}`} warn={started && sum.checkedIn < sum.approved - sum.noShow} />
          <Stat label="무단 불참" value={`${sum.noShow}팀`} warn={sum.noShow > 0} />
        </div>
      </Card>

      {conflicts && conflicts.length > 0 && (
        <Card className="border-amber-300 bg-amber-50">
          <h3 className="font-bold text-amber-900">⚠ 새 날짜에 다른 행사와 겹치는 셀러 {conflicts.length}팀</h3>
          <p className="mt-1 text-sm text-amber-900">
            1인 1일 1행사 원칙에 걸립니다. 셀러와 통화해 어느 행사에 참여할지 정한 뒤 신청 관리에서 한쪽을 취소해 주세요.
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {conflicts.map((id) => {
              const a = db.applications.find((x) => x.id === id);
              const s = a && getSeller(db, a.sellerId);
              return (
                <li key={id}>
                  {a?.businessName} · {s?.phone}
                </li>
              );
            })}
          </ul>
          <Link href={routes.adminApplications(event.id)} className="mt-2 inline-block text-sm font-semibold text-amber-900 underline">
            신청 관리에서 처리하기 →
          </Link>
        </Card>
      )}

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">확정 셀러 · 당일 체크인</h3>
          <div className="flex flex-wrap gap-2">
            {notAcked.length > 0 && !cancelled && (
              <Button size="sm" variant="secondary" onClick={copyUnacked}>
                📋 안내문 미확인 {notAcked.length}팀 문자 복사
              </Button>
            )}
            {started && !cancelled && (
              <Button
                size="sm"
                variant="danger"
                disabled={candidates.length === 0}
                onClick={() =>
                  confirm(
                    `체크인하지 않은 ${candidates.length}팀을 무단 불참으로 처리할까요?\n각 셀러에 경고 기록(무단 불참)이 남고, 누적 기준을 넘으면 자동으로 입점이 제한됩니다.`,
                  ) && run(async () => `${await markNoShows(event.id)}`, `미체크인 ${candidates.length}팀을 무단 불참으로 처리했습니다.`)
                }
              >
                미체크인 {candidates.length}팀 무단 불참 처리
              </Button>
            )}
          </div>
        </div>
        {!started && !cancelled && (
          <p className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            체크인과 무단 불참 처리는 행사 당일({formatDateKo(event.startDate)})부터 할 수 있어요. 지금은 안내문 확인 여부를 챙겨 주세요.
          </p>
        )}
        {approved.length === 0 ? (
          <Empty>입점 확정된 셀러가 없습니다.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="py-2 pr-2">부스</th>
                  <th className="py-2 pr-2">상호 · 업종</th>
                  <th className="py-2 pr-2">연락처</th>
                  <th className="py-2 pr-2">안내문</th>
                  <th className="py-2 text-right">체크인</th>
                </tr>
              </thead>
              <tbody>
                {approved.map((a) => (
                  <AttendanceRow key={a.id} db={db} app={a} started={started} run={run} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <h3 className="font-bold">마감 업종 대기자</h3>
        {waitCats.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">대기 등록한 셀러가 없습니다.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {waitCats.map(({ q, list }) => {
              const u = usage.find((x) => x.categoryId === q.categoryId);
              return (
                <div key={q.categoryId} className="rounded-xl border border-slate-200 p-3">
                  <p className="flex items-center gap-2 font-semibold">
                    {categoryName(db, q.categoryId)}
                    {u?.soldOut ? <Badge tone="rose">마감</Badge> : <Badge tone="green">자리 {u?.remaining}개 — 1순위부터 안내 중</Badge>}
                  </p>
                  <ol className="mt-2 space-y-1 text-sm">
                    {list.map((w, i) => {
                      const s = getSeller(db, w.sellerId);
                      return (
                        <li key={w.id} className="flex gap-2">
                          <span className="w-8 font-bold text-slate-400">{i + 1}.</span>
                          <span className="flex-1">{s?.businessName}</span>
                          <span className="text-slate-500">{s?.phone}</span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <RescheduleModal
        open={rescheduling}
        db={db}
        event={event}
        onClose={() => setRescheduling(false)}
        onSubmit={async (input) => {
          try {
            const ids = await rescheduleEvent(event.id, input);
            setConflicts(ids);
            setRescheduling(false);
            toast(`일정을 변경하고 긴급 공지를 올렸습니다.${ids.length ? ` 날짜가 겹치는 셀러 ${ids.length}팀을 확인해 주세요.` : ""}`);
          } catch (err) {
            toast(errorText(err), "error");
          }
        }}
      />
      <CancelModal
        open={cancelling}
        event={event}
        onClose={() => setCancelling(false)}
        onSubmit={async (reason) => {
          if (await run(() => cancelEvent(event.id, reason), "행사를 취소하고 신청 셀러 전원에게 긴급 공지를 올렸습니다.")) setCancelling(false);
        }}
      />
    </div>
  );
}

function Stat({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`rounded-xl px-3 py-2 ${warn ? "bg-amber-50" : "bg-slate-50"}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-lg font-extrabold ${warn ? "text-amber-700" : "text-slate-800"}`}>{value}</p>
    </div>
  );
}

function AttendanceRow({
  db,
  app,
  started,
  run,
}: {
  db: Database;
  app: Application;
  started: boolean;
  run: (fn: () => Promise<unknown>, ok: string) => Promise<boolean>;
}) {
  const s = getSeller(db, app.sellerId);
  const booth = getBooth(db, app.boothId);
  return (
    <tr className="border-b border-slate-100">
      <td className="whitespace-nowrap py-2 pr-2 font-bold text-orange-700">{booth?.number ?? "-"}</td>
      <td className="py-2 pr-2">
        <p className="font-semibold">{app.businessName}</p>
        <p className="text-xs text-slate-500">{categoryName(db, app.categoryId)}</p>
      </td>
      <td className="whitespace-nowrap py-2 pr-2 text-slate-600">{s?.phone}</td>
      <td className="py-2 pr-2">{app.guideAckAt ? <Badge tone="green">✔ 확인</Badge> : <Badge tone="amber">미확인</Badge>}</td>
      <td className="py-2 text-right">
        {app.attendance === "NO_SHOW" ? (
          <Badge tone="rose">무단 불참</Badge>
        ) : app.attendance === "CHECKED_IN" ? (
          <button
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            title="체크인 취소"
            onClick={() => confirm(`${app.businessName} 체크인을 취소할까요?`) && run(() => setAttendance(app.id, false), "체크인을 취소했습니다.")}
          >
            ✔ {app.checkedInAt ? new Date(app.checkedInAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) : "완료"}
          </button>
        ) : (
          <Button size="sm" variant="secondary" disabled={!started} onClick={() => run(() => setAttendance(app.id, true), `${app.businessName} 체크인 완료`)}>
            체크인
          </Button>
        )}
      </td>
    </tr>
  );
}

function RescheduleModal({
  open,
  db,
  event,
  onClose,
  onSubmit,
}: {
  open: boolean;
  db: Database;
  event: MarketEvent;
  onClose: () => void;
  onSubmit: (input: RescheduleInput) => Promise<void>;
}) {
  const [input, setInput] = useState<RescheduleInput>({
    startDate: event.startDate,
    endDate: event.endDate,
    applyDeadline: event.applyDeadline,
    reason: "",
  });
  const [tried, setTried] = useState(false);
  const errors = tried ? validateReschedule(db, event.id, input) : [];
  const set = (k: keyof RescheduleInput, v: string) => setInput((x) => ({ ...x, [k]: v }));

  return (
    <Modal open={open} title="일정 변경 (우천 연기 등)" onClose={onClose}>
      <p className="mb-3 text-sm text-slate-600">
        신청과 배정 부스는 그대로 유지되고, 신청 셀러·대기자에게 긴급 공지가 올라갑니다. 새 날짜에 다른 행사와 겹치는 셀러는 따로 알려 드려요.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="새 시작일">
          <input
            type="date"
            className={inputCls}
            value={input.startDate}
            onChange={(e) => setInput((x) => ({ ...x, startDate: e.target.value, endDate: x.endDate < e.target.value ? e.target.value : x.endDate }))}
          />
        </Field>
        <Field label="새 종료일">
          <input type="date" className={inputCls} value={input.endDate} onChange={(e) => set("endDate", e.target.value)} />
        </Field>
        <Field label="신청 마감일">
          <input type="date" className={inputCls} value={input.applyDeadline} onChange={(e) => set("applyDeadline", e.target.value)} />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="변경 사유">
          <input className={inputCls} value={input.reason} onChange={(e) => set("reason", e.target.value)} placeholder="예: 우천 예보로 1주 연기" />
        </Field>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {["우천 예보로 1주 연기", "강풍 예보로 연기", "장소 사정으로 일정 조정"].map((r) => (
            <button key={r} type="button" onClick={() => set("reason", r)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs hover:bg-slate-200">
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3">
        <ErrorList errors={errors} />
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          닫기
        </Button>
        <Button
          onClick={() => {
            setTried(true);
            if (validateReschedule(db, event.id, input).length === 0) void onSubmit(input);
          }}
        >
          일정 변경 + 긴급 공지
        </Button>
      </div>
    </Modal>
  );
}

function CancelModal({
  open,
  event,
  onClose,
  onSubmit,
}: {
  open: boolean;
  event: MarketEvent;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  return (
    <Modal open={open} title={`행사 취소: ${event.name}`} onClose={onClose}>
      <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
        대기·확정 신청과 대기 등록이 모두 취소됩니다 (셀러 경고 기록 없음). 신청 셀러 전원에게 긴급 공지가 올라가며 되돌릴 수 없습니다.
      </p>
      <Field label="취소 사유">
        <input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="예: 태풍 북상으로 안전상 취소" />
      </Field>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {["태풍·호우 예보로 안전상 취소", "장소 대관 취소", "주최 측 사정"].map((r) => (
          <button key={r} type="button" onClick={() => setReason(r)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs hover:bg-slate-200">
            {r}
          </button>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          닫기
        </Button>
        <Button variant="danger" disabled={!reason.trim()} onClick={() => void onSubmit(reason)}>
          행사 취소 확정
        </Button>
      </div>
    </Modal>
  );
}
