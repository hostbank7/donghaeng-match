"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, ErrorList, Field, inputCls, Loading, PageHeader, errorText, useToast } from "@/components/ui";
import {
  buildNoticeSms,
  isNoticeLive,
  NOTICE_AUDIENCE_LABEL,
  noticeReadStats,
  noticeTargetLabel,
  noticeTemplates,
  regionKey,
  validateNotice,
} from "@/lib/domain/ops";
import { formatDateKo } from "@/lib/domain/rules";
import type { Database, Notice, NoticeAudience, NoticeScope } from "@/lib/domain/types";
import { canEditNotice, canSeeNotice, getAdmin, isHq } from "@/lib/domain/scope";
import type { AdminUser } from "@/lib/domain/types";
import { OPS_CONTACT } from "@/lib/domain/notify";
import { useAdmin } from "@/lib/hooks/use-admin";
import { useDb } from "@/lib/hooks/use-db";
import { deleteNotice, newId, saveNotice, today } from "@/lib/services";

const CONTACT = OPS_CONTACT;

function blankNotice(eventId?: string, admin?: AdminUser): Notice {
  const regional = !!admin && admin.role === "REGION";
  return {
    id: newId("n"),
    title: "",
    body: "",
    scope: eventId ? "EVENT" : regional ? "REGION" : "ALL",
    region: !eventId && regional ? admin.regions[0] : undefined,
    eventId,
    audience: "APPROVED",
    pinned: false,
    urgent: false,
    createdAt: new Date().toISOString(),
  };
}

