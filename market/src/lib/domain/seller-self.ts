/**
 * 셀러가 스스로 하는 일: 불참 알리기(확정 건 취소 요청), 내 정보 수정
 * DB 함수 request_withdraw / update_seller_profile 와 같은 문구
 */
import { formatPhone } from "./account";
import { adminLabel } from "./scope";
import { regionKey } from "./ops";
import { daysBetween } from "../util";
import type { Application, Database, DocKind, MarketEvent, Seller } from "./types";
import { docsOnFile } from "./docs";
import { requiredDocs } from "./rules";
import type { Category } from "./types";

/** 이 날수보다 늦게 알리면 '늦은 불참 알림' (운영팀 판단으로 경고 기록) */
export const WITHDRAW_NOTICE_DAYS = 3;

export function checkWithdrawRequest(db: Database, app: Application, sellerId: string, reason: string, today: string): string[] {
  if (app.sellerId !== sellerId) return ["본인 신청만 불참을 알릴 수 있습니다."];
  if (app.status !== "APPROVED") return ["입점 확정된 신청만 불참을 알릴 수 있습니다. 승인 대기 중이면 신청 취소를 눌러 주세요."];
  const ev = db.events.find((e) => e.id === app.eventId);
  if (ev && ev.endDate < today) return ["이미 끝난 행사입니다."];
  if (app.withdrawRequestedAt) return ["이미 불참을 알렸습니다. 운영팀이 확인 중이에요."];
  if (!reason.trim()) return ["불참 사유를 적어 주세요."];
  return [];
}

/** 행사 시작까지 남은 날 (음수면 이미 시작) */
export const daysUntil = (ev: MarketEvent, today: string) => daysBetween(today, ev.startDate);

export const isLateWithdraw = (ev: MarketEvent, today: string) => daysUntil(ev, today) < WITHDRAW_NOTICE_DAYS;

export interface SellerProfileInput {
  ownerName: string;
  businessName: string;
  phone: string;
  defaultCategoryId: string;
  vehicleNo?: string;
}

const digits = (v: string) => v.replace(/[^0-9]/g, "");

export function validateSellerProfile(db: Database, input: SellerProfileInput): string[] {
  const e: string[] = [];
  if (!input.ownerName.trim()) e.push("대표자 이름을 입력해 주세요.");
  if (!input.businessName.trim()) e.push("상호를 입력해 주세요.");
  if (!/^01\d{8,9}$/.test(digits(input.phone))) e.push("휴대폰 번호를 확인해 주세요.");
  if (!db.categories.some((c) => c.id === input.defaultCategoryId)) e.push("주 업종을 선택해 주세요.");
  return e;
}

export function applyProfile(seller: Seller, input: SellerProfileInput) {
  seller.ownerName = input.ownerName.trim();
  seller.businessName = input.businessName.trim();
  seller.phone = formatPhone(input.phone);
  seller.defaultCategoryId = input.defaultCategoryId;
  seller.vehicleNo = input.vehicleNo?.trim() || undefined;
}

/**
 * 행사 당일 연락처: 행사에 적은 현장 연락처 → 없으면 그 지역 운영자 번호 → 없으면 본사
 */
export function fieldContactOf(db: Database, ev: MarketEvent): { label: string; phone: string } {
  if (ev.fieldContact?.trim()) {
    const m = ev.fieldContact.match(/0\d{1,2}-?\d{3,4}-?\d{4}/);
    return { label: ev.fieldContact.trim(), phone: m ? m[0] : "" };
  }
  const region = db.admins.find((a) => a.role === "REGION" && a.regions.includes(regionKey(ev.region)));
  const hq = db.admins.find((a) => a.role === "HQ");
  const who = region ?? hq;
  return who ? { label: `${adminLabel(who)} ${who.phone}`, phone: who.phone } : { label: "", phone: "" };
}

// ───────────────────────── 참가비 입금 ─────────────────────────

export const PAY_LABEL = { NONE: "입금 전", REPORTED: "입금 확인 중", CONFIRMED: "입금 확인 완료" } as const;

export function checkReportPayment(app: Application, sellerId: string, depositor: string): string[] {
  if (app.sellerId !== sellerId) return ["본인 신청만 입금을 알릴 수 있습니다."];
  if (app.status !== "APPROVED") return ["입점 확정된 신청만 입금을 알릴 수 있습니다."];
  if (app.payStatus === "CONFIRMED") return ["이미 입금 확인이 끝났습니다."];
  if (!depositor.trim()) return ["입금자 이름을 적어 주세요."];
  return [];
}

export function checkConfirmPayment(app: Application): string[] {
  if (app.status !== "APPROVED") return ["입점 확정된 신청만 입금 확인할 수 있습니다."];
  return [];
}

// ───────────────────────── 서류 미리 알림 ─────────────────────────

/** 이 업종으로 신청하는 데 아직 없는(만료·반려 포함) 필수 서류 */
export function missingDocsFor(db: Database, sellerId: string, category: Category | undefined, today: string): DocKind[] {
  const onFile = docsOnFile(db, sellerId, today);
  return requiredDocs(category).filter((k) => !onFile[k]);
}

// ───────────────────────── 지난 신청 불러오기 ─────────────────────────

/** 같은 업종 신청을 먼저, 없으면 가장 최근 신청 (이 행사 제외) */
export function lastApplicationOf(db: Database, sellerId: string, exceptEventId: string, categoryId?: string): Application | undefined {
  const mine = db.applications
    .filter((a) => a.sellerId === sellerId && a.eventId !== exceptEventId && a.menus.some((m) => m.trim()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return mine.find((a) => a.categoryId === categoryId) ?? mine[0];
}
