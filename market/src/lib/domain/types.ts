/**
 * 도메인 타입 정의
 * - 저장소(localStorage, Supabase 등)와 무관한 순수 데이터 모델입니다.
 * - 날짜는 'YYYY-MM-DD', 시각은 'HH:mm', 타임스탬프는 ISO 문자열로 저장합니다.
 */

/** 부스 구역 타입 */
export type ZoneType = "FOOD_TRUCK" | "GENERAL";

/** 업종(카테고리) 마스터 */
export interface Category {
  id: string;
  name: string;
  emoji: string;
  /** 이 업종이 입점할 수 있는 구역 */
  zone: ZoneType;
}

/** 행사별 업종 쿼터 (최대 입점 팀 수) */
export interface CategoryQuota {
  categoryId: string;
  maxTeams: number;
}

/**
 * 쿼터 차감 기준
 * - OCCUPIED: 신청 대기 + 입점 확정을 모두 점유로 계산 (기본, 과다 신청 방지)
 * - APPROVED: 입점 확정만 계산 (대기 중 신청은 여러 건 받을 수 있음)
 */
export type QuotaCountMode = "OCCUPIED" | "APPROVED";

/** DRAFT 작성 중 · OPEN 모집 중 · CLOSED 모집 마감 · CANCELLED 행사 취소 */
export type EventStatus = "DRAFT" | "OPEN" | "CLOSED" | "CANCELLED";

/** 기본 샘플 도면 종류 */
export type SampleFloorPlan = "waterfront" | "park" | "apartment" | "street" | "blank";

export interface FloorPlan {
  /** 업로드한 도면 이미지(data URL 또는 원격 URL). 없으면 샘플 도면 사용 */
  imageUrl?: string;
  sample: SampleFloorPlan;
}

export interface MarketEvent {
  id: string;
  name: string;
  /** 지역 (예: 인천 중구) — 홈 필터에 사용 */
  region: string;
  venue: string;
  address: string;
  /** 행사 시작일/종료일 (포함). 하루 행사면 둘이 같음 */
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  /** 신청 마감일 (포함) */
  applyDeadline: string;
  description: string;
  status: EventStatus;
  floorPlan: FloorPlan;
  quotas: CategoryQuota[];
  quotaCountMode: QuotaCountMode;
  /** 부스 이용료 안내 문구 (결제 기능은 MVP 범위 밖 — 안내만) */
  feeNote?: string;
  /** 입점 확정 셀러에게 보여 줄 안내문 (입차 시간·주차·준비물 등) */
  guide?: string;
  /** 참가비 입금 계좌 (예: 국민은행 123-45-6789 (주)마켓메이트). 확정 셀러에게 보임 */
  payAccount?: string;
  /** 행사 당일 현장 연락처 (예: 현장 매니저 김현장 010-1234-5678). 없으면 지역 운영자 번호 */
  fieldContact?: string;
  /** 일정이 바뀐 경우 원래 시작일 */
  postponedFrom?: string;
  /** 행사 취소 사유 */
  cancelReason?: string;
  createdAt: string;
}

export interface Booth {
  id: string;
  eventId: string;
  /** 부스 번호 (예: F-01, G-03) */
  number: string;
  zone: ZoneType;
  /** 도면 기준 좌표/크기 (%) — 좌상단 기준 */
  x: number;
  y: number;
  w: number;
  h: number;
  hasPower: boolean;
  vehicleAccess: boolean;
  memo?: string;
  /** 관리자가 막아둔 부스 (이용 불가) */
  blocked: boolean;
}

export type ApplicationStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

/** 셀러가 제출하는 기본 서류 확인 체크 */
export interface DocumentChecks {
  businessLicense: boolean; // 사업자등록증
  healthCert: boolean; // 보건증 (식품 업종)
  insurance: boolean; // 영업배상/화재 보험
  vehicleReg: boolean; // 차량등록증 (푸드트럭)
}

export interface Application {
  id: string;
  eventId: string;
  boothId: string;
  sellerId: string;
  categoryId: string;
  /** 신청 시점 상호명 스냅샷 */
  businessName: string;
  /** 대표 메뉴/품목 (최대 3개) */
  menus: string[];
  vehicleMemo?: string;
  docs: DocumentChecks;
  status: ApplicationStatus;
  rejectReason?: string;
  adminMemo?: string;
  createdAt: string;
  decidedAt?: string;
  /** 셀러가 확정 안내문을 확인한 시각 */
  guideAckAt?: string;
  /** 당일 출석: 체크인 / 노쇼 처리 */
  attendance?: Attendance;
  checkedInAt?: string;
  /** 셀러가 '불참 알리기'로 남긴 사유와 시각 (운영자가 확인 후 취소 처리) */
  withdrawReason?: string;
  withdrawRequestedAt?: string;
  /** 참가비: 셀러가 '입금했어요'(REPORTED) → 운영자 '입금 확인'(CONFIRMED) */
  payStatus?: PayStatus;
  payDepositor?: string;
  payReportedAt?: string;
  payConfirmedAt?: string;
}

export type PayStatus = "REPORTED" | "CONFIRMED";

export type Attendance = "CHECKED_IN" | "NO_SHOW";

/** 마감 업종 대기 등록 (행사당 1건, 등록 순서대로 안내) */
export interface WaitlistEntry {
  id: string;
  eventId: string;
  categoryId: string;
  sellerId: string;
  createdAt: string;
}

/** 공지 범위: 전체 / 지역(예: 서울) / 특정 행사 */
export type NoticeScope = "ALL" | "REGION" | "EVENT";
/** 행사 공지의 대상: 신청자 전체(대기+확정+대기 등록) / 신청자(대기+확정) / 확정 셀러만 */
export type NoticeAudience = "ALL" | "APPLICANTS" | "APPROVED";

