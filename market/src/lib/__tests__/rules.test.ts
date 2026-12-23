import { describe, expect, it } from "vitest";
import { LocalStorageRepository } from "../data/local-repository";
import { createSeedDatabase } from "../data/seed";
import { buildRecruitMessage, checkEligibility, getBooth, getEvent, quotaUsage } from "../domain/rules";
import { docAlerts, docState, docsOnFile } from "../domain/docs";
import { adminLabel, canEditNotice, canSeeNotice, eventsInScope, getAdmin, notificationsInScope, sellerIdsInScope } from "../domain/scope";
import { defineRepositoryScenarios } from "./scenarios";
import { fieldContactOf, isLateWithdraw, lastApplicationOf, missingDocsFor } from "../domain/seller-self";
import { getCategory } from "../domain/rules";

const TODAY = "2026-12-16";

const codes = (db = createSeedDatabase(), input: Parameters<typeof checkEligibility>[1]) =>
  checkEligibility(db, input).map((v) => v.code);

describe("업종 쿼터(중복 방지)", () => {
  it("월미도 분식(1/1)은 마감이라 신규 분식 셀러를 차단한다", () => {
    expect(codes(undefined, { sellerId: "s6", eventId: "e1", categoryId: "c-bunsik", today: TODAY })).toContain(
      "CATEGORY_SOLD_OUT",
    );
  });

  it("점유(OCCUPIED) 기준이면 대기 건도 쿼터를 차지한다 — 월미도 커피 확정1+대기1 = 마감", () => {
    const db = createSeedDatabase();
    const coffee = quotaUsage(db, getEvent(db, "e1")!).find((q) => q.categoryId === "c-coffee")!;
    expect(coffee).toMatchObject({ approved: 1, pending: 1, soldOut: true });
  });

  it("확정(APPROVED) 기준이면 대기 건은 쿼터를 차지하지 않는다 — 일산 커피", () => {
    const db = createSeedDatabase();
    const coffee = quotaUsage(db, getEvent(db, "e3")!).find((q) => q.categoryId === "c-coffee")!;
    expect(coffee).toMatchObject({ approved: 0, pending: 1, soldOut: false });
  });
});

describe("동일 날짜 중복 신청 차단", () => {
  it("송도(12/26~27)에 대기 중인 셀러는 같은 날 월미도(12/26)에 신청할 수 없다", () => {
    expect(codes(undefined, { sellerId: "s3", eventId: "e1", categoryId: "c-skewer", today: TODAY })).toContain(
      "DATE_CONFLICT",
    );
  });

  it("같은 사업자번호의 다른 계정도 중복으로 본다", () => {
    const db = createSeedDatabase();
    db.sellers.push({ ...db.sellers.find((s) => s.id === "s3")!, id: "s99" });
    expect(codes(db, { sellerId: "s99", eventId: "e1", categoryId: "c-skewer", today: TODAY })).toContain(
      "DATE_CONFLICT",
    );
  });

  it("날짜가 다른 일산 행사는 신청할 수 있다", () => {
    expect(codes(undefined, { sellerId: "s3", eventId: "e3", categoryId: "c-skewer", boothId: "e3-F3", today: TODAY })).toEqual(
      [],
    );
  });
});

describe("기타 자격", () => {
  it("입점 제한 셀러는 신청할 수 없다", () => {
    expect(codes(undefined, { sellerId: "s7", eventId: "e3", categoryId: "c-coffee", today: TODAY })).toContain(
      "SELLER_RESTRICTED",
    );
  });
  it("푸드트럭 업종은 일반 부스를 신청할 수 없다", () => {
    expect(
      codes(undefined, { sellerId: "s5", eventId: "e1", categoryId: "c-dessert", boothId: "e1-G4", today: TODAY }),
    ).toContain("ZONE_MISMATCH");
  });
  it("이용 불가 부스는 신청할 수 없다", () => {
    expect(
      codes(undefined, { sellerId: "s4", eventId: "e2", categoryId: "c-craft", boothId: "e2-G12", today: TODAY }),
    ).toContain("BOOTH_NOT_AVAILABLE");
  });
});

