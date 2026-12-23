/** 셀러 가입 규칙 (순수 함수). DB 함수 register_seller 와 같은 문구 */
import type { Database } from "./types";

export interface SellerSignupInput {
  ownerName: string;
  businessName: string;
  businessNumber: string;
  phone: string;
  defaultCategoryId: string;
  vehicleNo?: string;
  interestRegions?: string[];
  /** 개인정보 수집·이용 동의 */
  agreed: boolean;
}

const digits = (v: string) => v.replace(/[^0-9]/g, "");

/** 123-45-67890 형태로 */
export function formatBusinessNumber(v: string) {
  const d = digits(v);
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}` : v.trim();
}

/** 010-1234-5678 형태로 */
export function formatPhone(v: string) {
  const d = digits(v);
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return v.trim();
}

export const PHONE_TAKEN = "이미 다른 셀러가 쓰는 휴대폰 번호입니다. 번호를 확인하거나 운영팀에 문의해 주세요.";

/** 휴대폰 번호는 셀러마다 하나 (번호로 로그인·문자 발송하므로) */
export function phoneTaken(db: Database, phone: string, exceptSellerId?: string): boolean {
  const d = digits(phone);
  return db.sellers.some((s) => s.id !== exceptSellerId && digits(s.phone) === d);
}

export function validateSellerSignup(db: Database, input: SellerSignupInput): string[] {
  const errors: string[] = [];
  if (!input.ownerName.trim()) errors.push("대표자 이름을 입력해 주세요.");
  if (!input.businessName.trim()) errors.push("상호를 입력해 주세요.");
  const biz = digits(input.businessNumber);
  if (biz.length !== 10) errors.push("사업자등록번호 10자리를 입력해 주세요.");
  else if (db.sellers.some((s) => digits(s.businessNumber) === biz))
    errors.push("이미 가입된 사업자등록번호입니다. 기존 계정으로 로그인하거나 운영팀에 문의해 주세요.");
  const phone = digits(input.phone);
  if (!/^01\d{8,9}$/.test(phone)) errors.push("휴대폰 번호를 확인해 주세요.");
  else if (phoneTaken(db, phone)) errors.push(PHONE_TAKEN);
  if (!db.categories.some((c) => c.id === input.defaultCategoryId)) errors.push("주 업종을 선택해 주세요.");
  if (!input.agreed) errors.push("개인정보 수집·이용에 동의해 주세요.");
  return errors;
}
