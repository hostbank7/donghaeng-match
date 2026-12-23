"use client";

import { useState } from "react";
import { Badge, Button, Card, Empty, inputCls, Loading, PageHeader, errorText, useToast } from "@/components/ui";
import { INQUIRY_KIND_LABEL, INQUIRY_STATUS_LABEL, INQUIRY_STATUSES } from "@/lib/domain/inquiry";
import { inquiriesInScope } from "@/lib/domain/scope";
import type { HostInquiry, InquiryStatus } from "@/lib/domain/types";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import { updateHostInquiry } from "@/lib/services";

const TONE: Record<InquiryStatus, "rose" | "amber" | "green" | "slate"> = {
  NEW: "rose",
  CONTACTED: "amber",
  CONFIRMED: "green",
  CLOSED: "slate",
};

/** 접수·처리 시각을 이 기기 시간대로 (예: 2026-12-23 13:34) */
const when = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function InquiriesPage() {
  const db = useDb();
  const scope = useAdmin(db);
  const [tab, setTab] = useState<InquiryStatus | "ALL">("NEW");
  const [open, setOpen] = useState<string | null>(null);
  if (!db) return <Loading />;

  const mine = inquiriesInScope(scope.admin, db.inquiries).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const list = tab === "ALL" ? mine : mine.filter((q) => q.status === tab);
  const count = (s: InquiryStatus) => mine.filter((q) => q.status === s).length;

  return (
    <div>
      <PageHeader
        title="행사 개최 문의"
        desc={
          scope.hq
            ? "지역에서 들어온 '행사 열어 주세요' 문의입니다. 서울·경기·인천 문의는 각 지역 운영자도 보고, '그 외' 지역은 본사 관리자만 봅니다."
            : `${scope.admin?.regions.join("·")} 지역에서 들어온 '행사 열어 주세요' 문의입니다. 연락 후 상태와 메모를 남겨 주세요.`
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {[...INQUIRY_STATUSES, "ALL" as const].map((s) => (
          <button
            key={s}
            onClick={() => setTab(s)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${tab === s ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-600"}`}
          >
            {s === "ALL" ? `전체 ${mine.length}` : `${INQUIRY_STATUS_LABEL[s]} ${count(s)}`}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty>{tab === "NEW" ? "새 문의가 없습니다." : "해당하는 문의가 없습니다."}</Empty>
      ) : (
        <div className="space-y-3">
          {list.map((q) => (
            <InquiryCard key={q.id} q={q} open={open === q.id} onToggle={() => setOpen(open === q.id ? null : q.id)} handledBy={scope.label} />
          ))}
        </div>
      )}
      <p className="mt-6 text-xs text-slate-500">
        문의는 누구나 사이트 아래쪽·홈 화면의 <b>행사 개최 문의</b>에서 남길 수 있습니다. 연락처가 들어 있어 운영자만 볼 수 있습니다.
      </p>
    </div>
  );
}

function InquiryCard({ q, open, onToggle, handledBy }: { q: HostInquiry; open: boolean; onToggle: () => void; handledBy: string }) {
  const toast = useToast();
  const [status, setStatus] = useState<InquiryStatus>(q.status === "NEW" ? "CONTACTED" : q.status);
  const [memo, setMemo] = useState(q.adminMemo ?? "");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await updateHostInquiry(q.id, status, memo, handledBy);
      toast(`'${q.orgName}' 문의를 ${INQUIRY_STATUS_LABEL[status]}(으)로 저장했습니다.`);
      onToggle();
    } catch (err) {
      toast(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="!p-0">
      <button onClick={onToggle} aria-expanded={open} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-4 text-left">
        <Badge tone={TONE[q.status]}>{INQUIRY_STATUS_LABEL[q.status]}</Badge>
        <span className="font-bold">{q.orgName}</span>
        <span className="text-sm text-slate-500">
          📍 {q.region} · {INQUIRY_KIND_LABEL[q.kind]}
          {q.preferredDate ? ` · ${q.preferredDate} 희망` : ""}
        </span>
        <span className="ml-auto text-xs text-slate-400">{when(q.createdAt)} 접수 {open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-slate-100 p-4 text-sm">
          <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[6rem_1fr]">
            <dt className="text-slate-500">담당자</dt>
            <dd>
              {q.contactName} ·{" "}
              <a href={`tel:${q.phone}`} className="font-semibold text-orange-700 underline">
                {q.phone}
              </a>
              {q.email && (
                <>
                  {" · "}
                  <a href={`mailto:${q.email}`} className="text-orange-700 underline">
                    {q.email}
                  </a>
                </>
              )}
            </dd>
            {q.venue && (
              <>
                <dt className="text-slate-500">장소</dt>
                <dd>{q.venue}</dd>
              </>
            )}
            {q.scale && (
              <>
                <dt className="text-slate-500">예상 방문객</dt>
                <dd>{q.scale}</dd>
              </>
            )}
            <dt className="text-slate-500">문의 내용</dt>
            <dd className="whitespace-pre-wrap">{q.message}</dd>
            {q.handledBy && (
              <>
                <dt className="text-slate-500">마지막 처리</dt>
                <dd>
                  {q.handledBy}
                  {q.updatedAt ? ` · ${when(q.updatedAt)}` : ""}
                </dd>
              </>
            )}
          </dl>
          <div className="grid gap-2 sm:grid-cols-[10rem_1fr_auto] sm:items-start">
            <select aria-label="처리 상태" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as InquiryStatus)}>
              {INQUIRY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {INQUIRY_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <textarea
              aria-label="상담 메모"
              className={`${inputCls} min-h-10`}
              placeholder="예: 12/20 통화, 현장 답사 1/5 예정"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
            <Button onClick={save} disabled={busy}>
              {busy ? "저장 중…" : "저장"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