defineRepositoryScenarios("로컬(localStorage)", () => new LocalStorageRepository());

describe("공석 모집 안내", () => {
  it("마감된 업종은 빼고 잔여 부스를 안내한다", () => {
    const db = createSeedDatabase();
    const msg = buildRecruitMessage(db, getEvent(db, "e1")!, { tone: "kakao", includeBoothNumbers: true, contact: "010-0000-0000" });
    expect(msg).toContain("F-03");
    expect(msg).toContain("닭꼬치/튀김");
    expect(msg).not.toContain("분식");
  });
});

describe("샘플 데이터 정합성", () => {
  const db = createSeedDatabase();
  const active = db.applications.filter((a) => a.status === "PENDING" || a.status === "APPROVED");

  it("같은 셀러가 같은 날 두 행사에 활성 신청을 갖지 않는다", () => {
    for (const a of active) {
      const ea = getEvent(db, a.eventId)!;
      const clash = active.filter((b) => {
        if (b.id === a.id || b.sellerId !== a.sellerId) return false;
        const eb = getEvent(db, b.eventId)!;
        return ea.startDate <= eb.endDate && eb.startDate <= ea.endDate;
      });
      expect(clash.map((b) => b.id), `${a.id}`).toEqual([]);
    }
  });

  it("부스 구역·중복·쿼터가 규칙에 맞는다", () => {
    const boothIds = new Set<string>();
    for (const a of active) {
      const booth = getBooth(db, a.boothId)!;
      const cat = db.categories.find((c) => c.id === a.categoryId)!;
      expect(booth, a.id).toBeDefined();
      expect(booth.zone, a.id).toBe(cat.zone);
      expect(booth.blocked, a.id).toBe(false);
      expect(boothIds.has(a.boothId), a.id).toBe(false);
      boothIds.add(a.boothId);
    }
    for (const ev of db.events) {
      for (const q of quotaUsage(db, ev)) expect(q.used, `${ev.id} ${q.categoryId}`).toBeLessThanOrEqual(q.maxTeams);
      for (const a of active.filter((x) => x.eventId === ev.id))
        expect(ev.quotas.some((q) => q.categoryId === a.categoryId), a.id).toBe(true);
    }
  });
});

describe("지역 담당자 범위", () => {
  const db = createSeedDatabase();
  it("본사는 전체, 지역 담당은 담당 지역 행사·공지만", () => {
    const hq = getAdmin(db, "hq");
    const incheon = getAdmin(db, "m-incheon");
    expect(eventsInScope(db, hq)).toHaveLength(db.events.length);
    expect(eventsInScope(db, incheon).map((e) => e.id).sort()).toEqual(["e1", "e2", "e9"]);
    const n2 = db.notices.find((n) => n.id === "n2")!; // 서울 지역 공지
    expect(canSeeNotice(db, incheon, n2)).toBe(false);
    const n1 = db.notices.find((n) => n.id === "n1")!; // 전체 공지: 보기만
    expect(canSeeNotice(db, incheon, n1)).toBe(true);
    expect(canEditNotice(db, incheon, n1)).toBe(false);
    expect(canEditNotice(db, incheon, db.notices.find((n) => n.id === "n3")!)).toBe(true);
  });

  it("이름은 본사 관리자 / 지역 운영자, 셀러·문자도 담당 지역만", () => {
    const hq = getAdmin(db, "hq");
    const seoul = getAdmin(db, "m-seoul");
    const incheon = getAdmin(db, "m-incheon");
    expect([hq, seoul, incheon].map(adminLabel)).toEqual(["본사 관리자", "서울 운영자", "인천 운영자"]);
    expect(sellerIdsInScope(db, hq)).toBeNull();
    const seoulSellers = sellerIdsInScope(db, seoul)!;
    const seoulEvents = new Set(eventsInScope(db, seoul).map((e) => e.id));
    // 서울 행사에 신청한 셀러는 모두 포함, 인천 행사에만 신청한 셀러는 제외
    for (const a of db.applications.filter((x) => seoulEvents.has(x.eventId))) expect(seoulSellers.has(a.sellerId)).toBe(true);
    const incheonOnly = db.sellers.filter(
      (s) =>
        db.applications.some((a) => a.sellerId === s.id) &&
        db.applications.filter((a) => a.sellerId === s.id).every((a) => ["e1", "e2", "e9"].includes(a.eventId)) &&
        !db.waitlist.some((w) => w.sellerId === s.id && seoulEvents.has(w.eventId)) &&
        !s.interestRegions?.includes("서울"),
    );
    expect(incheonOnly.length).toBeGreaterThan(0);
    for (const s of incheonOnly) expect(seoulSellers.has(s.id)).toBe(false);
    // 문자 발송함: 다른 지역 행사 링크가 달린 알림은 빠짐
    const fake = [
      { sellerId: [...seoulSellers][0], link: "/event?id=e1" },
      { sellerId: [...seoulSellers][0], link: "/my" },
    ];
    expect(notificationsInScope(db, seoul, fake)).toHaveLength(1);
    expect(notificationsInScope(db, hq, fake)).toHaveLength(2);
  });
});

