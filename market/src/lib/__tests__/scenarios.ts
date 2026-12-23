/**
 * 저장소 구현(로컬 / Supabase)에 공통으로 돌리는 업무 시나리오.
 * 같은 기대값을 양쪽이 모두 만족해야 합니다.
 */
import { beforeEach, describe, expect, it } from "vitest";
import type { Repository } from "../data/repository";
import { DomainError } from "../domain/errors";
import type { ApplicationFormInput } from "../domain/rules";
import { noticeReadStats, visibleNotices, waitlistStatus } from "../domain/ops";
import { boothState, formatDateKo, getBooth, getEvent, quotaUsage } from "../domain/rules";

export const foodForm = (name: string): ApplicationFormInput => ({
  businessName: name,
  menus: ["메뉴1", "메뉴2"],
  docs: { businessLicense: true, healthCert: true, insurance: true, vehicleReg: true },
});

export function defineRepositoryScenarios(label: string, getRepo: () => Repository) {
  describe(`${label}: 신청 → 승인/반려 흐름`, () => {
    let repo: Repository;
    beforeEach(async () => {
      repo = getRepo();
      await repo.reset();
    });

    const stateOf = async (boothId: string) => {
      const db = await repo.getSnapshot();
      return boothState(db, getBooth(db, boothId)!);
    };
    const usage = async (eventId: string, categoryId: string) => {
      const db = await repo.getSnapshot();
      return quotaUsage(db, getEvent(db, eventId)!).find((q) => q.categoryId === categoryId)!;
    };

    it("샘플 데이터가 그대로 읽힌다", async () => {
      const db = await repo.getSnapshot();
      expect(db.events.map((e) => e.id).sort()).toEqual(["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9"]);
      expect(db.booths).toHaveLength(144);
      expect(db.applications).toHaveLength(43);
      expect(db.sellers.find((s) => s.id === "s7")!.penalty).toMatchObject({
        noShowCount: 2,
        restricted: true,
        restrictedUntil: "2027-02-28",
      });
      expect(db.sellers.find((s) => s.id === "s7")!.penalty.history[0].type).toBe("RESTRICT");
      expect(getEvent(db, "e1")!.quotas).toHaveLength(8);
      expect(await usage("e1", "c-coffee")).toMatchObject({ approved: 1, pending: 1, soldOut: true });
    });

    it("신청하면 대기 중이 되고 업종이 마감되며, 같은 날 다른 행사 신청이 막힌다", async () => {
      const app = await repo.submitApplication({
        sellerId: "s5",
        eventId: "e1",
        boothId: "e1-F3",
        categoryId: "c-dessert",
        form: foodForm("하늘 츄러스"),
      });
      expect(app).toMatchObject({ status: "PENDING", boothId: "e1-F3", menus: ["메뉴1", "메뉴2"] });
      expect(await stateOf("e1-F3")).toBe("PENDING");
      expect((await usage("e1", "c-dessert")).soldOut).toBe(true);

      await expect(
        repo.submitApplication({ sellerId: "s5", eventId: "e2", boothId: "e2-F3", categoryId: "c-dessert", form: foodForm("x") }),
      ).rejects.toThrow(/1인 1일 1행사/);
    });

    it("마감 업종 · 입점 제한 · 구역 불일치 · 필수 서류 누락을 막는다", async () => {
      await expect(
        repo.submitApplication({ sellerId: "s6", eventId: "e1", boothId: "e1-F3", categoryId: "c-bunsik", form: foodForm("x") }),
      ).rejects.toThrow(/마감/);
      await expect(
        repo.submitApplication({ sellerId: "s7", eventId: "e3", boothId: "e3-F3", categoryId: "c-coffee", form: foodForm("x") }),
      ).rejects.toThrow(/제한된 계정/);
      await expect(
        repo.submitApplication({ sellerId: "s5", eventId: "e1", boothId: "e1-G4", categoryId: "c-dessert", form: foodForm("x") }),
      ).rejects.toThrow(/푸드트럭 존 부스만/);
      const err = await repo
        .submitApplication({
          sellerId: "s5",
          eventId: "e1",
          boothId: "e1-F3",
          categoryId: "c-dessert",
          form: { ...foodForm("x"), docs: { businessLicense: true, healthCert: false, insurance: true, vehicleReg: true } },
        })
        .catch((e) => e);
      expect(err).toBeInstanceOf(DomainError);
      expect((err as DomainError).messages.join()).toMatch(/보건증/);
      expect(await stateOf("e1-F3")).toBe("AVAILABLE");
    });

    it("반려하면 부스와 업종 쿼터가 다시 열리고, 같은 날 다른 행사에 신청할 수 있다", async () => {
      await expect(repo.rejectApplication("a8", "  ")).rejects.toThrow(/반려 사유/);
      await repo.rejectApplication("a8", "메뉴 중복");
      expect(await stateOf("e2-F1")).toBe("AVAILABLE");
      expect((await usage("e2", "c-skewer")).soldOut).toBe(false);
      const db = await repo.getSnapshot();
      expect(db.applications.find((a) => a.id === "a8")).toMatchObject({ status: "REJECTED", rejectReason: "메뉴 중복" });
      const app = await repo.submitApplication({
        sellerId: "s3",
        eventId: "e1",
        boothId: "e1-F3",
        categoryId: "c-skewer",
        form: foodForm("불꽃 닭꼬치"),
      });
      expect(app.status).toBe("PENDING");
    });

    it("가입한 주 업종으로만 신청할 수 있다", async () => {
      await expect(
        repo.submitApplication({ sellerId: "s5", eventId: "e3", boothId: "e3-F3", categoryId: "c-coffee", form: foodForm("하늘 츄러스") }),
      ).rejects.toThrow(/가입한 주 업종\('디저트\/간식'\)으로만/);
    });

    it("승인하면 입점 확정, 확정 기준 쿼터는 정원 초과 승인을 막는다", async () => {
      await repo.approveApplication("a3");
      expect(await stateOf("e1-F4")).toBe("CONFIRMED");
      await expect(repo.approveApplication("a3")).rejects.toThrow(/대기 중인 신청만/);

      // 일산 커피(확정 기준, 최대 1): 대기 1건이 있어도 추가 신청 가능 → 하나만 승인 가능
      const extra = await repo.submitApplication({
        sellerId: "s9",
        eventId: "e3",
        boothId: "e3-F3",
        categoryId: "c-coffee",
        form: foodForm("세진 레모네이드"),
      });
      await repo.approveApplication("a14");
      await expect(repo.approveApplication(extra.id)).rejects.toThrow(/최대\(1팀\)/);
    });

    it("셀러 취소 · 확정 취소 · 부스 재배정", async () => {
      await expect(repo.cancelMyApplication("a3", "s1")).rejects.toThrow(/본인 신청만/);
      await repo.cancelMyApplication("a3", "s9");
      expect(await stateOf("e1-F4")).toBe("AVAILABLE");

      await repo.cancelApplication("a1", "셀러 사정");
      expect(await stateOf("e1-F1")).toBe("AVAILABLE");
      expect((await usage("e1", "c-bunsik")).soldOut).toBe(false);

      await expect(repo.reassignBooth("a2", "e1-G4")).rejects.toThrow(/푸드트럭 존에만/);
      await expect(repo.reassignBooth("a2", "e1-F1")).resolves.toBeUndefined();
      expect(await stateOf("e1-F1")).toBe("CONFIRMED");
      expect(await stateOf("e1-F2")).toBe("AVAILABLE");
    });

    it("행사 저장: 부스 추가·번호 변경, 신청 있는 부스 삭제와 번호 중복은 막는다", async () => {
      const db = await repo.getSnapshot();
      const event = { ...getEvent(db, "e3")!, name: "일산 장터(수정)", quotas: [...getEvent(db, "e3")!.quotas, { categoryId: "c-dessert", maxTeams: 2 }] };
      const booths = db.booths.filter((b) => b.eventId === "e3");

      await expect(repo.saveEvent(event, booths.filter((b) => b.id !== "e3-F1"))).rejects.toThrow(/삭제할 수 없습니다/);
      await expect(
        repo.saveEvent(event, booths.map((b) => (b.id === "e3-F2" ? { ...b, number: "F-01" } : b))),
      ).rejects.toThrow(/중복/);

      const added = { ...booths[0], id: "e3-new", number: "F-05", x: 90, memo: "새 부스" };
      // 번호 맞바꾸기 + 빈 부스(F-03) 삭제 + 새 부스 추가
      const next = booths
        .filter((b) => b.id !== "e3-F3")
        .map((b) => (b.id === "e3-F1" ? { ...b, number: "F-04" } : b.id === "e3-F4" ? { ...b, number: "F-01" } : b));
      await repo.saveEvent(event, [...next, added]);

      const after = await repo.getSnapshot();
      const e3 = getEvent(after, "e3")!;
      expect(e3.name).toBe("일산 장터(수정)");
      expect(e3.quotas.find((q) => q.categoryId === "c-dessert")?.maxTeams).toBe(2);
      const e3booths = after.booths.filter((b) => b.eventId === "e3");
      expect(e3booths).toHaveLength(12);
      expect(e3booths.find((b) => b.id === "e3-F1")?.number).toBe("F-04");
      expect(e3booths.find((b) => b.id === "e3-new")).toMatchObject({ number: "F-05", x: 90, memo: "새 부스" });
    });

    it("새 행사 등록 후 삭제", async () => {
      const db = await repo.getSnapshot();
      const base = getEvent(db, "e3")!;
      const ev = { ...base, id: "e-new", name: "부평 테스트 마켓", status: "DRAFT" as const, floorPlan: { sample: "blank" as const } };
      await repo.saveEvent(ev, [{ ...db.booths[0], id: "e-new-b1", eventId: "e-new", number: "G-01", zone: "GENERAL" }]);
      expect(getEvent(await repo.getSnapshot(), "e-new")?.name).toBe("부평 테스트 마켓");
      await repo.deleteEvent("e-new");
      expect(getEvent(await repo.getSnapshot(), "e-new")).toBeUndefined();
    });

    it("노쇼 2회 누적 시 자동으로 입점 제한된다", async () => {
      await repo.addPenalty("s6", "NO_SHOW", "1차");
      const s = await repo.addPenalty("s6", "NO_SHOW", "2차", "e1");
      expect(s.penalty).toMatchObject({ noShowCount: 2, restricted: true });
      expect(s.penalty.history[0].memo).toMatch(/자동 제한/);
      const s2 = await repo.addPenalty("s6", "UNRESTRICT", "");
      expect(s2.penalty.restricted).toBe(false);
    });
  });

  describe(`${label}: 운영 기능 (대기 등록 · 공지 · 확정 안내 · 체크인 · 일정 변경)`, () => {
    let repo: Repository;
    beforeEach(async () => {
      repo = getRepo();
      await repo.reset();
    });
    const snap = () => repo.getSnapshot();

    it("샘플 데이터에 운영 기능 데이터가 있다", async () => {
      const db = await snap();
      expect(db.waitlist.map((w) => w.id).sort()).toEqual(["w1", "w2"]);
      expect(db.notices.map((n) => n.id).sort()).toEqual(["n1", "n2", "n3", "n4", "n5"]);
      expect(db.noticeReads).toHaveLength(12);
      expect(db.applications.filter((a) => a.attendance === "CHECKED_IN")).toHaveLength(3);
      expect(getEvent(db, "e1")!.guide).toMatch(/입차/);
    });

    it("마감 업종 대기 등록 → 자리가 나면 1순위에게 신청 안내 → 신청하면 대기 정리", async () => {
      await expect(repo.joinWaitlist("s5", "e1", "c-dessert")).rejects.toThrow(/아직 자리가 있는 업종/);
      await expect(repo.joinWaitlist("s5", "e1", "c-coffee")).rejects.toThrow(/가입한 주 업종/);
      await expect(repo.joinWaitlist("s3", "e1", "c-bunsik")).rejects.toThrow(/1인 1일 1행사/);
      await expect(repo.joinWaitlist("s7", "e1", "c-coffee")).rejects.toThrow(/제한된 계정/);
      const entry = await repo.joinWaitlist("s18", "e1", "c-coffee");
      await expect(repo.joinWaitlist("s18", "e1", "c-coffee")).rejects.toThrow(/이미 대기 등록/);

      let db = await snap();
      expect(waitlistStatus(db, db.waitlist.find((w) => w.id === entry.id)!)).toMatchObject({ position: 1, canApplyNow: false });

      await repo.cancelMyApplication("a3", "s9");
      db = await snap();
      expect(waitlistStatus(db, db.waitlist.find((w) => w.id === entry.id)!)).toMatchObject({ position: 1, canApplyNow: true });

      await repo.submitApplication({ sellerId: "s18", eventId: "e1", boothId: "e1-F4", categoryId: "c-coffee", form: foodForm("숲길 드립커피") });
      expect((await snap()).waitlist.some((w) => w.id === entry.id)).toBe(false);

      await expect(repo.leaveWaitlist("w1", "s5")).rejects.toThrow(/본인 대기 등록만/);
      await repo.leaveWaitlist("w1", "s6");
      expect((await snap()).waitlist.some((w) => w.id === "w1")).toBe(false);
    });

    it("행사 공지는 대상 셀러에게만 보이고 읽음이 집계된다", async () => {
      await expect(
        repo.saveNotice({ id: "n-x", title: " ", body: "내용", scope: "ALL", audience: "ALL", pinned: false, urgent: false, createdAt: "2026-12-16T00:00:00.000Z" }),
      ).rejects.toThrow(/제목/);
      await repo.saveNotice({
        id: "n-e1",
        title: "월미도 확정 셀러 안내",
        body: "14시까지 입차",
        scope: "EVENT",
        eventId: "e1",
        audience: "APPROVED",
        pinned: false,
        urgent: true,
        createdAt: "2026-12-16T00:00:00.000Z",
      });
      let db = await snap();
      const n = db.notices.find((x) => x.id === "n-e1")!;
      expect(noticeReadStats(db, n).recipients.map((s) => s.id).sort()).toEqual(["s1", "s10", "s11", "s2", "s4"]);
      expect(visibleNotices(db, "s5", "2026-12-16").some((x) => x.id === "n-e1")).toBe(false);
      expect(visibleNotices(db, "s1", "2026-12-16")[0].id).toBe("n1"); // 고정 공지가 맨 위

      await repo.markNoticeRead("n-e1", "s1");
      await repo.markNoticeRead("n-e1", "s1");
      db = await snap();
      expect(noticeReadStats(db, db.notices.find((x) => x.id === "n-e1")!)).toMatchObject({ read: [{ id: "s1" }] });
      await repo.deleteNotice("n-e1");
      db = await snap();
      expect(db.notices.some((x) => x.id === "n-e1")).toBe(false);
      expect(db.noticeReads.some((r) => r.noticeId === "n-e1")).toBe(false);
    });

    it("확정 셀러만 안내문을 확인할 수 있다", async () => {
      await expect(repo.ackGuide("a3", "s9")).rejects.toThrow(/입점 확정된 신청만/);
      await expect(repo.ackGuide("a2", "s1")).rejects.toThrow(/본인 신청만/);
      await repo.ackGuide("a2", "s2");
      expect((await snap()).applications.find((a) => a.id === "a2")!.guideAckAt).toBeTruthy();
    });

    it("당일 체크인 후 미체크인 셀러를 노쇼 처리한다", async () => {
      await expect(repo.setAttendance("a2", true)).rejects.toThrow(/당일부터/);
      await expect(repo.markNoShows("e1")).rejects.toThrow(/당일부터/);
      await repo.setAttendance("a40", true);
      await repo.setAttendance("a41", false);
      await repo.setAttendance("a41", true);
      expect(await repo.markNoShows("e9")).toBe(1);
      const db = await snap();
      expect(db.applications.find((a) => a.id === "a42")!.attendance).toBe("NO_SHOW");
      expect(db.sellers.find((s) => s.id === "s11")!.penalty).toMatchObject({ noShowCount: 1, restricted: false });
      expect(db.sellers.find((s) => s.id === "s11")!.penalty.history[0]).toMatchObject({ type: "NO_SHOW", eventId: "e9" });
      await expect(repo.markNoShows("e9")).rejects.toThrow(/노쇼 처리할 셀러가 없습니다/);
      await expect(repo.setAttendance("a42", true)).rejects.toThrow(/이미 노쇼/);
    });

    it("일정 변경: 날짜 충돌 신청을 알려 주고 긴급 공지를 만든다", async () => {
      const base = { startDate: "2026-12-26", endDate: "2026-12-26", applyDeadline: "2026-12-20", reason: "우천 연기" };
      await expect(repo.rescheduleEvent("e3", { ...base, reason: " " })).rejects.toThrow(/변경 사유/);
      await expect(repo.rescheduleEvent("e3", { ...base, startDate: "2027-01-09", endDate: "2027-01-09" })).rejects.toThrow(/기존 일정과 같습니다/);
      const conflicts = await repo.rescheduleEvent("e3", base);
      expect([...conflicts].sort()).toEqual(["a13", "a14", "a16"]);
      const db = await snap();
      expect(getEvent(db, "e3")).toMatchObject({ startDate: "2026-12-26", postponedFrom: "2027-01-09", applyDeadline: "2026-12-20" });
      const notice = db.notices.find((n) => n.eventId === "e3" && n.title.startsWith("[일정 변경]"))!;
      expect(notice).toMatchObject({ urgent: true, scope: "EVENT" });
      expect(notice.body).toMatch(/1월 9일\(토\).*\n.*12월 26일\(토\)/);
    });

    it("행사 취소: 신청·대기를 모두 정리하고 받은 셀러를 고정한 긴급 공지를 남긴다", async () => {
      await expect(repo.cancelEvent("e4", "")).rejects.toThrow(/취소 사유/);
      await repo.cancelEvent("e4", "대관 취소");
      const db = await snap();
      expect(getEvent(db, "e4")).toMatchObject({ status: "CANCELLED", cancelReason: "대관 취소" });
      expect(db.applications.filter((a) => a.eventId === "e4").every((a) => a.status === "CANCELLED")).toBe(true);
      expect(db.waitlist.some((w) => w.eventId === "e4")).toBe(false);
      const notice = db.notices.find((n) => n.eventId === "e4")!;
      expect([...notice.recipientIds!].sort()).toEqual(["s16", "s18", "s19", "s20", "s21", "s22", "s9"]);
      expect(visibleNotices(db, "s16", "2026-12-16").some((n) => n.id === notice.id)).toBe(true);
      await expect(repo.cancelEvent("e4", "다시")).rejects.toThrow(/이미 취소된/);
      await expect(
        repo.submitApplication({ sellerId: "s5", eventId: "e4", boothId: "e4-F4", categoryId: "c-dessert", form: foodForm("x") }),
      ).rejects.toThrow(/모집 중인 행사가 아닙니다/);
    });
  });

  describe(`${label}: 서류 보관함 · 관심 지역 · 새 행사 알림`, () => {
    let repo: Repository;
    beforeEach(async () => {
      repo = getRepo();
      await repo.reset();
    });
    const snap = () => repo.getSnapshot();
    const file = () => new Blob([]);

    it("샘플 데이터에 서류·운영자·관심 지역이 있다", async () => {
      const db = await snap();
      expect(db.documents).toHaveLength(19) // 샘플 15 + 테스트 셀러 4;
      expect(db.admins.map((a) => a.id)).toEqual(["hq", "m-seoul", "m-gyeonggi", "m-incheon"]);
      expect(db.sellers.find((s) => s.id === "s5")!.interestRegions).toEqual(["인천", "서울"]);
      expect(db.notices.find((n) => n.id === "n5")).toMatchObject({ scope: "REGION", region: "경기", eventId: "e8", author: "자동 알림" });
    });

    it("서류 등록은 유효기간을 검사하고, 운영자가 확인/반려한다", async () => {
      await expect(repo.uploadSellerDocument({ sellerId: "s5", kind: "healthCert", fileName: "a.jpg" }, file())).rejects.toThrow(/유효기간을 입력/);
      await expect(
        repo.uploadSellerDocument({ sellerId: "s5", kind: "insurance", fileName: "a.jpg", expiresAt: "2026-12-01" }, file()),
      ).rejects.toThrow(/이미 유효기간이 지난/);
      const doc = await repo.uploadSellerDocument({ sellerId: "s5", kind: "vehicleReg", fileName: "car.jpg" }, file());
      expect(doc).toMatchObject({ sellerId: "s5", kind: "vehicleReg", status: "PENDING", fileName: "car.jpg" });
      await expect(repo.reviewSellerDocument(doc.id, "REJECTED", " ")).rejects.toThrow(/반려 사유/);
      await repo.reviewSellerDocument(doc.id, "VERIFIED", "");
      expect((await snap()).documents.find((d) => d.id === doc.id)).toMatchObject({ status: "VERIFIED" });
    });

    it("보관함 서류가 행사 마지막 날 전에 만료되면 신청이 막히고, 새 서류를 올리면 풀린다", async () => {
      const input = { sellerId: "s17", eventId: "e7", boothId: "e7-F3", categoryId: "c-dessert", form: foodForm("구름 크로플") };
      await expect(repo.submitApplication(input)).rejects.toThrow(/보건증\(위생교육 이수증\)' 유효기간\(2027-01-10\)/);
      await repo.uploadSellerDocument({ sellerId: "s17", kind: "healthCert", fileName: "new.jpg", expiresAt: "2027-12-31" }, file());
      await expect(repo.submitApplication(input)).resolves.toMatchObject({ status: "PENDING" });
    });

    it("관심 지역에 따라 지역 공지가 보인다", async () => {
      await repo.setInterestRegions("s5", ["경기"]);
      let db = await snap();
      expect(db.sellers.find((s) => s.id === "s5")!.interestRegions).toEqual(["경기"]);
      let ids = visibleNotices(db, "s5", "2026-12-16").map((n) => n.id);
      expect(ids).toContain("n5");
      expect(ids).not.toContain("n2");
      await repo.setInterestRegions("s5", []);
      db = await snap();
      ids = visibleNotices(db, "s5", "2026-12-16").map((n) => n.id);
      expect(ids).toEqual(expect.arrayContaining(["n2", "n5"]));
    });

    it("행사가 처음 모집을 시작하면 지역 공지가 한 번만 자동으로 올라간다", async () => {
      const db = await snap();
      const base = { ...getEvent(db, "e3")!, id: "e-ujb", name: "의정부 테스트 장터", region: "경기 의정부시", status: "DRAFT" as const };
      const booths = [{ ...db.booths.find((b) => b.id === "e3-G1")!, id: "e-ujb-g1", eventId: "e-ujb" }];
      await repo.saveEvent(base, booths);
      expect((await snap()).notices.some((n) => n.eventId === "e-ujb")).toBe(false);
      await repo.saveEvent({ ...base, status: "OPEN" }, booths);
      await repo.saveEvent({ ...base, status: "OPEN", name: "의정부 테스트 장터" }, booths);
      const created = (await snap()).notices.filter((n) => n.eventId === "e-ujb");
      expect(created).toHaveLength(1);
      expect(created[0]).toMatchObject({ title: "[새 행사] 의정부 테스트 장터", scope: "REGION", region: "경기", expiresAt: base.applyDeadline });
    });
  });

  describe(`${label}: 셀러 알림함 · 문자 발송함`, () => {
    let repo: Repository;
    beforeEach(async () => {
      repo = getRepo();
      await repo.reset();
    });
    const snap = () => repo.getSnapshot();
    /** 이 시점 이후 새로 생긴 알림 (id 제외, 비교용) */
    const since = async (known: Set<string>) =>
      (await snap()).notifications
        .filter((n) => !known.has(n.id))
        .map(({ sellerId, kind, title, body, link, ref, sms }) => ({ sellerId, kind, title, body, link, ref, sms }))
        .sort((a, b) => `${a.sellerId}${a.kind}${a.title}`.localeCompare(`${b.sellerId}${b.kind}${b.title}`));
    const known = async () => new Set((await snap()).notifications.map((n) => n.id));
    const appOf = async (eventId: string, sellerId: string) =>
      (await snap()).applications.find((a) => a.eventId === eventId && a.sellerId === sellerId)!;

    it("샘플 알림이 있다", async () => {
      const db = await snap();
      expect(db.notifications.map((n) => n.id).sort()).toEqual(["m1", "m2", "m3", "m4", "m5"]);
      expect(db.notifications.find((n) => n.id === "m4")).toMatchObject({ kind: "DOC_VERIFIED", sms: "SKIPPED", sellerId: "s5" });
    });

    it("승인·반려·운영팀 취소·부스 변경을 셀러에게 알린다", async () => {
      let k = await known();
      await repo.approveApplication((await appOf("e1", "s9")).id);
      expect(await since(k)).toEqual([
        {
          sellerId: "s9", kind: "APPROVED", title: "[입점 확정] 월미도 연말 바다 야시장",
          body: "F-04 부스로 입점이 확정되었습니다. 내 신청 현황에서 행사 안내문을 꼭 확인해 주세요.", link: "/my", ref: undefined, sms: "QUEUED",
        },
      ]);
      k = await known();
      await repo.rejectApplication((await appOf("e1", "s8")).id, "사진 미제출");
      await repo.reassignBooth((await appOf("e1", "s2")).id, "e1-F3");
      await repo.cancelApplication((await appOf("e1", "s10")).id, "중복 품목");
      expect((await since(k)).map((n) => [n.sellerId, n.kind, n.body])).toEqual([
        ["s10", "CANCELLED", "운영팀이 신청을 취소했습니다. 사유: 중복 품목"],
        ["s2", "BOOTH_MOVED", "배정 부스가 F-02 → F-03(으)로 바뀌었습니다."],
        ["s8", "REJECTED", "신청이 반려되었습니다. 사유: 사진 미제출"],
      ]);
      // 셀러가 직접 취소한 건은 알림 없음
      k = await known();
      await repo.submitApplication({ sellerId: "s16", eventId: "e1", boothId: "e1-F3", categoryId: "c-dessert", form: foodForm("x") }).catch(() => undefined);
      expect((await since(k)).filter((n) => n.kind === "CANCELLED")).toEqual([]);
    });

    it("대기자에게 자리 알림은 한 번만 간다", async () => {
      await repo.joinWaitlist("s18", "e1", "c-coffee");
      const k = await known();
      await repo.cancelMyApplication((await appOf("e1", "s9")).id, "s9");
      await repo.markNoticeRead("n1", "s18"); // 다른 변화가 있어도 중복 알림 없음
      const got = await since(k);
      expect(got).toHaveLength(1);
      expect(got[0]).toMatchObject({
        sellerId: "s18", kind: "WAITLIST_OPEN", title: "[자리 났어요] 월미도 연말 바다 야시장",
        body: "대기하던 '커피/음료' 자리가 났습니다. 먼저 신청하는 분께 배정되니 서둘러 신청해 주세요.", link: "/event?id=e1",
      });
      expect(got[0].ref).toMatch(/^wait:/);
    });

    it("서류 확인/반려와 경고 기록(무단 불참)을 알린다 (서류 확인은 앱 알림만)", async () => {
      const k = await known();
      await repo.reviewSellerDocument("d6", "VERIFIED", "");
      await repo.reviewSellerDocument("d14", "REJECTED", "흐림");
      expect(await repo.markNoShows("e9")).toBe(2);
      expect((await since(k)).map((n) => [n.sellerId, n.kind, n.title, n.body, n.sms])).toEqual([
        ["s11", "PENALTY", "[이용 안내] 무단 불참", "부평 문화의거리 연말 장터 무단 불참 (체크인 없음)", "QUEUED"],
        ["s12", "DOC_REJECTED", "[서류 반려] 보건증(위생교육 이수증)", "사유: 흐림\n내 서류에서 다시 올려 주세요.", "QUEUED"],
        ["s5", "DOC_VERIFIED", "[서류 확인] 보건증(위생교육 이수증)", "운영팀이 서류를 확인했습니다.", "SKIPPED"],
        ["s9", "PENALTY", "[이용 안내] 무단 불참", "부평 문화의거리 연말 장터 무단 불참 (체크인 없음)", "QUEUED"],
      ]);
    });

    it("행사 취소는 긴급 공지 알림만 (개별 취소 알림 없음)", async () => {
      const k = await known();
      await repo.cancelEvent("e4", "대관 취소");
      const got = await since(k);
      expect(new Set(got.map((n) => n.kind))).toEqual(new Set(["URGENT_NOTICE"]));
      expect(got.map((n) => n.sellerId).sort()).toEqual(["s16", "s18", "s19", "s20", "s21", "s22", "s9"]);
      expect(got[0].title).toMatch(/^\[긴급 공지\] /);
    });

    it("새 행사가 열리면 그 지역을 관심 지역으로 고른 셀러에게 알린다", async () => {
      const db = await snap();
      const base = { ...getEvent(db, "e3")!, id: "e-ujb", name: "의정부 테스트 장터", region: "경기 의정부시", status: "OPEN" as const };
      const booths = [{ ...db.booths.find((b) => b.id === "e3-G1")!, id: "e-ujb-g1", eventId: "e-ujb" }];
      const k = await known();
      await repo.saveEvent(base, booths);
      const got = (await since(k)).filter((n) => n.kind === "NEW_EVENT");
      expect(got.map((n) => n.sellerId).sort()).toEqual(["s1", "s15"]);
      expect(got[0].body).toBe(`관심 지역(경기)에 새 행사가 열렸어요. 신청 마감: ${formatDateKo(base.applyDeadline)}`);
    });

    it("읽음 처리와 발송 완료 처리", async () => {
      await repo.markNotificationsRead("s5");
      let db = await snap();
      expect(db.notifications.filter((n) => n.sellerId === "s5" && !n.readAt)).toEqual([]);
      expect(await repo.markNotificationsSent(["m3", "m5", "m1"])).toBe(2);
      db = await snap();
      expect(db.notifications.filter((n) => n.sms === "QUEUED")).toEqual([]);
      expect(db.notifications.find((n) => n.id === "m5")!.sentAt).toBeTruthy();
    });
  });

  describe(`${label}: 셀러 가입`, () => {
    let repo: Repository;
    beforeEach(async () => {
      repo = getRepo();
      await repo.reset();
    });
    const input = {
      ownerName: "강가입",
      businessName: "새벽 붕어빵",
      businessNumber: "2208112345",
      phone: "01055556666",
      defaultCategoryId: "c-dessert",
      vehicleNo: "12가 3456",
      interestRegions: ["인천", "경기"],
      agreed: true,
    };

    it("입력값을 검사하고 사업자등록번호 중복을 막는다", async () => {
      await expect(
        repo.registerSeller({ ...input, ownerName: " ", businessNumber: "123", phone: "0212345678", defaultCategoryId: "x", agreed: false }),
      ).rejects.toThrow(
        new DomainError([
          "대표자 이름을 입력해 주세요.",
          "사업자등록번호 10자리를 입력해 주세요.",
          "휴대폰 번호를 확인해 주세요.",
          "주 업종을 선택해 주세요.",
          "개인정보 수집·이용에 동의해 주세요.",
        ]),
      );
      await expect(repo.registerSeller({ ...input, businessNumber: "123-45-10017" })).rejects.toThrow(/이미 가입된 사업자등록번호/);
    });

    it("이미 다른 셀러가 쓰는 휴대폰 번호로는 가입·변경할 수 없다", async () => {
      await expect(repo.registerSeller({ ...input, phone: "010-1111-2222" })).rejects.toThrow(/이미 다른 셀러가 쓰는 휴대폰 번호/); // 테스트 셀러 번호
      const db = await repo.getSnapshot();
      const s1 = db.sellers.find((x) => x.id === "s1")!;
      const base = { ownerName: s1.ownerName, businessName: s1.businessName };
      await expect(repo.updateSellerProfile("s1", { ...base, phone: "01011112222" })).rejects.toThrow(/이미 다른 셀러가 쓰는 휴대폰 번호/);
      await expect(repo.updateSellerProfile("s1", { ...base, phone: s1.phone })).resolves.toBeUndefined(); // 내 번호 그대로는 OK
    });

    it("가입하면 바로 신청할 수 있는 셀러가 된다", async () => {
      const id = await repo.registerSeller(input);
      const db = await repo.getSnapshot();
      expect(db.sellers.find((s) => s.id === id)).toMatchObject({
        ownerName: "강가입",
        businessName: "새벽 붕어빵",
        businessNumber: "220-81-12345",
        phone: "010-5555-6666",
        defaultCategoryId: "c-dessert",
        vehicleNo: "12가 3456",
        interestRegions: ["경기", "인천"],
        penalty: { warningCount: 0, noShowCount: 0, restricted: false, history: [] },
      });
      await expect(
        repo.submitApplication({ sellerId: id, eventId: "e1", boothId: "e1-F3", categoryId: "c-dessert", form: foodForm("새벽 붕어빵") }),
      ).resolves.toMatchObject({ status: "PENDING" });
    });
  });

  describe(`${label}: 행사 개최 문의`, () => {
    let repo: Repository;
    beforeEach(async () => {
      repo = getRepo();
      await repo.reset();
    });
    const input = {
      orgName: "부천 ○○상가번영회",
      contactName: "윤문의",
      phone: "01077778888",
      email: "",
      regionKey: "경기",
      regionDetail: "부천시 원미구",
      venue: "상가 앞 보행자 거리",
      preferredDate: "2027-05-08",
      scale: "1천~5천 명",
      kind: "BOTH" as const,
      message: "어린이날 주간에 상가 활성화 행사를 열고 싶습니다.",
      agreed: true,
    };

    it("샘플 문의 3건이 들어 있다", async () => {
      const db = await repo.getSnapshot();
      expect(db.inquiries.map((q) => q.id).sort()).toEqual(["q1", "q2", "q3"]);
      expect(db.inquiries.find((q) => q.id === "q2")).toMatchObject({ status: "CONTACTED", handledBy: "서울 운영자", region: "서울 마포구" });
    });

    it("입력값을 검사한다", async () => {
      await expect(
        repo.submitHostInquiry({ ...input, orgName: " ", phone: "123", regionKey: "부산", message: "짧음", agreed: false }),
      ).rejects.toThrow(
        new DomainError([
          "기관·단체·회사 이름을 입력해 주세요. (개인이면 이름)",
          "연락처를 확인해 주세요.",
          "지역을 선택해 주세요.",
          "문의 내용을 10자 이상 적어 주세요.",
          "개인정보 수집·이용에 동의해 주세요.",
        ]),
      );
    });

    it("접수하면 새 문의로 저장되고, 운영자가 상태와 메모를 바꾼다", async () => {
      const id = await repo.submitHostInquiry(input);
      let q = (await repo.getSnapshot()).inquiries.find((x) => x.id === id);
      expect(q).toMatchObject({ status: "NEW", region: "경기 부천시 원미구", phone: "010-7777-8888", kind: "BOTH", orgName: "부천 ○○상가번영회" });
      expect(q?.email).toBeUndefined();
      await repo.updateHostInquiry(id, "CONTACTED", " 12/20 통화 ", "경기 운영자");
      q = (await repo.getSnapshot()).inquiries.find((x) => x.id === id);
      expect(q).toMatchObject({ status: "CONTACTED", adminMemo: "12/20 통화", handledBy: "경기 운영자" });
      expect(q?.updatedAt).toBeTruthy();
      // '그 외' 지역은 '기타'로 저장 (본사 관리자 담당)
      const other = await repo.submitHostInquiry({ ...input, regionKey: "그 외", regionDetail: "강원 춘천시", phone: "010-1111-2222" });
      expect((await repo.getSnapshot()).inquiries.find((x) => x.id === other)?.region).toBe("기타 강원 춘천시");
    });
  });

  describe(`${label}: 셀러 스스로 — 불참 알리기 · 내 정보 · 현장 연락처`, () => {
    let repo: Repository;
    beforeEach(async () => {
      repo = getRepo();
      await repo.reset();
    });
    const appOf = async (eventId: string, sellerId: string) =>
      (await repo.getSnapshot()).applications.find((a) => a.eventId === eventId && a.sellerId === sellerId)!;

    it("샘플: 현장 연락처와 불참 알림 1건", async () => {
      const db = await repo.getSnapshot();
      expect(getEvent(db, "e1")?.fieldContact).toBe("현장 매니저 한바다 010-3300-1001");
      expect(getEvent(db, "e3")?.fieldContact).toBeUndefined();
      expect(await appOf("e7", "s18")).toMatchObject({ status: "APPROVED", withdrawReason: expect.stringContaining("차량 정비") });
    });

    it("확정 건만, 본인만, 한 번만 불참을 알릴 수 있다", async () => {
      const mine = await appOf("e1", "s1"); // 월미도 확정
      await expect(repo.requestWithdraw(mine.id, "s2", "사정")).rejects.toThrow(/본인 신청만/);
      await expect(repo.requestWithdraw(mine.id, "s1", "  ")).rejects.toThrow(/불참 사유를 적어/);
      const pending = await appOf("e7", "s14");
      await expect(repo.requestWithdraw(pending.id, "s14", "사정")).rejects.toThrow(/입점 확정된 신청만/);
      await repo.requestWithdraw(mine.id, "s1", " 가족 행사 ");
      const after = await appOf("e1", "s1");
      expect(after).toMatchObject({ status: "APPROVED", withdrawReason: "가족 행사" });
      expect(after.withdrawRequestedAt).toBeTruthy();
      await expect(repo.requestWithdraw(mine.id, "s1", "또")).rejects.toThrow(/이미 불참을 알렸습니다/);
      // 운영자가 요청대로 취소하면 자리가 열림
      await repo.cancelApplication(mine.id, "셀러 불참 알림: 가족 행사");
      expect((await appOf("e1", "s1")).status).toBe("CANCELLED");
    });

    it("내 정보 수정: 검사 후 저장, 사업자등록번호는 그대로", async () => {
      const before = (await repo.getSnapshot()).sellers.find((s) => s.id === "s1")!;
      await expect(
        repo.updateSellerProfile("s1", { ownerName: " ", businessName: "", phone: "123" }),
      ).rejects.toThrow(
        new DomainError(["대표자 이름을 입력해 주세요.", "상호를 입력해 주세요.", "휴대폰 번호를 확인해 주세요."]),
      );
      await repo.updateSellerProfile("s1", { ownerName: "김민준", businessName: "민준이네 떡볶이 2호", phone: "01099998888", vehicleNo: " 34나 5678 " });
      const s1 = (await repo.getSnapshot()).sellers.find((s) => s.id === "s1")!;
      expect(s1).toMatchObject({ businessName: "민준이네 떡볶이 2호", phone: "010-9999-8888", defaultCategoryId: "c-bunsik", vehicleNo: "34나 5678" }); // 업종은 셀러가 못 바꿈
      expect(s1.businessNumber).toBe(before.businessNumber);
    });

    it("운영자가 셀러 업종을 바꾸면 그 업종으로 신청할 수 있다", async () => {
      await expect(repo.setSellerCategory("s5", "x")).rejects.toThrow(/업종을 선택/);
      await repo.setSellerCategory("s5", "c-coffee");
      expect((await repo.getSnapshot()).sellers.find((s) => s.id === "s5")?.defaultCategoryId).toBe("c-coffee");
      await expect(repo.joinWaitlist("s5", "e1", "c-coffee")).resolves.toBeTruthy();
    });

    it("업종을 바꾸면 예전 업종으로 걸어 둔 자리 대기는 정리된다", async () => {
      expect((await repo.getSnapshot()).waitlist.some((w) => w.id === "w2")).toBe(true); // 세진 레모네이드: 서울숲 커피 대기
      await repo.setSellerCategory("s9", "c-meal");
      expect((await repo.getSnapshot()).waitlist.some((w) => w.sellerId === "s9")).toBe(false);
    });

    it("행사 현장 연락처를 저장한다", async () => {
      const db = await repo.getSnapshot();
      const e3 = getEvent(db, "e3")!;
      await repo.saveEvent({ ...e3, fieldContact: "현장 매니저 고양이 010-4444-5555" }, db.booths.filter((b) => b.eventId === "e3"));
      expect(getEvent(await repo.getSnapshot(), "e3")?.fieldContact).toBe("현장 매니저 고양이 010-4444-5555");
    });
  });

  describe(`${label}: 참가비 입금`, () => {
    let repo: Repository;
    beforeEach(async () => {
      repo = getRepo();
      await repo.reset();
    });
    const appOf = async (eventId: string, sellerId: string) =>
      (await repo.getSnapshot()).applications.find((a) => a.eventId === eventId && a.sellerId === sellerId)!;

    it("샘플: 입금 계좌와 입금 상태", async () => {
      const db = await repo.getSnapshot();
      expect(getEvent(db, "e1")?.payAccount).toContain("시연용");
      expect(await appOf("e9", "s1")).toMatchObject({ payStatus: "CONFIRMED" });
      expect(await appOf("e1", "s2")).toMatchObject({ payStatus: "REPORTED", payDepositor: expect.any(String) });
    });

    it("셀러가 입금했다고 알리고, 운영자가 확인·취소한다", async () => {
      const a = await appOf("e1", "s1"); // 확정, 입금 전
      expect(a.payStatus).toBeUndefined();
      await expect(repo.reportPayment(a.id, "s2", "김")).rejects.toThrow(/본인 신청만/);
      await expect(repo.reportPayment(a.id, "s1", " ")).rejects.toThrow(/입금자 이름/);
      const pending = await appOf("e7", "s14");
      await expect(repo.reportPayment(pending.id, "s14", "김")).rejects.toThrow(/입점 확정된 신청만/);
      await repo.reportPayment(a.id, "s1", " 김민준 ");
      expect(await appOf("e1", "s1")).toMatchObject({ payStatus: "REPORTED", payDepositor: "김민준" });
      await repo.confirmPayment(a.id, true);
      const ok = await appOf("e1", "s1");
      expect(ok.payStatus).toBe("CONFIRMED");
      expect(ok.payConfirmedAt).toBeTruthy();
      await expect(repo.reportPayment(a.id, "s1", "김민준")).rejects.toThrow(/이미 입금 확인/);
      await repo.confirmPayment(a.id, false); // 확인 취소 → 셀러가 알린 상태로
      expect(await appOf("e1", "s1")).toMatchObject({ payStatus: "REPORTED" });
      await expect(repo.confirmPayment(pending.id, true)).rejects.toThrow(/입점 확정된 신청만/);
    });
  });
}
