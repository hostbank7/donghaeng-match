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
import type { Application, Booth, Database, MarketEvent, PenaltyType, Seller } from "../domain/types";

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

  // 운영자: 패널티
  addPenalty(sellerId: string, type: PenaltyType, memo: string, eventId?: string): Promise<Seller>;

  /** 샘플 데이터로 초기화 (시연용) */
  reset(): Promise<void>;
}
