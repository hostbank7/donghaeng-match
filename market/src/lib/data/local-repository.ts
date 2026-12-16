import type { Application, Booth, Database, MarketEvent, Seller } from "../domain/types";
import type { Repository } from "./repository";
import { createSeedDatabase, DB_VERSION } from "./seed";

const STORAGE_KEY = "market-booth-db";

/**
 * localStorage 기반 저장소 (브라우저 전용).
 * - 같은 브라우저의 다른 탭과도 storage 이벤트로 동기화됩니다.
 * - 서버 렌더링 중에는 메모리상의 샘플 데이터를 돌려줍니다.
 */
export class LocalStorageRepository implements Repository {
  private cache: Database | null = null;
  private listeners = new Set<() => void>();
  private queue: Promise<unknown> = Promise.resolve();

  constructor() {
    if (typeof window !== "undefined") {
      window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY) {
          this.cache = null;
          this.emit();
        }
      });
    }
  }

  private read(): Database {
    if (this.cache) return this.cache;
    if (typeof window === "undefined") {
      // 서버/테스트 환경: 메모리에만 보관
      this.cache = createSeedDatabase();
      return this.cache;
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Database;
        if (parsed.version === DB_VERSION) {
          this.cache = parsed;
          return parsed;
        }
      }
    } catch {
      // 손상된 데이터면 샘플로 초기화
    }
    const seed = createSeedDatabase();
    this.write(seed, false);
    return seed;
  }

  private write(db: Database, notify = true) {
    this.cache = db;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      } catch (err) {
        throw new Error(
          "브라우저 저장 공간이 부족합니다. 도면 이미지 크기를 줄이거나 데이터를 초기화해 주세요.",
          { cause: err },
        );
      }
    }
    if (notify) this.emit();
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  /** 수정 작업을 순서대로 실행 (동시 클릭에 따른 경쟁 상태 방지) */
  private mutate<T>(fn: (db: Database) => T): Promise<T> {
    const run = this.queue.then(() => {
      const draft = structuredClone(this.read());
      const result = fn(draft);
      this.write(draft);
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async getSnapshot() {
    return this.read();
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  upsertEvent(event: MarketEvent) {
    return this.mutate((db) => {
      const i = db.events.findIndex((e) => e.id === event.id);
      if (i >= 0) db.events[i] = event;
      else db.events.push(event);
    });
  }

  deleteEvent(eventId: string) {
    return this.mutate((db) => {
      db.events = db.events.filter((e) => e.id !== eventId);
      db.booths = db.booths.filter((b) => b.eventId !== eventId);
      db.applications = db.applications.filter((a) => a.eventId !== eventId);
    });
  }

  replaceBooths(eventId: string, booths: Booth[]) {
    return this.mutate((db) => {
      db.booths = [...db.booths.filter((b) => b.eventId !== eventId), ...booths];
    });
  }

  insertApplication(app: Application) {
    return this.mutate((db) => {
      db.applications.push(app);
    });
  }

  updateApplication(id: string, patch: Partial<Application>) {
    return this.mutate((db) => {
      const a = db.applications.find((x) => x.id === id);
      if (!a) throw new Error("신청 내역을 찾을 수 없습니다.");
      Object.assign(a, patch);
    });
  }

  updateSeller(id: string, patch: Partial<Seller>) {
    return this.mutate((db) => {
      const s = db.sellers.find((x) => x.id === id);
      if (!s) throw new Error("셀러를 찾을 수 없습니다.");
      Object.assign(s, patch);
    });
  }

  reset() {
    return this.mutate((db) => {
      Object.assign(db, createSeedDatabase());
    });
  }

  transaction<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
    // 검사와 쓰기가 같은 큐 안에서 실행되도록 묶음
    const run = this.queue.then(async () => {
      const draft = structuredClone(this.read());
      const result = await fn(draft);
      this.write(draft);
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
}
