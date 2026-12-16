import { beforeEach, describe, expect, it } from "vitest";
import { repository } from "../data";
import { createSeedDatabase } from "../data/seed";
import {
  boothState,
  buildRecruitMessage,
  checkEligibility,
  getBooth,
  getEvent,
  quotaUsage,
} from "../domain/rules";
import type { ApplicationFormInput } from "../domain/rules";
import {
  addPenalty,
  approveApplication,
  DomainError,
  rejectApplication,
  submitApplication,
} from "../services";

const TODAY = "2026-12-16";
const foodForm = (name: string): ApplicationFormInput => ({
  businessName: name,
  menus: ["메뉴1", "메뉴2"],
  docs: { businessLicense: true, healthCert: true, insurance: true, vehicleReg: true },
});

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

describe("신청 → 승인/반려 흐름 (서비스)", () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it("신청하면 부스가 대기 중이 되고, 업종이 마감되며, 같은 날 다른 행사 신청이 막힌다", async () => {
    const app = await submitApplication({
      sellerId: "s5",
      eventId: "e1",
      boothId: "e1-F3",
      categoryId: "c-dessert",
      form: foodForm("하늘 츄러스"),
    });
    const db = await repository.getSnapshot();
    expect(app.status).toBe("PENDING");
    expect(boothState(db, getBooth(db, "e1-F3")!)).toBe("PENDING");
    expect(quotaUsage(db, getEvent(db, "e1")!).find((q) => q.categoryId === "c-dessert")!.soldOut).toBe(true);

    await expect(
      submitApplication({ sellerId: "s5", eventId: "e2", boothId: "e2-F3", categoryId: "c-dessert", form: foodForm("하늘 츄러스") }),
    ).rejects.toThrow(/1인 1일 1행사/);
  });

  it("반려하면 부스와 업종 쿼터가 다시 열린다", async () => {
    // 송도 닭꼬치(대기 1/1) 반려
    await rejectApplication("a8", "메뉴 중복");
    const db = await repository.getSnapshot();
    expect(boothState(db, getBooth(db, "e2-F1")!)).toBe("AVAILABLE");
    expect(quotaUsage(db, getEvent(db, "e2")!).find((q) => q.categoryId === "c-skewer")!.soldOut).toBe(false);
    // 반려된 셀러는 같은 날 월미도에 다시 신청 가능
    expect(checkEligibility(db, { sellerId: "s3", eventId: "e1", categoryId: "c-skewer", today: TODAY })).toEqual([]);
  });

  it("반려 사유가 없으면 반려할 수 없다", async () => {
    await expect(rejectApplication("a8", "  ")).rejects.toBeInstanceOf(DomainError);
  });

  it("승인하면 입점 확정이 된다", async () => {
    await approveApplication("a3");
    const db = await repository.getSnapshot();
    expect(boothState(db, getBooth(db, "e1-F4")!)).toBe("CONFIRMED");
  });

  it("확정 기준 쿼터에서 정원을 넘는 승인은 막는다", async () => {
    // 일산 커피(최대 1): s2 대기 + s5 추가 신청 → 둘 중 하나만 승인 가능
    const extra = await submitApplication({
      sellerId: "s5",
      eventId: "e3",
      boothId: "e3-F3",
      categoryId: "c-coffee",
      form: foodForm("하늘 츄러스"),
    });
    await approveApplication("a14");
    await expect(approveApplication(extra.id)).rejects.toThrow(/최대/);
  });

  it("노쇼 2회 누적 시 자동으로 입점 제한된다", async () => {
    await addPenalty("s6", "NO_SHOW", "테스트");
    const s = await addPenalty("s6", "NO_SHOW", "테스트");
    expect(s.penalty.restricted).toBe(true);
  });
});

describe("공석 모집 안내", () => {
  it("마감된 업종은 빼고 잔여 부스를 안내한다", () => {
    const db = createSeedDatabase();
    const msg = buildRecruitMessage(db, getEvent(db, "e1")!, { tone: "kakao", includeBoothNumbers: true, contact: "010-0000-0000" });
    expect(msg).toContain("F-03");
    expect(msg).toContain("닭꼬치/튀김");
    expect(msg).not.toContain("분식");
  });
});
