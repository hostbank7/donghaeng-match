import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { DomainError } from "../domain/errors";
import type { SellerSignupInput } from "../domain/account";
import type { DocUploadInput } from "../domain/docs";
import type { HostInquiryInput } from "../domain/inquiry";
import type { SellerProfileInput } from "../domain/seller-self";
import type {
  HostInquiry,
  AdminUser,
  AppNotification,
  Application,
  Booth,
  Category,
  Database,
  MarketEvent,
  Notice,
  PenaltyRecord,
  PenaltyType,
  Seller,
  SellerDocument,
  DocStatus,
  WaitlistEntry,
} from "../domain/types";
import type { RescheduleInput } from "../domain/ops";
import type { Repository, SubmitApplicationInput } from "./repository";
import { createSeedDatabase, DB_VERSION } from "./seed";

// ───────────────────────── DB 행 타입 (snake_case) ─────────────────────────
interface CategoryRow { id: string; name: string; emoji: string; zone: Category["zone"]; sort: number }
interface EventRow {
  id: string; name: string; region: string; venue: string; address: string;
  start_date: string; end_date: string; start_time: string; end_time: string; apply_deadline: string;
  description: string; status: MarketEvent["status"]; floor_plan_sample: MarketEvent["floorPlan"]["sample"];
  floor_plan_image_url: string | null; quota_count_mode: MarketEvent["quotaCountMode"]; fee_note: string | null;
  guide: string | null; postponed_from: string | null; cancel_reason: string | null;
  created_at: string; field_contact?: string | null; pay_account?: string | null;
}
interface WaitlistRow { id: string; event_id: string; category_id: string; seller_id: string; created_at: string }
interface NoticeRow {
  id: string; title: string; body: string; scope: Notice["scope"]; region: string | null; event_id: string | null;
  audience: Notice["audience"]; pinned: boolean; urgent: boolean; recipient_ids: string[] | null;
  expires_at: string | null; created_at: string; author: string | null;
}
interface DocumentRow {
  id: string; seller_id: string; kind: SellerDocument["kind"]; file_name: string; file_path: string | null;
  expires_at: string | null; status: DocStatus; review_note: string | null; uploaded_at: string; reviewed_at: string | null;
}
interface NotificationRow {
  id: string; seller_id: string; kind: AppNotification["kind"]; title: string; body: string; link: string | null; ref: string | null;
  created_at: string; read_at: string | null; sms: AppNotification["sms"]; sent_at: string | null;
}
interface InquiryRow {
  id: string; org_name: string; contact_name: string; phone: string; email: string | null; region: string; venue: string | null;
  preferred_date: string | null; scale: string | null; kind: HostInquiry["kind"]; message: string; status: HostInquiry["status"];
  admin_memo: string | null; handled_by: string | null; created_at: string; updated_at: string | null;
}
interface AdminRow { id: string; name: string; role: AdminUser["role"]; regions: string[]; phone: string; sort: number }
interface NoticeReadRow { notice_id: string; seller_id: string; read_at: string }
interface QuotaRow { event_id: string; category_id: string; max_teams: number }
interface BoothRow {
  id: string; event_id: string; number: string; zone: Booth["zone"]; x: number; y: number; w: number; h: number;
  has_power: boolean; vehicle_access: boolean; memo: string | null; blocked: boolean;
}
interface SellerRow {
  id: string; owner_name: string; business_name: string; business_number: string; phone: string;
  default_category_id: string; vehicle_no: string | null; warning_count: number; no_show_count: number;
  restricted: boolean; restricted_until: string | null; created_at: string; interest_regions: string[] | null;
}
interface PenaltyRow {
  id: string; seller_id: string; type: PenaltyType; date: string; event_id: string | null; memo: string; created_at: string;
}
export interface ApplicationRow {
  id: string; event_id: string; booth_id: string | null; seller_id: string; category_id: string; business_name: string;
  menus: string[]; vehicle_memo: string | null; doc_business_license: boolean; doc_health_cert: boolean;
  doc_insurance: boolean; doc_vehicle_reg: boolean; status: Application["status"]; reject_reason: string | null;
  admin_memo: string | null; created_at: string; decided_at: string | null;
  guide_ack_at: string | null; attendance: Application["attendance"] | null; checked_in_at: string | null;
  withdraw_reason?: string | null; withdraw_requested_at?: string | null;
  pay_status?: Application["payStatus"] | null; pay_depositor?: string | null; pay_reported_at?: string | null; pay_confirmed_at?: string | null;
}

