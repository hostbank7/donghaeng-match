/**
 * 데이터 저장소 인터페이스
 * - 화면/서비스는 이 인터페이스에만 의존합니다.
 * - 구현: LocalStorageRepository(브라우저 저장), SupabaseRepository(Postgres + RPC)
 *   어느 쪽을 쓸지는 src/lib/data/index.ts 에서 환경변수로 정합니다.
 * - 쓰기는 모두 "도메인 명령"입니다. 규칙 검사와 저장이 한 번에(원자적으로) 일어나야 하므로
 *   구현체가 직접 책임집니다 (로컬: 메모리 큐 / Supabase: DB 함수 + 행 잠금).
 * - 규칙 위반은 DomainError(messages[])로 던집니다.
 */
import type { ApplicationFormInput } from "../domain/rules";
import type { SellerSignupInput } from "../domain/account";
import type { HostInquiryInput } from "../domain/inquiry";
import type { SellerProfileInput } from "../domain/seller-self";
import type { DocUploadInput } from "../domain/docs";
import type { RescheduleInput } from "../domain/ops";
import type {
  Application,
  Booth,
  Database,
  DocStatus,
  InquiryStatus,
  MarketEvent,
  Notice,
  PenaltyType,
  Seller,
  SellerDocument,
  WaitlistEntry,
} from "../domain/types";

export interface SubmitApplicationInput {
  sellerId: string;
  eventId: string;
  boothId: string;
  categoryId: string;
  form: ApplicationFormInput;
}

export interface Repository {
  readonly kind: "local" | "supabase";

  /** 전체 스냅샷 (MVP 규모에서는 한 번에 읽어 규칙 함수에 넘김) */
  getSnapshot(): Promise<Database>;
  /** 데이터 변경 구독 — 반환값은 구독 해제 함수 */
  subscribe(listener: () => void): () => void;

  // 셀러
  submitApplication(input: SubmitApplicationInput): Promise<Application>;
  cancelMyApplication(applicationId: string, sellerId: string): Promise<void>;
  /** 마감 업종 대기 등록 / 취소 */
  joinWaitlist(sellerId: string, eventId: string, categoryId: string): Promise<WaitlistEntry>;
  leaveWaitlist(entryId: string, sellerId: string): Promise<void>;
  /** 확정 안내문 확인 */
  ackGuide(applicationId: string, sellerId: string): Promise<void>;
  markNoticeRead(noticeId: string, sellerId: string): Promise<void>;
  /** 새 셀러 가입 → 셀러 id (로그인 모드에서는 로그인한 사용자에 연결) */
  registerSeller(input: SellerSignupInput): Promise<string>;
  /** 내 알림 모두 읽음 */
  markNotificationsRead(sellerId: string): Promise<void>;
  /** 운영자: 문자·알림톡 발송 완료 처리, 처리한 건수 */
  markNotificationsSent(ids: string[]): Promise<number>;
  /** 셀러: 확정 건 불참 알리기 (운영자가 확인 후 취소 처리) */
  requestWithdraw(applicationId: string, sellerId: string, reason: string): Promise<void>;
  /** 셀러: 참가비 '입금했어요' (입금자 이름) */
  reportPayment(applicationId: string, sellerId: string, depositor: string): Promise<void>;
  /** 운영자: 입금 확인 / 확인 취소 */
  confirmPayment(applicationId: string, ok: boolean): Promise<void>;
  /** 운영자: 셀러 주 업종 변경 (셀러는 이 업종으로만 신청 가능) */
  setSellerCategory(sellerId: string, categoryId: string): Promise<void>;
  /** 셀러: 내 정보 수정 (사업자등록번호·업종은 바꿀 수 없음) */
  updateSellerProfile(sellerId: string, input: SellerProfileInput): Promise<void>;
  /** 누구나: 행사 개최 문의 접수 → 문의 번호 */
  submitHostInquiry(input: HostInquiryInput): Promise<string>;
  /** 운영자: 개최 문의 처리 상태·메모 (지역 운영자는 담당 지역 문의만) */
  updateHostInquiry(id: string, status: InquiryStatus, memo: string, handledBy: string): Promise<void>;
  /** 관심 지역 저장 (지역 첫 단어 목록, 빈 배열이면 모든 지역) */
  setInterestRegions(sellerId: string, regions: string[]): Promise<void>;
  /** 서류 보관함에 파일 + 유효기간 등록 (운영자 확인 대기) */
  uploadSellerDocument(input: DocUploadInput, file: Blob): Promise<SellerDocument>;
  /** 서류 파일을 열 수 있는 URL (Supabase: 짧은 서명 URL). 샘플처럼 파일이 없으면 null */
  openSellerDocument(doc: SellerDocument): Promise<string | null>;

  // 운영자: 신청 처리
  approveApplication(applicationId: string, adminMemo?: string): Promise<void>;
  rejectApplication(applicationId: string, reason: string): Promise<void>;
  /** 대기/확정 건 취소 → 공석 */
  cancelApplication(applicationId: string, reason: string): Promise<void>;
  reassignBooth(applicationId: string, boothId: string): Promise<void>;

  // 운영자: 행사
  /** 행사 정보·쿼터와 부스 목록을 통째로 저장 */
  saveEvent(event: MarketEvent, booths: Booth[]): Promise<void>;
  deleteEvent(eventId: string): Promise<void>;
  /** 도면 이미지를 저장하고 표시용 URL을 돌려줌 */
  uploadFloorPlan(eventId: string, image: Blob): Promise<string>;

  /** 일정 변경(우천 연기 등) + 긴급 공지. 새 날짜에서 날짜가 겹치게 된 신청 id 목록을 돌려줌 */
  rescheduleEvent(eventId: string, input: RescheduleInput): Promise<string[]>;
  /** 행사 취소: 신청 전부 취소(패널티 없음) + 긴급 공지 */
  cancelEvent(eventId: string, reason: string): Promise<void>;

  // 운영자: 현장
  /** 당일 체크인 / 체크인 취소 */
  setAttendance(applicationId: string, checkedIn: boolean): Promise<void>;
  /** 체크인하지 않은 확정 셀러를 노쇼 처리(패널티 기록). 처리 건수를 돌려줌 */
  markNoShows(eventId: string): Promise<number>;

  // 운영자: 공지
  saveNotice(notice: Notice): Promise<void>;
  deleteNotice(noticeId: string): Promise<void>;

  // 운영자: 서류 확인
  reviewSellerDocument(docId: string, status: DocStatus, note: string): Promise<void>;

  // 운영자: 패널티
  addPenalty(sellerId: string, type: PenaltyType, memo: string, eventId?: string): Promise<Seller>;

  /** 샘플 데이터로 초기화 (시연용) */
  reset(): Promise<void>;
}
