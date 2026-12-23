"use client";

import { isLateWithdraw, WITHDRAW_NOTICE_DAYS } from "@/lib/domain/seller-self";
import { confirmPayment } from "@/lib/services";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FloorPlan } from "@/components/floor-plan";
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorList,
  Field,
  inputCls,
  Loading,
  Modal,
  PageHeader,
  StatusBadge,
  errorText,
  useToast,
} from "@/components/ui";
import {
  APPLICATION_STATUS_LABEL,
  boothState,
  boothsOfEvent,
  checkApprove,
  checkReassign,
  DOC_LABEL,
  findDateConflicts,
  getBooth,
  getCategory,
  getEvent,
  getSeller,
  isRestricted,
  requiredDocs,
} from "@/lib/domain/rules";
import type { Application, ApplicationStatus, Database, DocumentChecks } from "@/lib/domain/types";
import { DocChips } from "@/components/doc-review";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import {
  addPenalty,
  approveApplication,
  cancelApprovedApplication,
  reassignBooth,
  rejectApplication,
  today,
} from "@/lib/services";

const STATUS_TABS: (ApplicationStatus | "ALL" | "WITHDRAW" | "PAY")[] = ["PENDING", "WITHDRAW", "PAY", "APPROVED", "REJECTED", "CANCELLED", "ALL"];
/** 셀러가 '입금했어요'를 눌렀고 아직 확인 전 */
const isPayReported = (a: Application) => a.status === "APPROVED" && a.payStatus === "REPORTED";
/** 셀러가 '불참 알리기'를 눌렀고 아직 처리 안 된 확정 건 */
const isWithdrawReq = (a: Application) => a.status === "APPROVED" && !!a.withdrawRequestedAt;
const QUICK_REASONS = [
  "동일 업종 셀러가 이미 다수 신청되어 있습니다.",
  "필수 서류(보건증/보험) 확인이 되지 않습니다.",
  "판매 품목 사진이 제출되지 않았습니다.",
  "부스 규격에 맞지 않는 차량입니다.",
];