// ───────────────────────── 매핑 ─────────────────────────
const iso = (v: string) => new Date(v).toISOString();
const opt = <T,>(v: T | null): T | undefined => (v === null ? undefined : v);
const day = (v: string) => v.slice(0, 10);

export const mapApplication = (r: ApplicationRow): Application => ({
  id: r.id,
  eventId: r.event_id,
  boothId: r.booth_id ?? "",
  sellerId: r.seller_id,
  categoryId: r.category_id,
  businessName: r.business_name,
  menus: r.menus,
  vehicleMemo: opt(r.vehicle_memo),
  docs: {
    businessLicense: r.doc_business_license,
    healthCert: r.doc_health_cert,
    insurance: r.doc_insurance,
    vehicleReg: r.doc_vehicle_reg,
  },
  status: r.status,
  rejectReason: opt(r.reject_reason),
  adminMemo: opt(r.admin_memo),
  createdAt: iso(r.created_at),
  decidedAt: r.decided_at ? iso(r.decided_at) : undefined,
  guideAckAt: r.guide_ack_at ? iso(r.guide_ack_at) : undefined,
  attendance: opt(r.attendance),
  checkedInAt: r.checked_in_at ? iso(r.checked_in_at) : undefined,
  withdrawReason: opt(r.withdraw_reason ?? null),
  withdrawRequestedAt: r.withdraw_requested_at ? iso(r.withdraw_requested_at) : undefined,
  payStatus: opt(r.pay_status ?? null),
  payDepositor: opt(r.pay_depositor ?? null),
  payReportedAt: r.pay_reported_at ? iso(r.pay_reported_at) : undefined,
  payConfirmedAt: r.pay_confirmed_at ? iso(r.pay_confirmed_at) : undefined,
});

