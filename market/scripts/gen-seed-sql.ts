/**
 * src/lib/data/seed.ts 의 샘플 데이터로 supabase/seed.sql 을 만듭니다.
 *   npm run db:seed-sql
 * (샘플 데이터를 고치면 다시 실행해 두 저장소의 초기 상태를 맞춥니다)
 */
import { writeFileSync } from "node:fs";
import { createSeedDatabase } from "../src/lib/data/seed";

const TAG = "$seed$";
const db = createSeedDatabase();
const json = JSON.stringify(db, null, 2);
const inquiries = JSON.stringify({ inquiries: db.inquiries }, null, 2);
const extras = JSON.stringify(
  {
    events: db.events
      .filter((e) => e.fieldContact || e.payAccount)
      .map((e) => ({ id: e.id, fieldContact: e.fieldContact, payAccount: e.payAccount })),
    applications: db.applications
      .filter((a) => a.withdrawRequestedAt || a.payStatus)
      .map((a) => ({
        id: a.id,
        withdrawReason: a.withdrawReason,
        withdrawRequestedAt: a.withdrawRequestedAt,
        payStatus: a.payStatus,
        payDepositor: a.payDepositor,
        payReportedAt: a.payReportedAt,
        payConfirmedAt: a.payConfirmedAt,
      })),
  },
  null,
  2,
);
if (json.includes(TAG)) throw new Error("seed JSON에 구분자가 들어 있습니다");
const sql = [
  "-- 자동 생성 파일입니다. 직접 고치지 말고 `npm run db:seed-sql` 로 다시 만드세요.",
  "-- 원본: src/lib/data/seed.ts",
  `select public.reset_demo_data(${TAG}${json}${TAG}::jsonb);`,
  `select public.reset_demo_inquiries(${TAG}${inquiries}${TAG}::jsonb);`,
  `select public.reset_demo_seller_extras(${TAG}${extras}${TAG}::jsonb);`,
  "",
].join("\n");
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);
console.log("supabase/seed.sql 생성 완료");