export function ApplicationsManager() {
  const db = useDb();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const scope = useAdmin(db);

  const eventId = params.get("event") ?? "ALL";
  const status = (params.get("status") as ApplicationStatus | "ALL" | "WITHDRAW" | "PAY" | null) ?? "PENDING";
  const [categoryId, setCategoryId] = useState("ALL");
  const [q, setQ] = useState("");
  const [rejecting, setRejecting] = useState<Application | null>(null);
  const [cancelling, setCancelling] = useState<Application | null>(null);
  const [moving, setMoving] = useState<Application | null>(null);

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    next.set(k, v);
    router.replace(`${pathname}?${next.toString()}`);
  };

  if (!db) return <Loading />;

  const inScope = new Set(scope.events.map((e) => e.id));
  const scopedApps = db.applications.filter((a) => inScope.has(a.eventId));
  const filtered = scopedApps
    .filter((a) => eventId === "ALL" || a.eventId === eventId)
    .filter((a) => status === "ALL" || (status === "WITHDRAW" ? isWithdrawReq(a) : status === "PAY" ? isPayReported(a) : a.status === status))
    .filter((a) => categoryId === "ALL" || a.categoryId === categoryId)
    .filter((a) => !q || `${a.businessName} ${a.menus.join(" ")} ${getSeller(db, a.sellerId)?.ownerName}`.includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const countBy = (s: ApplicationStatus | "ALL" | "WITHDRAW" | "PAY") =>
    scopedApps.filter(
      (a) =>
        (eventId === "ALL" || a.eventId === eventId) &&
        (s === "ALL" || (s === "WITHDRAW" ? isWithdrawReq(a) : s === "PAY" ? isPayReported(a) : a.status === s)),
    ).length;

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

  return (
    <div>
      <PageHeader title="신청자 승인/반려" desc="승인하면 입점 확정, 반려하면 부스와 업종 자리가 다시 열립니다." />

      <Card className="mb-4 !p-3">
        <div className="flex flex-wrap gap-2">
          <select className={`${inputCls} !w-auto`} value={eventId} onChange={(e) => setParam("event", e.target.value)} aria-label="행사">
            <option value="ALL">{scope.hq ? "전체 행사" : "담당 지역 전체"}</option>
            {scope.events.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
          <select className={`${inputCls} !w-auto`} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="업종">
            <option value="ALL">전체 업종</option>
            {db.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input className={`${inputCls} !w-auto min-w-0 flex-1`} placeholder="상호·메뉴·대표자 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="mt-3 flex gap-1 overflow-x-auto">
          {STATUS_TABS.map((s) => (
            <button
              key={s}
              onClick={() => setParam("status", s)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold ${status === s ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {s === "ALL" ? "전체" : s === "WITHDRAW" ? "🙋 불참 알림" : s === "PAY" ? "💳 입금 확인 대기" : APPLICATION_STATUS_LABEL[s]}{" "}
              <span className={(s === "WITHDRAW" || s === "PAY") && countBy(s) > 0 ? "font-extrabold text-rose-500" : "opacity-60"}>{countBy(s)}</span>
            </button>
          ))}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Empty>해당 조건의 신청이 없습니다.</Empty>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <ApplicationRow
              key={a.id}
              db={db}
              app={a}
              showEvent={eventId === "ALL"}
              onApprove={() => run(() => approveApplication(a.id), `${a.businessName} 입점 확정`)}
              onReject={() => setRejecting(a)}
              onMove={() => setMoving(a)}
              onCancel={() => setCancelling(a)}
              onAcceptWithdraw={() => {
                if (!confirm(`${a.businessName}의 불참 알림대로 확정을 취소할까요? 자리가 다시 열리고 대기 셀러에게 알림이 갑니다.`)) return;
                run(() => cancelApprovedApplication(a.id, `셀러 불참 알림: ${a.withdrawReason ?? ""}`), "불참 알림대로 취소했습니다. 공석 안내를 보내 보세요.");
              }}
              onPay={(ok) =>
                run(() => confirmPayment(a.id, ok), ok ? `${a.businessName} 입금을 확인했습니다.` : `${a.businessName} 입금 확인을 취소했습니다.`)
              }
              onNoShow={() => {
                if (!confirm(`${a.businessName}을(를) 무단 불참으로 기록할까요?`)) return;
                run(() => addPenalty(a.sellerId, "NO_SHOW", `${getEvent(db, a.eventId)?.name} 무단 불참`, a.eventId), "무단 불참을 기록했습니다.");
              }}
            />
          ))}
        </div>
      )}

      <ReasonModal
        title="신청 반려"
        app={rejecting}
        onClose={() => setRejecting(null)}
        cta="반려하기"
        onSubmit={(reason) => run(() => rejectApplication(rejecting!.id, reason), "반려 처리했습니다. 부스와 업종 자리가 다시 열렸습니다.")}
      />
      <ReasonModal
        title="확정 취소 (공석 전환)"
        app={cancelling}
        onClose={() => setCancelling(null)}
        cta="취소 처리"
        quick={["셀러 사정으로 참가 취소 요청", "운영 사유로 부스 축소"]}
        onSubmit={(reason) => run(() => cancelApprovedApplication(cancelling!.id, reason), "취소 처리했습니다. 공석 안내를 보내 보세요.")}
      />
      {moving && (
        <MoveModal
          db={db}
          app={moving}
          onClose={() => setMoving(null)}
          onMove={(boothId) => run(() => reassignBooth(moving.id, boothId), "부스를 재배정했습니다.")}
        />
      )}
    </div>
  );
}