export interface Notice {
  id: string;
  title: string;
  body: string;
  scope: NoticeScope;
  /** scope=REGION: 지역 첫 단어 (서울/경기/인천 …) */
  region?: string;
  /** scope=EVENT */
  eventId?: string;
  audience: NoticeAudience;
  pinned: boolean;
  urgent: boolean;
  /** 받는 셀러를 고정할 때 (행사 취소 공지 등). 없으면 범위·대상으로 계산 */
  recipientIds?: string[];
  /** 이 날짜까지 게시 (포함). 없으면 계속 */
  expiresAt?: string;
  /** 작성자 표시 (예: 인천 운영자) */
  author?: string;
  createdAt: string;
}

export interface NoticeRead {
  noticeId: string;
  sellerId: string;
  readAt: string;
}

export type PenaltyType = "WARNING" | "NO_SHOW" | "LATE_CANCEL" | "RESTRICT" | "UNRESTRICT";

export interface PenaltyRecord {
  id: string;
  type: PenaltyType;
  date: string;
  eventId?: string;
  memo: string;
}

/** 패널티/노쇼 이력 */
export interface SellerPenalty {
  warningCount: number;
  noShowCount: number;
  /** 입점 제한 여부 — true면 신규 신청 불가 */
  restricted: boolean;
  /** 제한 해제 예정일 (없으면 무기한) */
  restrictedUntil?: string;
  history: PenaltyRecord[];
}

export interface Seller {
  id: string;
  /** 대표자명 */
  ownerName: string;
  businessName: string;
  /** 사업자등록번호 — 동일 날짜 중복 신청 판단의 사업자 기준 키 */
  businessNumber: string;
  phone: string;
  defaultCategoryId: string;
  /** 푸드트럭 차량번호 등 */
  vehicleNo?: string;
  penalty: SellerPenalty;
  /** 관심 지역 (지역 첫 단어: 서울/경기/인천 …). 비어 있으면 모든 지역 소식을 받음 */
  interestRegions?: string[];
  createdAt: string;
}

export type DocKind = keyof DocumentChecks;
/** 서류 상태: 확인 대기 / 확인 완료 / 반려 */
export type DocStatus = "PENDING" | "VERIFIED" | "REJECTED";

/** 셀러 서류 보관함 (파일 + 유효기간) */
export interface SellerDocument {
  id: string;
  sellerId: string;
  kind: DocKind;
  fileName: string;
  /** 로컬: data URL · Supabase: 비공개 버킷 경로 (열람 시 서명 URL 발급). 샘플은 비어 있음 */
  fileUrl?: string;
  /** 유효기간 마지막 날 (없으면 무기한) */
  expiresAt?: string;
  status: DocStatus;
  reviewNote?: string;
  uploadedAt: string;
  reviewedAt?: string;
}

/** 셀러 개인 알림 종류 */
export type NotificationKind =
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "BOOTH_MOVED"
  | "WAITLIST_OPEN"
  | "DOC_VERIFIED"
  | "DOC_REJECTED"
  | "PENALTY"
  | "URGENT_NOTICE"
  | "NEW_EVENT";

/** 문자·알림톡 발송 상태: 발송 대기 / 발송 완료 / 문자 안 보냄(앱 알림만) */
export type SmsStatus = "QUEUED" | "SENT" | "SKIPPED";

/** 셀러 알림함 + 문자·알림톡 발송함 (같은 알림을 앱과 문자로 보냄) */
export interface AppNotification {
  id: string;
  sellerId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** 알림을 누르면 갈 화면 */
  link?: string;
  /** 중복 방지 키 (예: 대기 자리 알림은 대기 등록 1건당 1번) */
  ref?: string;
  createdAt: string;
  readAt?: string;
  sms: SmsStatus;
  sentAt?: string;
}

/** 운영자 계정: 본사(전체) 또는 지역 담당(담당 지역만) */
export interface AdminUser {
  id: string;
  name: string;
  role: "HQ" | "REGION";
  /** 담당 지역 (지역 첫 단어). 본사는 비어 있음 */
  regions: string[];
  phone: string;
}

export type InquiryKind = "FLEA" | "FOOD_TRUCK" | "BOTH" | "UNSURE";
export type InquiryStatus = "NEW" | "CONTACTED" | "CONFIRMED" | "CLOSED";

/** 행사 개최 문의 (운영자만 볼 수 있음) */
export interface HostInquiry {
  id: string;
  orgName: string;
  contactName: string;
  phone: string;
  email?: string;
  /** '경기 수원시 팔달구' — 첫 단어로 담당 지역 운영자가 정해짐 ('기타'는 본사 관리자) */
  region: string;
  venue?: string;
  preferredDate?: string;
  scale?: string;
  kind: InquiryKind;
  message: string;
  status: InquiryStatus;
  adminMemo?: string;
  /** 마지막 처리자 표시 (예: 경기 운영자) */
  handledBy?: string;
  createdAt: string;
  updatedAt?: string;
}

/** 전체 데이터 스냅샷 */
export interface Database {
  version: number;
  categories: Category[];
  events: MarketEvent[];
  booths: Booth[];
  applications: Application[];
  sellers: Seller[];
  waitlist: WaitlistEntry[];
  notices: Notice[];
  noticeReads: NoticeRead[];
  documents: SellerDocument[];
  admins: AdminUser[];
  notifications: AppNotification[];
  inquiries: HostInquiry[];
}

/** 화면 표시용 부스 상태 */
export type BoothState = "AVAILABLE" | "PENDING" | "CONFIRMED" | "UNAVAILABLE";