function toDatabase(rows: {
  categories: CategoryRow[];
  events: EventRow[];
  quotas: QuotaRow[];
  booths: BoothRow[];
  sellers: SellerRow[];
  penalties: PenaltyRow[];
  applications: ApplicationRow[];
  waitlist: WaitlistRow[];
  notices: NoticeRow[];
  noticeReads: NoticeReadRow[];
  documents: DocumentRow[];
  admins: AdminRow[];
  notifications: NotificationRow[];
  inquiries: InquiryRow[];
}): Database {
  const historyBySeller = new Map<string, PenaltyRecord[]>();
  for (const p of [...rows.penalties].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const list = historyBySeller.get(p.seller_id) ?? [];
    list.push({ id: p.id, type: p.type, date: day(p.date), eventId: opt(p.event_id), memo: p.memo });
    historyBySeller.set(p.seller_id, list);
  }
  return {
    version: DB_VERSION,
    categories: [...rows.categories]
      .sort((a, b) => a.sort - b.sort)
      .map((c) => ({ id: c.id, name: c.name, emoji: c.emoji, zone: c.zone })),
    events: rows.events.map((e) => ({
      id: e.id,
      name: e.name,
      region: e.region,
      venue: e.venue,
      address: e.address,
      startDate: day(e.start_date),
      endDate: day(e.end_date),
      startTime: e.start_time,
      endTime: e.end_time,
      applyDeadline: day(e.apply_deadline),
      description: e.description,
      status: e.status,
      floorPlan: { sample: e.floor_plan_sample, imageUrl: opt(e.floor_plan_image_url) },
      quotas: rows.quotas
        .filter((q) => q.event_id === e.id)
        .map((q) => ({ categoryId: q.category_id, maxTeams: q.max_teams })),
      quotaCountMode: e.quota_count_mode,
      feeNote: opt(e.fee_note),
      guide: opt(e.guide),
      fieldContact: opt(e.field_contact ?? null),
      payAccount: opt(e.pay_account ?? null),
      postponedFrom: e.postponed_from ? day(e.postponed_from) : undefined,
      cancelReason: opt(e.cancel_reason),
      createdAt: iso(e.created_at),
    })),
    booths: rows.booths.map((b) => ({
      id: b.id,
      eventId: b.event_id,
      number: b.number,
      zone: b.zone,
      x: Number(b.x),
      y: Number(b.y),
      w: Number(b.w),
      h: Number(b.h),
      hasPower: b.has_power,
      vehicleAccess: b.vehicle_access,
      memo: opt(b.memo),
      blocked: b.blocked,
    })),
    sellers: rows.sellers.map(
      (s): Seller => ({
        id: s.id,
        ownerName: s.owner_name,
        businessName: s.business_name,
        businessNumber: s.business_number,
        phone: s.phone,
        defaultCategoryId: s.default_category_id,
        vehicleNo: opt(s.vehicle_no),
        penalty: {
          warningCount: s.warning_count,
          noShowCount: s.no_show_count,
          restricted: s.restricted,
          restrictedUntil: s.restricted_until ? day(s.restricted_until) : undefined,
          history: historyBySeller.get(s.id) ?? [],
        },
        interestRegions: s.interest_regions?.length ? s.interest_regions : undefined,
        createdAt: iso(s.created_at),
      }),
    ),
    applications: rows.applications.map(mapApplication),
    waitlist: rows.waitlist.map(
      (w): WaitlistEntry => ({ id: w.id, eventId: w.event_id, categoryId: w.category_id, sellerId: w.seller_id, createdAt: iso(w.created_at) }),
    ),
    notices: rows.notices.map(
      (n): Notice => ({
        id: n.id,
        title: n.title,
        body: n.body,
        scope: n.scope,
        region: opt(n.region),
        eventId: opt(n.event_id),
        audience: n.audience,
        pinned: n.pinned,
        urgent: n.urgent,
        recipientIds: opt(n.recipient_ids),
        expiresAt: n.expires_at ? day(n.expires_at) : undefined,
        author: opt(n.author),
        createdAt: iso(n.created_at),
      }),
    ),
    noticeReads: rows.noticeReads.map((r) => ({ noticeId: r.notice_id, sellerId: r.seller_id, readAt: iso(r.read_at) })),
    documents: rows.documents.map(mapDocument),
    admins: [...rows.admins]
      .sort((a, b) => a.sort - b.sort)
      .map((a) => ({ id: a.id, name: a.name, role: a.role, regions: a.regions, phone: a.phone })),
    notifications: rows.notifications.map((n) => ({
      id: n.id,
      sellerId: n.seller_id,
      kind: n.kind,
      title: n.title,
      body: n.body,
      link: opt(n.link),
      ref: opt(n.ref),
      createdAt: iso(n.created_at),
      readAt: n.read_at ? iso(n.read_at) : undefined,
      sms: n.sms,
      sentAt: n.sent_at ? iso(n.sent_at) : undefined,
    })),
    inquiries: rows.inquiries.map((q) => ({
      id: q.id,
      orgName: q.org_name,
      contactName: q.contact_name,
      phone: q.phone,
      email: opt(q.email),
      region: q.region,
      venue: opt(q.venue),
      preferredDate: opt(q.preferred_date),
      scale: opt(q.scale),
      kind: q.kind,
      message: q.message,
      status: q.status,
      adminMemo: opt(q.admin_memo),
      handledBy: opt(q.handled_by),
      createdAt: iso(q.created_at),
      updatedAt: q.updated_at ? iso(q.updated_at) : undefined,
    })),
  };
}

const mapDocument = (d: DocumentRow): SellerDocument => ({
  id: d.id,
  sellerId: d.seller_id,
  kind: d.kind,
  fileName: d.file_name,
  fileUrl: opt(d.file_path),
  expiresAt: d.expires_at ? day(d.expires_at) : undefined,
  status: d.status,
  reviewNote: opt(d.review_note),
  uploadedAt: iso(d.uploaded_at),
  reviewedAt: d.reviewed_at ? iso(d.reviewed_at) : undefined,
});

/** PostgREST 오류 → 앱 오류. DB 함수의 규칙 위반(P0001)은 DomainError로 */
export function toAppError(error: { message: string; code?: string }): Error {
  if (error.code === "P0001") return new DomainError(error.message.split("\n").filter(Boolean));
  if (error.code === "23505")
    return new DomainError(["방금 다른 요청이 먼저 처리되었습니다. 화면을 새로 고친 뒤 다시 시도해 주세요."]);
  return new Error(`데이터베이스 오류: ${error.message}`);
}

