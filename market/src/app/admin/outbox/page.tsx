"use client";

import { useState } from "react";
import { Badge, Button, Card, Empty, Loading, PageHeader, errorText, useToast } from "@/components/ui";
import { ALIMTALK_TEMPLATE, NOTIFICATION_KIND_LABEL, OPS_CONTACT, outboxCsv, smsText } from "@/lib/domain/notify";
import type { AppNotification, SmsStatus } from "@/lib/domain/types";
import { useDb } from "@/lib/hooks/use-db";
import { useAdmin } from "@/lib/hooks/use-admin";
import { notificationsInScope } from "@/lib/domain/scope";
import { markNotificationsSent } from "@/lib/services";

const TABS: { key: SmsStatus; label: string }[] = [
  { key: "QUEUED", label: "발송 대기" },
  { key: "SENT", label: "발송 완료" },
  { key: "SKIPPED", label: "앱 알림만" },
];

export default function OutboxPage() {
  const db = useDb();
  const scope = useAdmin(db);
  const toast = useToast();
  const [tab, setTab] = useState<SmsStatus>("QUEUED");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  if (!db) return <Loading />;

  const all = notificationsInScope(db, scope.admin, db.notifications).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  const list = all.filter((n) => n.sms === tab);
  const chosen = list.filter((n) => picked.has(n.id));
  const target = chosen.length ? chosen : list;
  const seller = (n: AppNotification) => db.sellers.find((s) => s.id === n.sellerId);
  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const copy = async () => {
    const text = target.map((n) => `▶ ${seller(n)?.phone ?? ""} ${seller(n)?.businessName ?? ""}\n${smsText(n, OPS_CONTACT)}`).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      toast(`${target.length}건의 받는 사람과 문구를 복사했습니다.`);
    } catch {
      toast("복사에 실패했습니다.", "error");
    }
  };
  const download = () => {
    const blob = new Blob(["\uFEFF" + outboxCsv(db, target, OPS_CONTACT)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `marketmate-sms-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const markSent = async () => {
    try {
      const n = await markNotificationsSent(target.map((x) => x.id));
      toast(`${n}건을 발송 완료로 표시했습니다.`);
      setPicked(new Set());
    } catch (err) {
      toast(errorText(err), "error");
    }
  };

  return (
    <div>
      <PageHeader
        title="문자·알림톡 발송함"
        desc="확정·반려·대기 자리·서류 반려·긴급 공지 등 셀러에게 간 알림을 문자로도 보냅니다. 셀러 앱 알림함에는 이미 들어가 있습니다."
      />
      <Card className="mb-4 border-amber-200 bg-amber-50 !p-3 text-sm text-amber-900">
        <b>발송 업체: 연동 전 (시연)</b> — 지금은 문구를 복사하거나 CSV로 받아 문자 업체 화면에서 보낸 뒤 <b>발송 완료로 표시</b>합니다.
        알림톡 업체(예: 솔라피, NHN Cloud)에 아래 템플릿 코드로 문구를 등록하고 API 키를 넣으면, 발송 대기 건이 자동으로 나가고 완료 표시도 자동으로 바뀌도록 연결할 수 있습니다.
      </Card>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setPicked(new Set());
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold ${tab === t.key ? "bg-white shadow" : "text-slate-500"}`}
            >
              {t.label} {all.filter((n) => n.sms === t.key).length}
            </button>
          ))}
        </div>
        {tab === "QUEUED" && list.length > 0 && (
          <div className="ml-auto flex flex-wrap gap-1.5">
            <Button size="sm" variant="secondary" onClick={copy}>
              {chosen.length ? `선택 ${chosen.length}건` : "전체"} 문구 복사
            </Button>
            <Button size="sm" variant="secondary" onClick={download}>
              CSV 내보내기
            </Button>
            <Button size="sm" variant="success" onClick={markSent}>
              {chosen.length ? `선택 ${chosen.length}건` : `전체 ${list.length}건`} 발송 완료로 표시
            </Button>
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <Empty>{tab === "QUEUED" ? "보낼 문자가 없습니다." : "내역이 없습니다."}</Empty>
      ) : (
        <div className="space-y-2">
          {list.map((n) => (
            <Card key={n.id} className="!p-3">
              <label className="flex cursor-pointer items-start gap-3">
                {tab === "QUEUED" && (
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-orange-600" checked={picked.has(n.id)} onChange={() => toggle(n.id)} />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge tone="orange">{NOTIFICATION_KIND_LABEL[n.kind]}</Badge>
                    <span className="font-semibold text-slate-800">{seller(n)?.businessName}</span>
                    <span className="text-slate-500">{seller(n)?.phone}</span>
                    <span className="text-slate-400">· {ALIMTALK_TEMPLATE[n.kind]}</span>
                    <span className="ml-auto text-slate-400">
                      {n.createdAt.slice(0, 16).replace("T", " ")}
                      {n.sentAt ? ` → 발송 ${n.sentAt.slice(5, 16).replace("T", " ")}` : ""}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{n.title}</p>
                  <p className="line-clamp-2 whitespace-pre-line text-xs text-slate-600">{n.body}</p>
                </div>
              </label>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