export function NoticesManager() {
  const db = useDb();
  const params = useSearchParams();
  const { admin } = useAdmin(db);
  const [draft, setDraft] = useState<{ notice: Notice; editing: boolean; adminId?: string }>(() => ({
    notice: blankNotice(params.get("event") ?? undefined),
    editing: false,
  }));
  if (!db) return <Loading />;
  // 계정을 바꾸면 새 공지 양식을 그 담당 범위로 다시 채움
  if (!draft.editing && draft.adminId !== admin?.id) {
    setDraft({ notice: blankNotice(params.get("event") ?? undefined, admin), editing: false, adminId: admin?.id });
    return <Loading />;
  }
  const list = db.notices.filter((n) => canSeeNotice(db, admin, n)).sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt),
  );

  return (
    <div>
      <PageHeader
        title="공지 관리"
        desc="전체·지역·행사별로 공지를 올리고, 누가 읽었는지 확인해 안 읽은 셀러에게만 따로 문자를 보낼 수 있습니다."
      />
      <div className="grid gap-5 lg:grid-cols-[420px_1fr]">
        <NoticeForm
          key={draft.notice.id}
          db={db}
          initial={draft.notice}
          editing={draft.editing}
          admin={admin}
          onDone={() => setDraft({ notice: blankNotice(undefined, admin), editing: false, adminId: admin?.id })}
        />
        <div className="space-y-3">
          {list.map((n) => (
            <NoticeRow
              key={n.id}
              db={db}
              notice={n}
              editable={canEditNotice(db, admin, n)}
              onEdit={() => setDraft({ notice: n, editing: true, adminId: admin?.id })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function NoticeForm({
  db,
  initial,
  editing,
  admin,
  onDone,
}: {
  db: Database;
  initial: Notice;
  editing: boolean;
  admin: AdminUser | undefined;
  onDone: () => void;
}) {
  const toast = useToast();
  const [n, setN] = useState<Notice>(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const set = <K extends keyof Notice>(k: K, v: Notice[K]) => setN((x) => ({ ...x, [k]: v }));
  const hq = isHq(admin);
  const regions = hq ? [...new Set(db.events.map((e) => regionKey(e.region)))] : admin!.regions;
  const events = db.events
    .filter((e) => e.status !== "DRAFT" && (hq || admin!.regions.includes(regionKey(e.region))))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const event = n.scope === "EVENT" ? db.events.find((e) => e.id === n.eventId) : undefined;
  const preview = { ...n, audience: n.scope === "EVENT" ? n.audience : ("ALL" as NoticeAudience) };
  const recipients = n.scope === "EVENT" && !event ? 0 : noticeReadStats(db, preview).recipients.length;

  const submit = async () => {
    const v = validateNotice(db, n);
    if (!canEditNotice(db, admin, n)) v.push("담당 지역 공지만 올릴 수 있습니다. 전체 공지는 본사에 요청해 주세요.");
    if (v.length) return setErrors(v);
    try {
      await saveNotice({ ...n, author: n.author && editing ? n.author : adminDisplay(getAdmin(db, admin?.id)) });
      toast(editing ? "공지를 수정했습니다." : "공지를 올렸습니다.");
      onDone();
    } catch (err) {
      setErrors(errorText(err).split("\n"));
    }
  };

  return (
    <Card className="lg:sticky lg:top-28 lg:self-start">
      <h2 className="font-bold">{editing ? "공지 수정" : "새 공지 쓰기"}</h2>
      <div className="mt-3 space-y-3">
        <Field group label="공지 범위">
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {((hq ? ["ALL", "REGION", "EVENT"] : ["REGION", "EVENT"]) as NoticeScope[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() =>
                  setN((x) => ({
                    ...x,
                    scope: s,
                    region: s === "REGION" ? (x.region ?? regions[0]) : x.region,
                    eventId: s === "EVENT" ? (x.eventId ?? events[0]?.id) : x.eventId,
                  }))
                }
                className={`flex-1 rounded-md py-1.5 text-sm font-semibold ${n.scope === s ? "bg-white shadow" : "text-slate-500"}`}
              >
                {{ ALL: "전체", REGION: "지역", EVENT: "행사" }[s]}
              </button>
            ))}
          </div>
        </Field>
        {n.scope === "REGION" && (
          <Field label="지역">
            <select className={inputCls} value={n.region ?? ""} onChange={(e) => set("region", e.target.value)}>
              {regions.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
        )}
        {n.scope === "EVENT" && (
          <>
            <Field label="행사">
              <select className={inputCls} value={n.eventId ?? ""} onChange={(e) => set("eventId", e.target.value)}>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {formatDateKo(e.startDate)} {e.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="받는 셀러">
              <select className={inputCls} value={n.audience} onChange={(e) => set("audience", e.target.value as NoticeAudience)}>
                {(Object.keys(NOTICE_AUDIENCE_LABEL) as NoticeAudience[]).map((a) => (
                  <option key={a} value={a}>
                    {NOTICE_AUDIENCE_LABEL[a]}
                  </option>
                ))}
              </select>
            </Field>
            {event && !editing && (
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-500">템플릿</p>
                <div className="flex flex-wrap gap-1">
                  {noticeTemplates(event).map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setN((x) => ({ ...x, title: t.title, body: t.body, urgent: t.urgent, audience: t.audience }))}
                      className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        <Field label="제목">
          <input className={inputCls} value={n.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="내용">
          <textarea className={inputCls} rows={6} value={n.body} onChange={(e) => set("body", e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" className="accent-rose-600" checked={n.urgent} onChange={(e) => set("urgent", e.target.checked)} />
            🚨 긴급 (홈 상단 알림)
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" className="accent-orange-600" checked={n.pinned} onChange={(e) => set("pinned", e.target.checked)} />
            📌 상단 고정
          </label>
        </div>
        <Field label="게시 종료일 (선택)" hint="이 날짜가 지나면 셀러 화면에서 사라집니다.">
          <input type="date" className={inputCls} value={n.expiresAt ?? ""} onChange={(e) => set("expiresAt", e.target.value || undefined)} />
        </Field>
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          받는 셀러: <b>{recipients}명</b> {n.scope === "EVENT"
            ? "(지금 기준 — 이후 신청·확정되는 셀러도 자동으로 보게 됩니다)"
            : n.scope === "REGION"
              ? "(관심 지역을 안 정했거나 이 지역을 고른 셀러 + 이 지역 행사 신청자)"
              : "(전체 셀러에게 보임)"}
        </p>
        <ErrorList errors={errors} />
        <div className="flex gap-2">
          {editing && (
            <Button variant="secondary" onClick={onDone}>
              취소
            </Button>
          )}
          <Button className="flex-1" onClick={submit}>
            {editing ? "수정 저장" : "공지 올리기"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function NoticeRow({ db, notice, editable, onEdit }: { db: Database; notice: Notice; editable: boolean; onEdit: () => void }) {
  const toast = useToast();
  const [showUnread, setShowUnread] = useState(false);
  const { recipients, read, unread } = noticeReadStats(db, notice);
  const pct = recipients.length ? Math.round((read.length / recipients.length) * 100) : 0;
  const live = isNoticeLive(notice, today());

  const copySms = async () => {
    const text = [buildNoticeSms(notice, CONTACT), "", `— 받는 사람 (${unread.length}명) —`, ...unread.map((s) => `${s.phone} ${s.businessName}`)].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast(`안 읽은 ${unread.length}명 연락처와 문자 문구를 복사했습니다.`);
    } catch {
      toast("복사에 실패했습니다.", "error");
    }
  };

  return (
    <Card className={!live ? "opacity-60" : notice.urgent ? "border-rose-200" : ""}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {notice.urgent && <Badge tone="rose">긴급</Badge>}
            {notice.pinned && <Badge tone="orange">📌 고정</Badge>}
            <Badge>{noticeTargetLabel(db, notice)}</Badge>
            {!live && <Badge>게시 종료</Badge>}
          </div>
          <h3 className="mt-1 font-bold">{notice.title}</h3>
          <p className="text-xs text-slate-400">
            {notice.author ? `${notice.author} · ` : ""}
            {notice.createdAt.slice(0, 10)}
            {notice.expiresAt ? ` · ${notice.expiresAt}까지` : ""}
          </p>
        </div>
        {!editable ? (
          <Badge tone="slate">본사 공지 · 보기만</Badge>
        ) : (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={onEdit}>
            수정
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              if (!confirm("이 공지를 삭제할까요? 읽음 기록도 함께 지워집니다.")) return;
              try {
                await deleteNotice(notice.id);
                toast("공지를 삭제했습니다.");
              } catch (err) {
                toast(errorText(err), "error");
              }
            }}
          >
            삭제
          </Button>
        </div>
        )}
      </div>
      <p className="mt-2 line-clamp-2 whitespace-pre-line text-sm text-slate-600">{notice.body}</p>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            읽음 <b className="text-slate-800">{read.length}</b> / {recipients.length}명 ({pct}%)
          </span>
          {unread.length > 0 && (
            <button className="font-semibold text-orange-700 underline" onClick={() => setShowUnread((v) => !v)}>
              안 읽은 {unread.length}명 {showUnread ? "접기" : "보기"}
            </button>
          )}
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
      {showUnread && unread.length > 0 && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <ul className="max-h-40 space-y-0.5 overflow-y-auto text-xs text-slate-600">
            {unread.map((s) => (
              <li key={s.id}>
                {s.businessName} · {s.phone}
              </li>
            ))}
          </ul>
          <Button size="sm" variant="secondary" className="mt-2" onClick={copySms}>
            📋 안 읽은 셀러 문자 복사
          </Button>
        </div>
      )}
    </Card>
  );
}

const adminDisplay = (a: AdminUser | undefined) =>
  !a ? undefined : a.role === "HQ" ? `본사 ${a.name}` : `${a.regions.join("·")} 담당 ${a.name}`;
