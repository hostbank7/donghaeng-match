/**
 * Supabase 저장소 통합 테스트 — 실제 PostgreSQL에 마이그레이션을 적용한 DB가 필요합니다.
 *   npm run test:db   (scripts/test-supabase.sh 가 DB를 만들고 이 테스트를 실행)
 * TEST_DATABASE_URL 이 없으면 건너뜁니다.
 */
import pg from "pg";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { getEvent } from "../domain/rules";
import { SupabaseRepository } from "../data/supabase-repository";
import { createPgSupabaseShim } from "./pg-supabase-shim";
import { defineRepositoryScenarios, foodForm } from "./scenarios";

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("Supabase 저장소 (PostgreSQL)", () => {
  const pool = new pg.Pool({ connectionString: url, max: 10 });
  const repo = new SupabaseRepository(createPgSupabaseShim(pool));
  afterAll(() => pool.end());

  defineRepositoryScenarios("Supabase", () => repo);

  it("동시에 같은 업종을 신청해도 정원(1팀)을 넘지 않는다", async () => {
    await repo.reset();
    // 셀러는 가입한 업종으로만 신청 → 세 셀러 모두 닭꼬치 업종으로
    await pool.query("update public.sellers set default_category_id = 'c-skewer' where id in ('s5', 's6', 's12')");
    // 월미도 닭꼬치(최대 1팀)에 서로 다른 셀러 3명이 동시에 다른 부스로 신청
    const attempts = await Promise.allSettled([
      repo.submitApplication({ sellerId: "s5", eventId: "e1", boothId: "e1-F3", categoryId: "c-skewer", form: foodForm("A") }),
      repo.submitApplication({ sellerId: "s6", eventId: "e1", boothId: "e1-F5", categoryId: "c-skewer", form: foodForm("B") }),
      repo.submitApplication({ sellerId: "s12", eventId: "e1", boothId: "e1-F6", categoryId: "c-skewer", form: foodForm("C") }),
    ]);
    // s12(산타 어묵)는 같은 날 송도에 확정이 있어 날짜 중복으로도 막힘 → 성공은 정확히 1건
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(1);
    const snap = await repo.getSnapshot();
    expect(snap.applications.filter((a) => a.eventId === "e1" && a.categoryId === "c-skewer" && a.status === "PENDING")).toHaveLength(1);
  });

  it("가입한 업종이 아니면 서버가 신청·대기 등록을 막는다", async () => {
    await repo.reset();
    await expect(
      repo.submitApplication({ sellerId: "s5", eventId: "e3", boothId: "e3-F3", categoryId: "c-coffee", form: foodForm("x") }),
    ).rejects.toThrow(/가입한 주 업종\('디저트\/간식'\)으로만/);
    await expect(repo.joinWaitlist("s5", "e1", "c-coffee")).rejects.toThrow(/가입한 주 업종/);
  });

  it("동시에 같은 부스를 신청해도 한 명만 성공한다", async () => {
    await repo.reset();
    await pool.query("update public.sellers set default_category_id = case id when 's5' then 'c-meal' else 'c-skewer' end where id in ('s5', 's6')");
    const attempts = await Promise.allSettled([
      repo.submitApplication({ sellerId: "s5", eventId: "e3", boothId: "e3-F3", categoryId: "c-meal", form: foodForm("A") }),
      repo.submitApplication({ sellerId: "s6", eventId: "e3", boothId: "e3-F3", categoryId: "c-skewer", form: foodForm("B") }),
    ]);
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(1);
  });

  it("anon 역할은 테이블에 직접 쓸 수 없다 (RPC로만 변경)", async () => {
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query("set local role anon");
      await expect(c.query("update public.applications set status = 'APPROVED'")).rejects.toThrow(/permission denied/);
    } finally {
      await c.query("rollback");
      c.release();
    }
  });

  it("시연 모드를 끄면 로그인하지 않은 사용자는 승인할 수 없다", async () => {
    await repo.reset();
    await pool.query("update public.app_config set demo_mode = false");
    try {
      await expect(repo.approveApplication("a3")).rejects.toThrow(/운영자 권한/);
      await expect(
        repo.submitApplication({ sellerId: "s5", eventId: "e1", boothId: "e1-F3", categoryId: "c-dessert", form: foodForm("x") }),
      ).rejects.toThrow(/본인 계정/);
      // JWT app_metadata.role = admin 이면 승인 가능
      const admin = new SupabaseRepository(
        createPgSupabaseShim(pool, { role: "authenticated", app_metadata: { role: "admin" } }),
      );
      await expect(admin.approveApplication("a3")).resolves.toBeUndefined();
    } finally {
      await pool.query("update public.app_config set demo_mode = true");
    }
  });

  describe("로그인 운영 모드 (demo_mode = false)", () => {
    const UID = {
      incheon: "00000000-0000-4000-8000-000000000001",
      hq: "00000000-0000-4000-8000-000000000002",
      newSeller: "00000000-0000-4000-8000-000000000003",
    };
    const as = (sub: string) => new SupabaseRepository(createPgSupabaseShim(pool, { role: "authenticated", sub }));
    beforeEach(async () => {
      await repo.reset();
      await pool.query("update public.admins set user_id = $1 where id = 'm-incheon'", [UID.incheon]);
      await pool.query("update public.admins set user_id = $1 where id = 'hq'", [UID.hq]);
      await pool.query("update public.app_config set demo_mode = false");
    });
    afterEach(async () => {
      await pool.query("update public.app_config set demo_mode = true");
    });
    const appId = async (eventId: string, sellerId: string) =>
      (await repo.getSnapshot()).applications.find((a) => a.eventId === eventId && a.sellerId === sellerId)!.id;

    it("지역 담당자는 담당 지역 행사만 처리한다", async () => {
      const incheon = as(UID.incheon);
      await expect(incheon.approveApplication(await appId("e1", "s9"))).resolves.toBeUndefined(); // 인천 월미도
      await expect(incheon.approveApplication(await appId("e4", "s22"))).rejects.toThrow(/담당 지역\(인천\) 행사만/); // 서울숲
      await expect(incheon.cancelEvent("e4", "x")).rejects.toThrow(/담당 지역/);
      const db = await repo.getSnapshot();
      await expect(incheon.saveEvent({ ...getEvent(db, "e4")!, name: "바꿈" }, db.booths.filter((b) => b.eventId === "e4"))).rejects.toThrow(
        /담당 지역/,
      );
      const notice = { id: "n-t", title: "t", body: "b", audience: "ALL" as const, pinned: false, urgent: false, createdAt: new Date().toISOString() };
      await expect(incheon.saveNotice({ ...notice, scope: "ALL" })).rejects.toThrow(/전체 공지는 본사만/);
      await expect(incheon.saveNotice({ ...notice, scope: "REGION", region: "서울" })).rejects.toThrow(/담당 지역\(인천\) 공지만/);
      await expect(incheon.saveNotice({ ...notice, scope: "REGION", region: "인천" })).resolves.toBeUndefined();
      await expect(incheon.deleteNotice("n1")).rejects.toThrow(/전체 공지는 본사만/);
      await expect(incheon.addPenalty("s9", "RESTRICT", "x")).rejects.toThrow(/본사만/);
      await expect(incheon.addPenalty("s9", "WARNING", "지각")).resolves.toBeTruthy();
      // 본사는 전부
      const hq = as(UID.hq);
      await expect(hq.approveApplication(await appId("e4", "s22"))).resolves.toBeUndefined();
      await expect(hq.addPenalty("s9", "RESTRICT", "x")).resolves.toBeTruthy();
    });

    it("셀러 업종 변경은 운영자만, 지역 운영자는 담당 셀러만", async () => {
      await expect(repo.setSellerCategory("s3", "c-meal")).rejects.toThrow(/운영자/); // 로그인 안 함
      await expect(as(UID.incheon).setSellerCategory("s20", "c-meal")).rejects.toThrow(/담당 지역\(인천\) 셀러만/); // 서울 셀러
      await expect(as(UID.incheon).setSellerCategory("s3", "c-meal")).resolves.toBeUndefined(); // 인천 셀러
      await expect(as(UID.hq).setSellerCategory("s20", "c-kids")).resolves.toBeUndefined();
      const { rows } = await pool.query("select id, default_category_id from public.sellers where id in ('s3', 's20') order by id");
      expect(rows).toEqual([{ id: "s20", default_category_id: "c-kids" }, { id: "s3", default_category_id: "c-meal" }]);
    });

    it("불참 알리기·내 정보 수정은 셀러 본인만", async () => {
      const { rows } = await pool.query("select id from public.applications where event_id = 'e1' and seller_id = 's1'");
      await expect(repo.requestWithdraw(rows[0].id, "s1", "사정")).rejects.toThrow(/본인 신청만/);
      await expect(
        as(UID.incheon).updateSellerProfile("s1", { ownerName: "a", businessName: "b", phone: "01012345678" }),
      ).rejects.toThrow(/본인 정보만/);
    });

    it("개최 문의는 담당 지역 운영자만 처리하고, 처리자 이름은 서버가 정한다", async () => {
      await expect(as(UID.incheon).updateHostInquiry("q1", "CONTACTED", "x", "본사 관리자")).rejects.toThrow(/담당 지역\(인천\) 문의만/); // 경기
      await expect(as(UID.incheon).updateHostInquiry("q3", "CONTACTED", "통화함", "아무개")).resolves.toBeUndefined(); // 인천
      const { rows } = await pool.query("select status, handled_by from public.host_inquiries where id = 'q3'");
      expect(rows[0]).toEqual({ status: "CONTACTED", handled_by: "인천 운영자" });
      await expect(repo.updateHostInquiry("q1", "CONTACTED", "x", "본사 관리자")).rejects.toThrow(/운영자/); // 로그인 안 함
    });

    it("셀러 가입은 로그인한 사용자에 연결되고, 그 사용자만 본인 셀러로 신청한다", async () => {
      const input = {
        ownerName: "강가입", businessName: "새벽 붕어빵", businessNumber: "2208112345", phone: "01055556666",
        defaultCategoryId: "c-dessert", agreed: true,
      };
      await expect(repo.registerSeller(input)).rejects.toThrow(/로그인 후 가입/);
      const me = as(UID.newSeller);
      const id = await me.registerSeller(input);
      await expect(me.registerSeller({ ...input, businessNumber: "2208199999" })).rejects.toThrow(/이미 셀러로 가입된 계정/);
      const { rows } = await pool.query("select user_id from public.sellers where id = $1", [id]);
      expect(rows[0].user_id).toBe(UID.newSeller);
      const apply = { sellerId: id, eventId: "e1", boothId: "e1-F3", categoryId: "c-dessert", form: foodForm("새벽 붕어빵") };
      await expect(as(UID.incheon).submitApplication(apply)).rejects.toThrow(/본인 계정/);
      await expect(me.submitApplication(apply)).resolves.toMatchObject({ status: "PENDING" });
      await expect(me.whoami()).resolves.toEqual({ sellerId: id, adminId: null });
      await expect(as(UID.incheon).whoami()).resolves.toEqual({ sellerId: null, adminId: "m-incheon" });
    });
  });
});

