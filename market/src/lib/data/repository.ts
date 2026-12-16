/**
 * 데이터 저장소 인터페이스
 * - 화면/서비스는 이 인터페이스에만 의존합니다.
 * - 지금은 LocalStorageRepository를 쓰고, 나중에 SupabaseRepository 등으로 교체하면 됩니다.
 *   (src/lib/data/index.ts 의 `repository` 한 줄만 바꾸면 됨)
 */
import type { Application, Booth, Database, MarketEvent, Seller } from "../domain/types";

export interface Repository {
  /** 전체 스냅샷 (MVP 규모에서는 한 번에 읽어 규칙 함수에 넘김) */
  getSnapshot(): Promise<Database>;
  /** 데이터 변경 구독 — 반환값은 구독 해제 함수 */
  subscribe(listener: () => void): () => void;

  upsertEvent(event: MarketEvent): Promise<void>;
  deleteEvent(eventId: string): Promise<void>;
  /** 행사의 부스 목록을 통째로 교체 */
  replaceBooths(eventId: string, booths: Booth[]): Promise<void>;

  insertApplication(app: Application): Promise<void>;
  updateApplication(id: string, patch: Partial<Application>): Promise<void>;

  updateSeller(id: string, patch: Partial<Seller>): Promise<void>;

  /** 샘플 데이터로 초기화 */
  reset(): Promise<void>;

  /**
   * 원자적 처리를 위한 트랜잭션.
   * fn 안에서 최신 스냅샷을 보고 규칙 검사 → 쓰기를 수행합니다.
   * (Supabase로 옮길 때는 RPC/DB 함수 + 유니크 제약으로 대체)
   */
  transaction<T>(fn: (db: Database) => T | Promise<T>): Promise<T>;
}
