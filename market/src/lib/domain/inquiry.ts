/**
 * 행사 개최 문의 (지자체·상가·아파트·기업 등이 "우리 지역에서 마켓을 열어 달라"고 요청)
 * 규칙은 순수 함수로 두고, DB 함수 submit_host_inquiry / update_host_inquiry 와 같은 문구를 씁니다.
 */
import type { HostInquiry, InquiryKind, InquiryStatus } from "./types";
import { formatPhone } from "./account";

export const INQUIRY_KIND_LABEL: Record<InquiryKind, string> = {
  FLEA: "프리마켓",
  FOOD_TRUCK: "푸드트럭",
  BOTH: "프리마켓 + 푸드트럭",
  UNSURE: "상담 후 결정",
};

export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = {
  NEW: "새 문의",
  CONTACTED: "상담 중",
  CONFIRMED: "개최 확정",
  CLOSED: "진행 안 함",
};

/** 문의 지역 선택지 (지역 운영자 담당 범위와 같은 단어). '그 외'는 본사 관리자가 봅니다 */
export const INQUIRY_REGIONS = ["서울", "경기", "인천", "그 외"] as const;

export const VISITOR_SCALE = ["1천 명 미만", "1천~5천 명", "5천~1만 명", "1만 명 이상", "잘 모르겠어요"] as const;

export interface HostInquiryInput {
  orgName: string;
  contactName: string;
  phone: string;
  email?: string;
  /** 서울 / 경기 / 인천 / 그 외 */
  regionKey: string;
  /** 시·구·동 (예: 수원시 팔달구) */
  regionDetail: string;
  venue?: string;
  preferredDate?: string;
  scale?: string;
  kind: InquiryKind;
  message: string;
  agreed: boolean;
}

const digits = (v: string) => v.replace(/[^0-9]/g, "");

export function validateInquiry(input: HostInquiryInput): string[] {
  const e: string[] = [];
  if (!input.orgName.trim()) e.push("기관·단체·회사 이름을 입력해 주세요. (개인이면 이름)");
  if (!input.contactName.trim()) e.push("담당자 이름을 입력해 주세요.");
  if (!/^0\d{8,10}$/.test(digits(input.phone))) e.push("연락처를 확인해 주세요.");
  if (input.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) e.push("이메일 형식을 확인해 주세요.");
  if (!(INQUIRY_REGIONS as readonly string[]).includes(input.regionKey)) e.push("지역을 선택해 주세요.");
  if (!input.regionDetail.trim()) e.push("시·구 등 자세한 지역을 입력해 주세요.");
  if (!INQUIRY_KIND_LABEL[input.kind]) e.push("원하는 행사 종류를 선택해 주세요.");
  if (input.message.trim().length < 10) e.push("문의 내용을 10자 이상 적어 주세요.");
  if (input.message.length > 2000) e.push("문의 내용은 2000자까지 적을 수 있어요.");
  if (!input.agreed) e.push("개인정보 수집·이용에 동의해 주세요.");
  return e;
}

/** 저장할 지역 문자열: '경기 수원시 팔달구' (지역 첫 단어로 담당 운영자가 정해짐) */
export const inquiryRegion = (input: Pick<HostInquiryInput, "regionKey" | "regionDetail">) =>
  `${input.regionKey === "그 외" ? "기타" : input.regionKey} ${input.regionDetail.trim()}`.trim();

export function toInquiry(id: string, input: HostInquiryInput, now: string): HostInquiry {
  return {
    id,
    orgName: input.orgName.trim(),
    contactName: input.contactName.trim(),
    phone: formatPhone(input.phone),
    email: input.email?.trim() || undefined,
    region: inquiryRegion(input),
    venue: input.venue?.trim() || undefined,
    preferredDate: input.preferredDate?.trim() || undefined,
    scale: input.scale?.trim() || undefined,
    kind: input.kind,
    message: input.message.trim(),
    status: "NEW",
    createdAt: now,
  };
}

export const INQUIRY_STATUSES = Object.keys(INQUIRY_STATUS_LABEL) as InquiryStatus[];
