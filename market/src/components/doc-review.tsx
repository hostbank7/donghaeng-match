"use client";

import { useState } from "react";
import { Badge, Button, errorText, inputCls, useToast } from "@/components/ui";
import { DOC_KINDS, DOC_STATE_LABEL, docState, type DocState } from "@/lib/domain/docs";
import { DOC_LABEL } from "@/lib/domain/rules";
import type { Database, DocKind, SellerDocument } from "@/lib/domain/types";
import { openSellerDocument, reviewSellerDocument, today } from "@/lib/services";

export const DOC_STATE_TONE: Record<DocState, "slate" | "green" | "amber" | "rose" | "orange" | "sky"> = {
  MISSING: "slate",
  PENDING: "sky",
  VERIFIED: "green",
  REJECTED: "rose",
  EXPIRED: "rose",
  EXPIRING: "amber",
};

/** 셀러 서류 상태 칩 (kinds 지정 시 그 서류만) */
export function DocChips({ db, sellerId, kinds = DOC_KINDS }: { db: Database; sellerId: string; kinds?: DocKind[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {kinds.map((k) => {
        const { state, doc } = docState(db, sellerId, k, today());
        return (
          <Badge key={k} tone={DOC_STATE_TONE[state]}>
            {DOC_LABEL[k].split("(")[0]} · {DOC_STATE_LABEL[state].split(" —")[0]}
            {doc?.expiresAt && state !== "REJECTED" ? ` ~${doc.expiresAt.slice(2)}` : ""}
          </Badge>
        );
      })}
    </div>
  );
}

/** 서류 파일 열기 버튼 (샘플은 파일 없음) */
export function OpenDocButton({ doc }: { doc: SellerDocument }) {
  const toast = useToast();
  if (!doc.fileUrl) return <span className="text-xs text-slate-400">샘플(파일 없음)</span>;
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={async () => {
        try {
          const url = await openSellerDocument(doc);
          if (!url) return;
          const w = window.open();
          if (!w) return toast("팝업이 차단되었습니다.", "error");
          // data URL은 새 창 주소로 직접 열 수 없어서 문서로 감쌈
          if (url.startsWith("data:")) {
            const tag = url.startsWith("data:application/pdf") ? `<embed src="${url}" style="width:100%;height:100vh">` : `<img src="${url}" style="max-width:100%">`;
            w.document.write(`<title>${doc.fileName}</title>${tag}`);
          } else w.location.href = url;
        } catch (err) {
          toast(errorText(err), "error");
        }
      }}
    >
      파일 보기
    </Button>
  );
}

/** 운영자용: 서류 한 건 확인/반려 */
export function DocReviewItem({ doc, sellerName }: { doc: SellerDocument; sellerName?: string }) {
  const toast = useToast();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const review = async (status: "VERIFIED" | "REJECTED") => {
    try {
      await reviewSellerDocument(doc.id, status, note);
      toast(status === "VERIFIED" ? "서류를 확인 완료로 처리했습니다." : "서류를 반려했습니다. 셀러에게 다시 올려 달라는 안내가 보입니다.");
      setRejecting(false);
    } catch (err) {
      toast(errorText(err), "error");
    }
  };
  const expired = doc.expiresAt && doc.expiresAt < today();
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {sellerName && <span className="text-slate-500">{sellerName} · </span>}
            {DOC_LABEL[doc.kind]}
          </p>
          <p className="text-xs text-slate-500">
            {doc.fileName} · 올린 날 {doc.uploadedAt.slice(0, 10)} ·{" "}
            <span className={expired ? "font-semibold text-rose-600" : ""}>{doc.expiresAt ? `유효기간 ~${doc.expiresAt}` : "유효기간 없음"}</span>
          </p>
          {doc.reviewNote && <p className="mt-1 text-xs text-rose-600">반려 사유: {doc.reviewNote}</p>}
        </div>
        <div className="flex items-center gap-1">
          <OpenDocButton doc={doc} />
          {doc.status === "PENDING" ? (
            <>
              <Button size="sm" variant="success" onClick={() => review("VERIFIED")}>
                확인 완료
              </Button>
              <Button size="sm" variant="danger" onClick={() => setRejecting((v) => !v)}>
                반려
              </Button>
            </>
          ) : (
            <Badge tone={doc.status === "VERIFIED" ? "green" : "rose"}>{doc.status === "VERIFIED" ? "확인 완료" : "반려"}</Badge>
          )}
        </div>
      </div>
      {rejecting && (
        <div className="mt-2 flex gap-2">
          <input className={inputCls} placeholder="반려 사유 (셀러에게 보임)" value={note} onChange={(e) => setNote(e.target.value)} />
          <Button size="sm" variant="danger" onClick={() => review("REJECTED")}>
            반려하기
          </Button>
        </div>
      )}
    </div>
  );
}
