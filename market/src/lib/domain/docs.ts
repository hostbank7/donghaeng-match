/**
 * 서류 보관함 규칙 (순수 함수)
 * - 셀러가 서류 파일과 유효기간을 올리면 운영자가 확인/반려합니다.
 * - 신청 시 보관함의 최신 서류가 행사 마지막 날 전에 만료되면 신청을 막습니다 (rules.expiredDocsForEvent).
 */
import { addDays } from "../util";
import { DOC_LABEL, latestDocument } from "./rules";
import type { Database, DocKind, DocStatus, DocumentChecks, SellerDocument } from "./types";

export const DOC_KINDS: DocKind[] = ["businessLicense", "healthCert", "insurance", "vehicleReg"];
/** 유효기간을 꼭 적어야 하는 서류 */
export const DOC_NEEDS_EXPIRY: DocKind[] = ["healthCert", "insurance"];
/** 만료 임박 기준 (일) */
export const EXPIRING_DAYS = 30;
/** 업로드 최대 크기 (바이트) — 이미지는 화면에서 줄여서 올림 */
export const MAX_DOC_BYTES = 2 * 1024 * 1024;

export const DOC_STATUS_LABEL: Record<DocStatus, string> = {
  PENDING: "확인 대기",
  VERIFIED: "확인 완료",
  REJECTED: "반려",
};

/** 화면 표시용 상태 */
export type DocState = "MISSING" | "PENDING" | "VERIFIED" | "REJECTED" | "EXPIRED" | "EXPIRING";

export const DOC_STATE_LABEL: Record<DocState, string> = {
  MISSING: "미등록",
  PENDING: "확인 대기",
  VERIFIED: "확인 완료",
  REJECTED: "반려 — 다시 올려 주세요",
  EXPIRED: "만료",
  EXPIRING: "만료 임박",
};

export function docState(db: Database, sellerId: string, kind: DocKind, today: string): { state: DocState; doc?: SellerDocument } {
  const doc = latestDocument(db, sellerId, kind);
  if (!doc) {
    const rejected = db.documents
      .filter((d) => d.sellerId === sellerId && d.kind === kind)
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))[0];
    return rejected ? { state: "REJECTED", doc: rejected } : { state: "MISSING" };
  }
  if (doc.expiresAt && doc.expiresAt < today) return { state: "EXPIRED", doc };
  if (doc.expiresAt && doc.expiresAt <= addDays(today, EXPIRING_DAYS)) return { state: "EXPIRING", doc };
  return { state: doc.status === "VERIFIED" ? "VERIFIED" : "PENDING", doc };
}

/** 신청서 서류 체크를 보관함으로 채움 (만료·반려 제외) */
export function docsOnFile(db: Database, sellerId: string, today: string): DocumentChecks {
  const ok = (k: DocKind) => {
    const { state } = docState(db, sellerId, k, today);
    return state === "VERIFIED" || state === "PENDING" || state === "EXPIRING";
  };
  return { businessLicense: ok("businessLicense"), healthCert: ok("healthCert"), insurance: ok("insurance"), vehicleReg: ok("vehicleReg") };
}

/** 셀러에게 알릴 서류 문제 (만료·만료 임박·반려) */
export function docAlerts(db: Database, sellerId: string, today: string) {
  return DOC_KINDS.map((k) => ({ kind: k, ...docState(db, sellerId, k, today) })).filter(
    (x) => x.state === "EXPIRED" || x.state === "EXPIRING" || x.state === "REJECTED",
  );
}

export interface DocUploadInput {
  sellerId: string;
  kind: DocKind;
  fileName: string;
  expiresAt?: string;
}

export function validateDocUpload(input: DocUploadInput, today: string, size?: number): string[] {
  const errors: string[] = [];
  if (!DOC_KINDS.includes(input.kind)) errors.push("서류 종류를 선택해 주세요.");
  if (!input.fileName.trim()) errors.push("파일을 선택해 주세요.");
  if (size !== undefined && size > MAX_DOC_BYTES) errors.push("파일이 너무 큽니다 (최대 2MB).");
  if (DOC_NEEDS_EXPIRY.includes(input.kind) && !input.expiresAt) errors.push(`'${DOC_LABEL[input.kind]}'는 유효기간을 입력해 주세요.`);
  if (input.expiresAt && input.expiresAt < today) errors.push("이미 유효기간이 지난 서류입니다.");
  return errors;
}

export function checkReviewDoc(doc: SellerDocument | undefined, status: DocStatus, note: string): string[] {
  if (!doc) return ["서류를 찾을 수 없습니다."];
  if (status === "PENDING") return ["확인 완료 또는 반려만 선택할 수 있습니다."];
  if (status === "REJECTED" && !note.trim()) return ["반려 사유를 입력해 주세요."];
  return [];
}

/** 운영자 확인 대기 서류 (오래된 순) */
export const pendingDocuments = (db: Database) =>
  db.documents.filter((d) => d.status === "PENDING").sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