const PAGE = 1000; // Supabase 기본 max-rows

/**
 * Supabase(PostgreSQL) 저장소.
 * - 읽기: 테이블 SELECT (RLS로 읽기만 공개)
 * - 쓰기: supabase/migrations 의 RPC 함수 — 규칙 검사와 저장을 DB 트랜잭션 안에서 처리
 * - 변경 알림: Realtime postgres_changes 구독
 */
export class SupabaseRepository implements Repository {
  readonly kind = "supabase" as const;
  private snapshot: Promise<Database> | null = null;
  private listeners = new Set<() => void>();
  private channel: RealtimeChannel | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private client: SupabaseClient,
    private opts: { bucket?: string; docBucket?: string } = {},
  ) {}

  private async selectAll<T>(table: string): Promise<T[]> {
    const out: T[] = [];
    // 페이지 경계가 흔들리지 않도록 유일한 키로 정렬
    const keys =
      table === "event_quotas" ? ["event_id", "category_id"] : table === "notice_reads" ? ["notice_id", "seller_id"] : ["id"];
    for (let from = 0; ; from += PAGE) {
      let query = this.client.from(table).select("*");
      for (const k of keys) query = query.order(k, { ascending: true });
      const { data, error } = await query.range(from, from + PAGE - 1);
      if (error) throw toAppError(error);
      out.push(...((data ?? []) as T[]));
      if (!data || data.length < PAGE) return out;
    }
  }

  private async load(): Promise<Database> {
    const [categories, events, quotas, booths, sellers, penalties, applications, waitlist, notices, noticeReads, documents, admins, notifications, inquiries] = await Promise.all([
      this.selectAll<CategoryRow>("categories"),
      this.selectAll<EventRow>("events"),
      this.selectAll<QuotaRow>("event_quotas"),
      this.selectAll<BoothRow>("booths"),
      this.selectAll<SellerRow>("sellers"),
      this.selectAll<PenaltyRow>("penalty_records"),
      this.selectAll<ApplicationRow>("applications"),
      this.selectAll<WaitlistRow>("waitlist"),
      this.selectAll<NoticeRow>("notices"),
      this.selectAll<NoticeReadRow>("notice_reads"),
      this.selectAll<DocumentRow>("seller_documents"),
      this.selectAll<AdminRow>("admins"),
      this.selectAll<NotificationRow>("notifications"),
      this.selectAll<InquiryRow>("host_inquiries"),
    ]);
    return toDatabase({
      categories, events, quotas, booths, sellers, penalties, applications, waitlist, notices, noticeReads, documents, admins,
      notifications,
      inquiries,
    });
  }

  getSnapshot(): Promise<Database> {
    if (!this.snapshot) {
      this.snapshot = this.load();
      this.snapshot.catch(() => (this.snapshot = null));
    }
    return this.snapshot;
  }

  /** 캐시를 버리고 구독자에게 알림 (연속 변경은 묶어서 한 번만) */
  private changed() {
    this.snapshot = null;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.listeners.forEach((l) => l());
    }, 150);
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    if (!this.channel && typeof window !== "undefined") {
      this.channel = this.client
        .channel("market-db")
        .on("postgres_changes", { event: "*", schema: "public" }, () => this.changed())
        .subscribe();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.channel) {
        void this.client.removeChannel(this.channel);
        this.channel = null;
      }
    };
  }

  private async rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.client.rpc(fn, args);
    if (error) throw toAppError(error);
    this.changed();
    return data as T;
  }

  async submitApplication(input: SubmitApplicationInput): Promise<Application> {
    const row = await this.rpc<ApplicationRow | ApplicationRow[]>("submit_application", {
      p_seller_id: input.sellerId,
      p_event_id: input.eventId,
      p_booth_id: input.boothId,
      p_category_id: input.categoryId,
      p_business_name: input.form.businessName,
      p_menus: input.form.menus,
      p_vehicle_memo: input.form.vehicleMemo ?? null,
      p_docs: input.form.docs,
    });
    return mapApplication(Array.isArray(row) ? row[0] : row);
  }

  async cancelMyApplication(applicationId: string, sellerId: string) {
    await this.rpc("cancel_my_application", { p_application_id: applicationId, p_seller_id: sellerId });
  }
  async joinWaitlist(sellerId: string, eventId: string, categoryId: string): Promise<WaitlistEntry> {
    const row = await this.rpc<WaitlistRow | WaitlistRow[]>("join_waitlist", {
      p_seller_id: sellerId,
      p_event_id: eventId,
      p_category_id: categoryId,
    });
    const w = Array.isArray(row) ? row[0] : row;
    return { id: w.id, eventId: w.event_id, categoryId: w.category_id, sellerId: w.seller_id, createdAt: iso(w.created_at) };
  }
  async leaveWaitlist(entryId: string, sellerId: string) {
    await this.rpc("leave_waitlist", { p_entry_id: entryId, p_seller_id: sellerId });
  }
  async ackGuide(applicationId: string, sellerId: string) {
    await this.rpc("ack_guide", { p_application_id: applicationId, p_seller_id: sellerId });
  }
  async markNoticeRead(noticeId: string, sellerId: string) {
    await this.rpc("mark_notice_read", { p_notice_id: noticeId, p_seller_id: sellerId });
  }
  async rescheduleEvent(eventId: string, input: RescheduleInput): Promise<string[]> {
    const ids = await this.rpc<string[] | null>("reschedule_event", {
      p_event_id: eventId,
      p_start_date: input.startDate,
      p_end_date: input.endDate,
      p_apply_deadline: input.applyDeadline || null,
      p_reason: input.reason,
    });
    return ids ?? [];
  }
  async cancelEvent(eventId: string, reason: string) {
    await this.rpc("cancel_event", { p_event_id: eventId, p_reason: reason });
  }
  async setAttendance(applicationId: string, checkedIn: boolean) {
    await this.rpc("set_attendance", { p_application_id: applicationId, p_checked_in: checkedIn });
  }
  async markNoShows(eventId: string): Promise<number> {
    return Number(await this.rpc<number>("mark_no_shows", { p_event_id: eventId }));
  }
  async saveNotice(notice: Notice) {
    await this.rpc("save_notice", { p_notice: notice });
  }
  async deleteNotice(noticeId: string) {
    await this.rpc("delete_notice", { p_notice_id: noticeId });
  }
  /** 로그인한 사용자와 연결된 셀러·운영자 계정 */
  async whoami(): Promise<{ sellerId: string | null; adminId: string | null }> {
    const r = await this.rpc<{ sellerId: string | null; adminId: string | null }>("whoami", {});
    return { sellerId: r?.sellerId ?? null, adminId: r?.adminId ?? null };
  }
  async registerSeller(input: SellerSignupInput) {
    return String(await this.rpc("register_seller", { p_seller: input }));
  }
  async submitHostInquiry(input: HostInquiryInput) {
    return String(await this.rpc("submit_host_inquiry", { p: input }));
  }
  async updateHostInquiry(id: string, status: HostInquiry["status"], memo: string, handledBy: string) {
    await this.rpc("update_host_inquiry", { p_id: id, p_status: status, p_memo: memo, p_handled_by: handledBy });
  }
  async markNotificationsRead(sellerId: string) {
    await this.rpc("mark_notifications_read", { p_seller_id: sellerId });
  }
  async markNotificationsSent(ids: string[]) {
    return Number(await this.rpc("mark_notifications_sent", { p_ids: ids }));
  }
  async setInterestRegions(sellerId: string, regions: string[]) {
    await this.rpc("set_interest_regions", { p_seller_id: sellerId, p_regions: regions });
  }
  /** 비공개 버킷(seller-docs)에 올린 뒤 DB 함수로 등록 (규칙 검사는 DB에서) */
  async uploadSellerDocument(input: DocUploadInput, file: Blob): Promise<SellerDocument> {
    const bucket = this.opts.docBucket ?? "seller-docs";
    const ext = (input.fileName.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const path = `${input.sellerId}/${input.kind}-${Date.now()}.${ext}`;
    if (file.size > 0) {
      const { error } = await this.client.storage.from(bucket).upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (error) throw new Error(`서류 업로드 실패: ${error.message}`);
    }
    const row = await this.rpc<DocumentRow | DocumentRow[]>("add_seller_document", {
      p_seller_id: input.sellerId,
      p_kind: input.kind,
      p_file_name: input.fileName,
      p_file_path: file.size > 0 ? path : null,
      p_expires_at: input.expiresAt || null,
      p_size: file.size,
    });
    return mapDocument(Array.isArray(row) ? row[0] : row);
  }
  async openSellerDocument(doc: SellerDocument): Promise<string | null> {
    if (!doc.fileUrl) return null;
    const { data, error } = await this.client.storage.from(this.opts.docBucket ?? "seller-docs").createSignedUrl(doc.fileUrl, 300);
    if (error) throw new Error(`서류를 열 수 없습니다: ${error.message}`);
    return data.signedUrl;
  }
  async reviewSellerDocument(docId: string, status: DocStatus, note: string) {
    await this.rpc("review_seller_document", { p_document_id: docId, p_status: status, p_note: note });
  }
  async approveApplication(applicationId: string, adminMemo?: string) {
    await this.rpc("approve_application", { p_application_id: applicationId, p_admin_memo: adminMemo ?? null });
  }
  async rejectApplication(applicationId: string, reason: string) {
    await this.rpc("reject_application", { p_application_id: applicationId, p_reason: reason });
  }
  async cancelApplication(applicationId: string, reason: string) {
    await this.rpc("cancel_application", { p_application_id: applicationId, p_reason: reason });
  }
  async reassignBooth(applicationId: string, boothId: string) {
    await this.rpc("reassign_booth", { p_application_id: applicationId, p_booth_id: boothId });
  }
  async saveEvent(event: MarketEvent, booths: Booth[]) {
    await this.rpc("save_event", { p_event: event, p_booths: booths });
    await this.rpc("set_event_field_contact", { p_event_id: event.id, p_contact: event.fieldContact ?? "" });
    await this.rpc("set_event_pay_account", { p_event_id: event.id, p_account: event.payAccount ?? "" });
  }
  async requestWithdraw(applicationId: string, sellerId: string, reason: string) {
    await this.rpc("request_withdraw", { p_application_id: applicationId, p_seller_id: sellerId, p_reason: reason });
  }
  async reportPayment(applicationId: string, sellerId: string, depositor: string) {
    await this.rpc("report_payment", { p_application_id: applicationId, p_seller_id: sellerId, p_depositor: depositor });
  }
  async confirmPayment(applicationId: string, ok: boolean) {
    await this.rpc("confirm_payment", { p_application_id: applicationId, p_ok: ok });
  }
  async setSellerCategory(sellerId: string, categoryId: string) {
    await this.rpc("set_seller_category", { p_seller_id: sellerId, p_category_id: categoryId });
  }
  async updateSellerProfile(sellerId: string, input: SellerProfileInput) {
    await this.rpc("update_seller_profile", { p_seller_id: sellerId, p: input });
  }
  async deleteEvent(eventId: string) {
    await this.rpc("delete_event", { p_event_id: eventId });
  }
  async addPenalty(sellerId: string, type: PenaltyType, memo: string, eventId?: string): Promise<Seller> {
    await this.rpc("add_penalty", { p_seller_id: sellerId, p_type: type, p_memo: memo, p_event_id: eventId ?? null });
    const seller = (await this.getSnapshot()).sellers.find((s) => s.id === sellerId);
    if (!seller) throw new DomainError(["셀러를 찾을 수 없습니다."]);
    return seller;
  }

  async uploadFloorPlan(eventId: string, image: Blob): Promise<string> {
    const bucket = this.opts.bucket ?? "floor-plans";
    const ext = image.type === "image/png" ? "png" : image.type === "image/webp" ? "webp" : "jpg";
    const path = `${eventId}/${Date.now()}.${ext}`;
    const { error } = await this.client.storage.from(bucket).upload(path, image, {
      contentType: image.type || "image/jpeg",
      upsert: true,
    });
    if (error) throw new Error(`도면 업로드 실패: ${error.message}`);
    return this.client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  async reset() {
    const seed = createSeedDatabase();
    await this.rpc("reset_demo_data", { p_db: seed });
    await this.rpc("reset_demo_inquiries", { p_db: seed });
    await this.rpc("reset_demo_seller_extras", { p_db: seed });
  }
}
