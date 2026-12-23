import type { SellerSignupInput } from "../domain/account";
import type { DocUploadInput } from "../domain/docs";
import type { RescheduleInput } from "../domain/ops";
import type { Booth, Database, DocStatus, MarketEvent, Notice, PenaltyType, SellerDocument } from "../domain/types";
import { deriveNotifications } from "../domain/notify";
import { newId, nowIso, today } from "../util";
import * as cmd from "./commands";
import type { Repository, SubmitApplicationInput } from "./repository";
import { createSeedDatabase, DB_VERSION } from "./seed";
import type { HostInquiryInput } from "../domain/inquiry";
import type { SellerProfileInput } from "../domain/seller-self";
import type { InquiryStatus } from "../domain/types";

const STORAGE_KEY = "market-booth-db";

/**
 * localStorage 기반 저장소 (브라우저 전용, 설정 없이 바로 시연할 때).
 * - 같은 브라우저의 다른 탭과도 storage 이벤트로 동기화됩니다.
 * - 서버/테스트 환경에서는 메모리에만 보관합니다.
 */
export class LocalStorageRepository implements Repository {
  readonly kind = "local" as const;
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
        throw new Error("브라우저 저장 공간이 부족합니다. 도면 이미지 크기를 줄이거나 데이터를 초기화해 주세요.", {
          cause: err,
        });
      }
    }
    if (notify) this.emit();
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  /** 검사와 쓰기를 순서대로 실행 (동시 클릭에 따른 경쟁 상태 방지). 실패하면 아무것도 저장하지 않음 */
  private mutate<T>(fn: (db: Database) => T, opts: { notify?: boolean } = {}): Promise<T> {
    const run = this.queue.then(() => {
      const before = this.read();
      const draft = structuredClone(before);
      const result = fn(draft);
      // 바뀐 내용으로 셀러 알림 생성 (Supabase에서는 DB 트리거가 같은 일을 함)
      if (opts.notify !== false) draft.notifications.push(...deriveNotifications(before, draft, nowIso(), () => newId("m")));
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

  submitApplication(input: SubmitApplicationInput) {
    return this.mutate((db) => cmd.submitApplication(db, input, today()));
  }
  cancelMyApplication(applicationId: string, sellerId: string) {
    return this.mutate((db) => cmd.cancelMyApplication(db, applicationId, sellerId));
  }
  approveApplication(applicationId: string, adminMemo?: string) {
    return this.mutate((db) => cmd.approveApplication(db, applicationId, adminMemo));
  }
  rejectApplication(applicationId: string, reason: string) {
    return this.mutate((db) => cmd.rejectApplication(db, applicationId, reason));
  }
  cancelApplication(applicationId: string, reason: string) {
    return this.mutate((db) => cmd.cancelApplication(db, applicationId, reason));
  }
  reassignBooth(applicationId: string, boothId: string) {
    return this.mutate((db) => cmd.reassignBooth(db, applicationId, boothId));
  }
  saveEvent(event: MarketEvent, booths: Booth[]) {
    return this.mutate((db) => cmd.saveEvent(db, event, booths));
  }
  deleteEvent(eventId: string) {
    return this.mutate((db) => cmd.deleteEvent(db, eventId));
  }
  joinWaitlist(sellerId: string, eventId: string, categoryId: string) {
    return this.mutate((db) => cmd.joinWaitlist(db, sellerId, eventId, categoryId, today()));
  }
  leaveWaitlist(entryId: string, sellerId: string) {
    return this.mutate((db) => cmd.leaveWaitlist(db, entryId, sellerId));
  }
  ackGuide(applicationId: string, sellerId: string) {
    return this.mutate((db) => cmd.ackGuide(db, applicationId, sellerId));
  }
  markNoticeRead(noticeId: string, sellerId: string) {
    return this.mutate((db) => cmd.markNoticeRead(db, noticeId, sellerId));
  }
  rescheduleEvent(eventId: string, input: RescheduleInput) {
    return this.mutate((db) => cmd.rescheduleEvent(db, eventId, input));
  }
  cancelEvent(eventId: string, reason: string) {
    return this.mutate((db) => cmd.cancelEvent(db, eventId, reason));
  }
  setAttendance(applicationId: string, checkedIn: boolean) {
    return this.mutate((db) => cmd.setAttendance(db, applicationId, checkedIn, today()));
  }
  markNoShows(eventId: string) {
    return this.mutate((db) => cmd.markNoShows(db, eventId, today()));
  }
  saveNotice(notice: Notice) {
    return this.mutate((db) => cmd.saveNotice(db, notice));
  }
  deleteNotice(noticeId: string) {
    return this.mutate((db) => cmd.deleteNotice(db, noticeId));
  }
  setInterestRegions(sellerId: string, regions: string[]) {
    return this.mutate((db) => cmd.setInterestRegions(db, sellerId, regions));
  }
  /** 로컬에서는 data URL로 보관 (localStorage 용량에 주의) */
  async uploadSellerDocument(input: DocUploadInput, file: Blob) {
    const url = await readAsDataUrl(file);
    return this.mutate((db) => cmd.addSellerDocument(db, input, url, today(), file.size));
  }
  async openSellerDocument(doc: SellerDocument) {
    return doc.fileUrl || null;
  }
  reviewSellerDocument(docId: string, status: DocStatus, note: string) {
    return this.mutate((db) => cmd.reviewSellerDocument(db, docId, status, note));
  }
  addPenalty(sellerId: string, type: PenaltyType, memo: string, eventId?: string) {
    return this.mutate((db) => cmd.addPenalty(db, sellerId, type, memo, eventId, today()));
  }

  /** 로컬에서는 data URL로 보관 (localStorage 용량에 주의) */
  uploadFloorPlan(_eventId: string, image: Blob): Promise<string> {
    return readAsDataUrl(image);
  }

  reset() {
    return this.mutate(
      (db) => {
        Object.assign(db, createSeedDatabase());
      },
      { notify: false },
    );
  }
  registerSeller(input: SellerSignupInput) {
    return this.mutate((db) => cmd.registerSeller(db, input).id);
  }
  markNotificationsRead(sellerId: string) {
    return this.mutate((db) => cmd.markNotificationsRead(db, sellerId));
  }
  markNotificationsSent(ids: string[]) {
    return this.mutate((db) => cmd.markNotificationsSent(db, ids));
  }
  requestWithdraw(applicationId: string, sellerId: string, reason: string) {
    return this.mutate((db) => cmd.requestWithdraw(db, applicationId, sellerId, reason, today()), { notify: false });
  }
  reportPayment(applicationId: string, sellerId: string, depositor: string) {
    return this.mutate((db) => cmd.reportPayment(db, applicationId, sellerId, depositor), { notify: false });
  }
  confirmPayment(applicationId: string, ok: boolean) {
    return this.mutate((db) => cmd.confirmPayment(db, applicationId, ok), { notify: false });
  }
  setSellerCategory(sellerId: string, categoryId: string) {
    return this.mutate((db) => cmd.setSellerCategory(db, sellerId, categoryId), { notify: false });
  }
  updateSellerProfile(sellerId: string, input: SellerProfileInput) {
    return this.mutate((db) => cmd.updateSellerProfile(db, sellerId, input), { notify: false });
  }
  submitHostInquiry(input: HostInquiryInput) {
    return this.mutate((db) => cmd.submitHostInquiry(db, input), { notify: false });
  }
  updateHostInquiry(id: string, status: InquiryStatus, memo: string, handledBy: string) {
    return this.mutate((db) => cmd.updateHostInquiry(db, id, status, memo, handledBy), { notify: false });
  }
}

function readAsDataUrl(file: Blob): Promise<string> {
  // 테스트(Node)처럼 FileReader가 없으면 Blob → base64로 직접 변환
  if (typeof FileReader === "undefined")
    return file.arrayBuffer().then((b) => `data:${file.type || "application/octet-stream"};base64,${Buffer.from(b).toString("base64")}`);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("파일을 읽을 수 없습니다."));
    reader.readAsDataURL(file);
  });
}
