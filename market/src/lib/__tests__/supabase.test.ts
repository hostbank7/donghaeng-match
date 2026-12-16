/**
 * Supabase 저장소 통합 테스트 — 실제 PostgreSQL에 마이그레이션을 적용한 DB가 필요합니다.
 *   npm run test:db   (scripts/test-supabase.sh 가 DB를 만들고 이 테스트를 실행)
 * TEST_DATABASE_URL 이 없으면 건너뜁니다.
 */
import pg from "pg";
import { afterAll, describe, expect, it } from "vitest";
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

  it("동시에 같은 부스를 신청해도 한 명만 성공한다", async () => {
    await repo.reset();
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
});
