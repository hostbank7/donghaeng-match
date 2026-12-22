"use client";

import { useState } from "react";
import { isNoticeRead, noticeTargetLabel } from "@/lib/domain/ops";
import type { Database, Notice } from "@/lib/domain/types";
import { markNoticeRead } from "@/lib/services";
import { Badge } from "./ui";

/** 펼치면 읽음 처리되는 공지 카드 (셀러용) */
export function NoticeCard({
  db,
  notice,
  sellerId,
  defaultOpen = false,
}: {
  db: Database;
  notice: Notice;
  sellerId: string | null;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const read = sellerId ? isNoticeRead(db, notice.id, sellerId) : true;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && sellerId && !read) void markNoticeRead(notice.id, sellerId).catch(() => undefined);
  };

  return (
    <article
      className={`rounded-xl border bg-white ${notice.urgent ? "border-rose-300" : notice.pinned ? "border-orange-200" : "border-slate-200"}`}
    >
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full items-start gap-2 px-4 py-3 text-left">
        {!read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" aria-label="안 읽음" />}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            {notice.urgent && <Badge tone="rose">긴급</Badge>}
            {notice.pinned && <Badge tone="orange">📌 고정</Badge>}
            <Badge>{noticeTargetLabel(db, notice)}</Badge>
          </span>
          <span className={`mt-1 block ${read ? "font-semibold text-slate-700" : "font-bold text-slate-900"}`}>{notice.title}</span>
          <span className="text-xs text-slate-400">{notice.author ? `${notice.author} · ` : ""}{notice.createdAt.slice(0, 10)}{notice.expiresAt ? ` · ${notice.expiresAt}까지 게시` : ""}</span>
        </span>
        <span className="text-slate-400">{open ? "▲" : "▼"}</span>
      </button>
      {open && <p className="whitespace-pre-line border-t border-slate-100 px-4 py-3 text-sm leading-relaxed text-slate-700">{notice.body}</p>}
    </article>
  );
}