function ApplicationRow({
  db,
  app,
  showEvent,
  onApprove,
  onReject,
  onMove,
  onCancel,
  onAcceptWithdraw,
  onPay,
  onNoShow,
}: {
  db: Database;
  app: Application;
  showEvent: boolean;
  onApprove: () => void;
  onReject: () => void;
  onMove: () => void;
  onCancel: () => void;
  onAcceptWithdraw: () => void;
  onPay: (ok: boolean) => void;
  onNoShow: () => void;
}) {
  const seller = getSeller(db, app.sellerId);
  const event = getEvent(db, app.eventId);
  const booth = getBooth(db, app.boothId);
  const cat = getCategory(db, app.categoryId);
  const req = requiredDocs(cat);
  const approveIssues = app.status === "PENDING" ? checkApprove(db, app) : [];
  const conflicts = event ? findDateConflicts(db, app.sellerId, event, app.id) : [];
  const p = seller?.penalty;

  return (
    <Card className="!p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-orange-50 text-center">
          <span className="text-lg font-extrabold leading-none text-orange-700">{booth?.number}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={app.status} />
            <h3 className="font-bold">{app.businessName}</h3>
            <span className="text-sm text-slate-500">{seller?.ownerName} · {seller?.phone}</span>
            <Badge tone="orange">{cat?.emoji} {cat?.name}</Badge>
            {p && isRestricted(seller!, today()) && <Badge tone="rose">🚫 입점 제한</Badge>}
            {p && p.warningCount > 0 && <Badge tone="amber">경고 {p.warningCount}</Badge>}
            {p && p.noShowCount > 0 && <Badge tone="rose">무단 불참 {p.noShowCount}</Badge>}
          </div>
          {showEvent && <p className="mt-0.5 text-xs text-slate-500">{event?.name}</p>}
          <p className="mt-1.5 text-sm">
            <span className="text-slate-400">대표 메뉴</span> {app.menus.map((m, i) => <span key={i} className="mr-1 rounded bg-slate-100 px-1.5 py-0.5">{m}</span>)}
          </p>
          {app.vehicleMemo && <p className="mt-1 text-sm text-slate-600"><span className="text-slate-400">메모</span> {app.vehicleMemo}</p>}
          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
            {(Object.keys(DOC_LABEL) as (keyof DocumentChecks)[])
              .filter((k) => req.includes(k) || app.docs[k])
              .map((k) => (
                <span key={k} className={app.docs[k] ? "text-emerald-700" : "font-semibold text-rose-600"}>
                  {app.docs[k] ? "✔" : "✖"} {DOC_LABEL[k]}
                </span>
              ))}
          </p>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
            서류함 <DocChips db={db} sellerId={app.sellerId} kinds={req} />
          </div>
          {conflicts.length > 0 && (
            <p className="mt-1 text-xs text-amber-700">
              ⚠ 같은 날짜 다른 행사 신청: {conflicts.map((c) => `${getEvent(db, c.eventId)?.name}(${APPLICATION_STATUS_LABEL[c.status]})`).join(", ")}
            </p>
          )}
          {app.rejectReason && <p className="mt-1 text-xs text-rose-700">사유: {app.rejectReason}</p>}
          {app.status === "APPROVED" && event?.payAccount && (
            <p className="mt-1.5 text-xs">
              {app.payStatus === "CONFIRMED" ? (
                <Badge tone="green">💳 입금 확인 완료{app.payConfirmedAt ? ` · ${app.payConfirmedAt.slice(5, 10).replace("-", "/")}` : ""}</Badge>
              ) : app.payStatus === "REPORTED" ? (
                <Badge tone="amber">💳 셀러가 입금했다고 알림 · 입금자 {app.payDepositor}</Badge>
              ) : (
                <Badge tone="slate">💳 입금 전</Badge>
              )}
            </p>
          )}
          {isWithdrawReq(app) && event && (
            <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <b>🙋 셀러가 불참을 알렸어요</b> · {new Date(app.withdrawRequestedAt!).toLocaleDateString("ko-KR")}
              {isLateWithdraw(event, app.withdrawRequestedAt!.slice(0, 10)) ? (
                <Badge tone="rose" className="ml-2">행사 {WITHDRAW_NOTICE_DAYS}일 전 이후 알림</Badge>
              ) : (
                <Badge tone="green" className="ml-2">{WITHDRAW_NOTICE_DAYS}일 전까지 알림</Badge>
              )}
              <span className="block text-xs">사유: {app.withdrawReason}</span>
            </div>
          )}
          <p className="mt-1 text-[11px] text-slate-400">신청 {new Date(app.createdAt).toLocaleString("ko-KR")}</p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 md:w-44 md:flex-col">
          {app.status === "PENDING" && (
            <>
              <Button variant="success" onClick={onApprove} disabled={approveIssues.length > 0} title={approveIssues.join("\n")}>
                승인
              </Button>
              <Button variant="danger" onClick={onReject}>반려</Button>
            </>
          )}
          {(app.status === "PENDING" || app.status === "APPROVED") && (
            <Button variant="secondary" size="sm" onClick={onMove}>부스 재배정</Button>
          )}
          {isWithdrawReq(app) && (
            <Button variant="danger" size="sm" onClick={onAcceptWithdraw}>요청대로 취소</Button>
          )}
          {app.status === "APPROVED" && event?.payAccount && app.payStatus !== "CONFIRMED" && (
            <Button variant={app.payStatus === "REPORTED" ? "success" : "secondary"} size="sm" onClick={() => onPay(true)}>
              입금 확인
            </Button>
          )}
          {app.status === "APPROVED" && app.payStatus === "CONFIRMED" && (
            <Button variant="ghost" size="sm" onClick={() => confirm("입금 확인을 취소할까요?") && onPay(false)}>
              입금 확인 취소
            </Button>
          )}
          {app.status === "APPROVED" && (
            <>
              <Button variant="secondary" size="sm" onClick={onCancel}>확정 취소</Button>
              <Button variant="ghost" size="sm" onClick={onNoShow}>무단 불참</Button>
            </>
          )}
          {approveIssues.length > 0 && <p className="text-xs text-rose-600">{approveIssues.join(" ")}</p>}
        </div>
      </div>
    </Card>
  );
}

