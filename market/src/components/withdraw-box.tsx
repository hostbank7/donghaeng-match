"use client";

import { useState } from "react";
import { Button, inputCls, errorText, useToast } from "./ui";
import { isLateWithdraw, WITHDRAW_NOTICE_DAYS, daysUntil } from "@/lib/domain/seller-self";
import type { Application, MarketEvent } from "@/lib/domain/types";
import { requestWithdraw, today } from "@/lib/services";

/** 확정 건 '불참 알리기' — 운영팀이 확인 후 취소 처리 */
export function WithdrawBox({ app, event, sellerId }: { app: Application; event: MarketEvent; sellerId: string }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const t = today();
  if (event.endDate < t || app.attendance) return null;

  if (app.withdrawRequestedAt)
    return (
      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <b>🙋 불참을 알렸어요</b> ({app.withdrawRequestedAt.slice(0, 10)}) — 운영팀이 확인 후 취소 처리하면 알림으로 알려 드려요.
        <span className="block text-xs text-amber-800">사유: {app.withdrawReason}</span>
      </div>
    );

  const late = isLateWithdraw(event, t);
  const left = daysUntil(event, t);
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="mt-2 text-xs font-semibold text-slate-500 underline hover:text-rose-700">
        이 행사에 못 가게 됐어요 (불참 알리기)
      </button>
    );

  const send = async () => {
    setBusy(true);
    try {
      await requestWithdraw(app.id, sellerId, reason);
      toast("불참을 알렸습니다. 운영팀이 확인 후 연락드려요.");
      setOpen(false);
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-2 space-y-2 rounded-lg border border-rose-200 bg-white px-3 py-3 text-sm text-slate-700">
      <p className="font-bold text-rose-700">불참 알리기</p>
      <p className={`text-xs ${late ? "font-semibold text-rose-700" : "text-slate-500"}`}>
        {late
          ? `⚠ 행사까지 ${left <= 0 ? "오늘" : `${left}일`} 남았어요. ${WITHDRAW_NOTICE_DAYS}일 전이 지나 운영팀 판단에 따라 경고 기록이 남을 수 있어요. 그래도 알리지 않고 빠지는 것(무단 불참)보다 훨씬 낫습니다.`
          : `행사 ${WITHDRAW_NOTICE_DAYS}일 전까지 알리면 경고 기록이 남지 않아요. 운영팀이 확인 후 취소하고, 자리는 대기 셀러에게 넘어갑니다.`}
      </p>
      <textarea
        aria-label="불참 사유"
        className={`${inputCls} min-h-16`}
        placeholder="예: 차량 고장으로 참가가 어렵습니다"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="flex gap-2">
        <Button size="sm" variant="danger" disabled={busy || !reason.trim()} onClick={send}>
          {busy ? "보내는 중…" : "불참 알리기"}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
          닫기
        </Button>
      </div>
    </div>
  );
}

/** 행사 당일 연락처 한 줄 (전화 걸기) */
export function FieldContactLine({ label, phone }: { label: string; phone: string }) {
  if (!label) return null;
  return (
    <p className="mt-2 text-sm">
      📞 당일 문의:{" "}
      {phone ? (
        <a href={`tel:${phone}`} className="font-semibold text-orange-700 underline">
          {label}
        </a>
      ) : (
        <b>{label}</b>
      )}
    </p>
  );
}