describe("서류 상태", () => {
  const db = createSeedDatabase();
  it("만료 임박·반려·보관함 체크", () => {
    expect(docState(db, "s17", "healthCert", TODAY).state).toBe("EXPIRING");
    expect(docState(db, "s8", "insurance", TODAY).state).toBe("REJECTED");
    expect(docState(db, "s5", "vehicleReg", TODAY).state).toBe("MISSING");
    expect(docsOnFile(db, "s5", TODAY)).toEqual({ businessLicense: true, healthCert: true, insurance: true, vehicleReg: false });
    expect(docAlerts(db, "s2", TODAY).map((a) => a.kind)).toEqual(["healthCert"]);
  });
});

describe("현장 연락처 · 늦은 불참 알림", () => {
  const db = createSeedDatabase();
  it("행사에 적은 번호 → 없으면 지역 운영자 번호", () => {
    expect(fieldContactOf(db, getEvent(db, "e1")!)).toEqual({ label: "현장 매니저 한바다 010-3300-1001", phone: "010-3300-1001" });
    expect(fieldContactOf(db, getEvent(db, "e3")!)).toEqual({ label: "경기 운영자 010-2000-0002", phone: "010-2000-0002" });
  });
  it("행사 3일 전부터는 늦은 알림", () => {
    const e1 = getEvent(db, "e1")!; // 12/26
    expect(isLateWithdraw(e1, "2026-12-22")).toBe(false);
    expect(isLateWithdraw(e1, "2026-12-24")).toBe(true);
  });
});

describe("서류 미리 알림 · 지난 신청 불러오기", () => {
  const db = createSeedDatabase();
  it("업종에 필요한데 없는 서류", () => {
    // 하늘 츄러스(s5)는 차량등록증이 없음 → 푸드트럭 업종이면 부족, 일반부스 업종이면 괜찮음
    expect(missingDocsFor(db, "s5", getCategory(db, "c-coffee"), TODAY)).toEqual(["vehicleReg"]);
    expect(missingDocsFor(db, "s5", getCategory(db, "c-craft"), TODAY)).toEqual([]);
    expect(missingDocsFor(db, "s1", getCategory(db, "c-bunsik"), TODAY)).toEqual([]);
  });
  it("같은 업종 신청을 먼저, 이 행사는 빼고", () => {
    const last = lastApplicationOf(db, "s1", "e1", "c-bunsik")!;
    expect(last.eventId).not.toBe("e1");
    expect(last.categoryId).toBe("c-bunsik");
    expect(lastApplicationOf(db, "s5", "e1")).toBeUndefined();
  });
});