function ReasonModal({
  title,
  app,
  onClose,
  onSubmit,
  cta,
  quick = QUICK_REASONS,
}: {
  title: string;
  app: Application | null;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<boolean>;
  cta: string;
  quick?: string[];
}) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string[]>([]);
  const close = () => {
    setReason("");
    setErr([]);
    onClose();
  };
  return (
    <Modal open={!!app} title={`${title} — ${app?.businessName ?? ""}`} onClose={close}>
      <Field label="사유 (셀러에게 그대로 안내됩니다)">
        <textarea className={inputCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
      </Field>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {quick.map((r) => (
          <button key={r} type="button" onClick={() => setReason(r)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200">
            {r}
          </button>
        ))}
      </div>
      <div className="mt-3"><ErrorList errors={err} /></div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={close}>닫기</Button>
        <Button
          variant="danger"
          onClick={async () => {
            if (!reason.trim()) return setErr(["사유를 입력해 주세요."]);
            if (await onSubmit(reason)) close();
          }}
        >
          {cta}
        </Button>
      </div>
    </Modal>
  );
}

function MoveModal({ db, app, onClose, onMove }: { db: Database; app: Application; onClose: () => void; onMove: (boothId: string) => Promise<boolean> }) {
  const event = getEvent(db, app.eventId)!;
  const booths = boothsOfEvent(db, app.eventId);
  const [target, setTarget] = useState<string | null>(null);
  const issues = target ? checkReassign(db, app, target) : [];
  const current = getBooth(db, app.boothId);
  return (
    <Modal open title={`부스 재배정 — ${app.businessName}`} onClose={onClose}>
      <p className="mb-2 text-sm text-slate-600">현재 <b>{current?.number}</b> → 같은 구역의 빈(초록) 부스를 선택하세요.</p>
      <FloorPlan
        plan={event.floorPlan}
        booths={booths}
        stateOf={(b) => (b.id === app.boothId ? "PENDING" : boothState(db, b))}
        selectedId={target ?? app.boothId}
        onBoothClick={(b) => setTarget(b.id)}
        isDisabled={(b) => b.zone !== current?.zone}
      />
      <div className="mt-3"><ErrorList errors={issues} /></div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>닫기</Button>
        <Button
          disabled={!target || issues.length > 0}
          onClick={async () => {
            if (target && (await onMove(target))) onClose();
          }}
        >
          {target ? `${getBooth(db, target)?.number}(으)로 변경` : "부스 선택"}
        </Button>
      </div>
    </Modal>
  );
}
