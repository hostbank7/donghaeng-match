/**
 * 저장소 구현(로컬 / Supabase)에 공통으로 돌리는 업무 시나리오.
 * 같은 기대값을 양쪽이 모두 만족해야 합니다.
 */
import { beforeEach, describe, expect, it } from "vitest";
import type { Repository } from "../data/repository";
import { DomainError } from "../domain/errors";
import type { ApplicationFormInput } from "../domain/rules";
import { boothState, getBooth, getEvent, quotaUsage } from "../domain/rules";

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
      expect(db.events.map((e) => e.id).sort()).toEqual(["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"]);
      expect(db.booths).toHaveLength(128);
      expect(db.applications).toHaveLength(38);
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

    it("승인하면 입점 확정, 확정 기준 쿼터는 정원 초과 승인을 막는다", async () => {
      await repo.approveApplication("a3");
      expect(await stateOf("e1-F4")).toBe("CONFIRMED");
      await expect(repo.approveApplication("a3")).rejects.toThrow(/대기 중인 신청만/);

      // 일산 커피(확정 기준, 최대 1): 대기 1건이 있어도 추가 신청 가능 → 하나만 승인 가능
      const extra = await repo.submitApplication({
        sellerId: "s5",
        eventId: "e3",
        boothId: "e3-F3",
        categoryId: "c-coffee",
        form: foodForm("하늘 츄러스"),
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
}
