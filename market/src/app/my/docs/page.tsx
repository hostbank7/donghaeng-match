"use client";

import { NeedSeller } from "@/components/need-account";
import { useRef, useState } from "react";
import { DOC_STATE_TONE, OpenDocButton } from "@/components/doc-review";
import { Badge, Button, Card, ErrorList, Field, inputCls, Loading, PageHeader, errorText, useToast } from "@/components/ui";
import { DOC_KINDS, DOC_NEEDS_EXPIRY, DOC_STATE_LABEL, DOC_STATUS_LABEL, docState, EXPIRING_DAYS, MAX_DOC_BYTES, validateDocUpload } from "@/lib/domain/docs";
import { DOC_LABEL, getCategory, requiredDocs } from "@/lib/domain/rules";
import type { Database, DocKind, Seller } from "@/lib/domain/types";
import { useDb } from "@/lib/hooks/use-db";
import { useSession } from "@/lib/hooks/use-session";
import { today, uploadSellerDocument } from "@/lib/services";

const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

/** 휴대폰 사진은 크기가 커서 긴 변 1600px JPEG로 줄여서 올림 */
async function shrinkImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.size < 600 * 1024) return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.82));
}

export default function MyDocsPage() {
  const db = useDb();
  const [session] = useSession();
  if (!db) return <Loading />;
  const seller = db.sellers.find((s) => s.id === session.sellerId);
  if (!seller) return <NeedSeller />;
  const needed = new Set(requiredDocs(getCategory(db, seller.defaultCategoryId)));
  const history = db.documents.filter((d) => d.sellerId === seller.id).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

  return (
    <div>
      <PageHeader
        title="내 서류"
        desc={`한 번 올려 두면 신청서에 자동으로 체크됩니다. 유효기간이 행사일보다 먼저 끝나면 신청이 막히니, 만료 ${EXPIRING_DAYS}일 전부터 새 서류로 바꿔 주세요.`}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {DOC_KINDS.filter((k) => needed.has(k) || db.documents.some((d) => d.sellerId === seller.id && d.kind === k)).map((k) => (
          <DocSlot key={k} db={db} seller={seller} kind={k} required={needed.has(k)} />
        ))}
      </div>
      <Card className="mt-5">
        <h2 className="mb-2 font-bold">올린 기록</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">아직 올린 서류가 없습니다.</p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {history.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <b>{DOC_LABEL[d.kind]}</b> <span className="text-xs text-slate-500">{d.fileName} · {d.uploadedAt.slice(0, 10)}{d.expiresAt ? ` · ~${d.expiresAt}` : ""}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Badge tone={d.status === "VERIFIED" ? "green" : d.status === "REJECTED" ? "rose" : "sky"}>{DOC_STATUS_LABEL[d.status]}</Badge>
                  <OpenDocButton doc={d} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function DocSlot({ db, seller, kind, required }: { db: Database; seller: Seller; kind: DocKind; required: boolean }) {
  const toast = useToast();
  const { state, doc } = docState(db, seller.id, kind, today());
  const [open, setOpen] = useState(state === "MISSING" || state === "REJECTED" || state === "EXPIRED");
  const [file, setFile] = useState<File | null>(null);
  const [expiresAt, setExpiresAt] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = async () => {
    const input = { sellerId: seller.id, kind, fileName: file?.name ?? "", expiresAt: expiresAt || undefined };
    setBusy(true);
    try {
      const blob = file ? await shrinkImage(file) : new Blob([]);
      const v = validateDocUpload(input, today(), blob.size);
      if (!file) v.unshift("파일을 선택해 주세요.");
      if (v.length) return setErrors([...new Set(v)]);
      await uploadSellerDocument(input, blob);
      toast("서류를 올렸습니다. 운영팀 확인 후 '확인 완료'로 바뀝니다.");
      setFile(null);
      setExpiresAt("");
      setErrors([]);
      setOpen(false);
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      setErrors(errorText(err).split("\n"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={state === "EXPIRED" || state === "REJECTED" ? "border-rose-200" : state === "EXPIRING" ? "border-amber-200" : ""}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold">
            {DOC_LABEL[kind]} {required && <span className="text-xs font-normal text-rose-500">필수</span>}
          </h3>
          {doc && (
            <p className="mt-0.5 text-xs text-slate-500">
              {doc.fileName} · {doc.expiresAt ? `유효기간 ~${doc.expiresAt}` : "유효기간 없음"}
            </p>
          )}
        </div>
        <Badge tone={DOC_STATE_TONE[state]}>{DOC_STATE_LABEL[state]}</Badge>
      </div>
      {state === "REJECTED" && doc?.reviewNote && <p className="mt-2 rounded bg-rose-50 px-2 py-1 text-xs text-rose-700">반려 사유: {doc.reviewNote}</p>}
      {state === "EXPIRING" && <p className="mt-2 text-xs text-amber-700">곧 만료됩니다. 새 서류를 미리 올려 두세요.</p>}
      {!open ? (
        <Button size="sm" variant="secondary" className="mt-3" onClick={() => setOpen(true)}>
          {doc ? "새 서류로 바꾸기" : "올리기"}
        </Button>
      ) : (
        <div className="mt-3 space-y-2">
          <Field label="파일 (사진 또는 PDF, 최대 2MB)">
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              aria-label={`${DOC_LABEL[kind]} 파일`}
              className="block w-full text-sm file:mr-2 file:rounded-md file:border-0 file:bg-orange-50 file:px-3 file:py-1.5 file:font-semibold file:text-orange-700"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </Field>
          {file && file.type === "application/pdf" && file.size > MAX_DOC_BYTES && <p className="text-xs text-rose-600">PDF가 2MB를 넘습니다.</p>}
          <Field label={`유효기간 마지막 날${DOC_NEEDS_EXPIRY.includes(kind) ? "" : " (있으면)"}`}>
            <input type="date" aria-label={`${DOC_LABEL[kind]} 유효기간`} className={inputCls} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </Field>
          <ErrorList errors={errors} />
          <div className="flex gap-2">
            {doc && (
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                취소
              </Button>
            )}
            <Button size="sm" className="flex-1" disabled={busy} onClick={submit}>
              {busy ? "올리는 중…" : "서류 올리기"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
