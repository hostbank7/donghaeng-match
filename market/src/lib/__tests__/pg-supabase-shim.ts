/**
 * 테스트 전용: supabase-js 클라이언트 중 SupabaseRepository가 쓰는 부분
 * (from().select().order().range(), rpc())을 실제 PostgreSQL 위에서 흉내 냅니다.
 * PostgREST처럼 매 요청을 `anon` 역할 + JWT claims로 실행하므로 권한·RLS·DB 함수를 그대로 검증합니다.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import pg from "pg";

// PostgREST와 같은 표현으로: date는 문자열, timestamptz는 ISO 문자열, float8은 숫자
pg.types.setTypeParser(1082, (v: string) => v);
// PostgREST처럼 마이크로초까지 유지 (같은 밀리초에 쌓인 이력의 순서가 흔들리지 않도록)
pg.types.setTypeParser(1184, (v: string) => v.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00"));
pg.types.setTypeParser(701, (v: string) => Number(v));

type Result<T> = { data: T | null; error: { message: string; code?: string } | null };

const ident = (s: string) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`bad identifier ${s}`);
  return `"${s}"`;
};

export function createPgSupabaseShim(pool: pg.Pool, claims: Record<string, unknown> = { role: "anon" }) {
  async function asAnon<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
      await c.query(claims.role === "authenticated" ? "set local role authenticated" : "set local role anon");
      const out = await fn(c);
      await c.query("commit");
      return out;
    } catch (e) {
      await c.query("rollback").catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }
  const toError = (e: unknown) => {
    const err = e as { message: string; code?: string };
    return { message: err.message, code: err.code };
  };

  function from(table: string) {
    const orders: string[] = [];
    let range: [number, number] | null = null;
    const builder = {
      select: () => builder,
      order(col: string, o?: { ascending?: boolean }) {
        orders.push(`${ident(col)} ${o?.ascending === false ? "desc" : "asc"}`);
        return builder;
      },
      range(a: number, b: number) {
        range = [a, b];
        return builder;
      },
      then<R>(resolve: (r: Result<unknown[]>) => R, reject?: (e: unknown) => R) {
        const sql =
          `select * from public.${ident(table)}` +
          (orders.length ? ` order by ${orders.join(", ")}` : "") +
          (range ? ` limit ${range[1] - range[0] + 1} offset ${range[0]}` : "");
        return asAnon((c) => c.query(sql))
          .then((r) => ({ data: r.rows, error: null }), (e) => ({ data: null, error: toError(e) }))
          .then(resolve, reject);
      },
    };
    return builder;
  }

  async function rpc(fn: string, args: Record<string, unknown>): Promise<Result<unknown>> {
    const names = Object.keys(args);
    const values = names.map((n) => {
      const v = args[n];
      // PostgREST처럼: 객체·객체 배열은 JSON(jsonb 인자), 문자열 배열은 Postgres 배열(text[] 인자)
      const isJson = v !== null && typeof v === "object" && (!Array.isArray(v) || v.some((x) => typeof x === "object"));
      return isJson ? JSON.stringify(v) : v;
    });
    const sql = `select * from public.${ident(fn)}(${names.map((n, i) => `${ident(n)} => $${i + 1}`).join(", ")})`;
    try {
      const r = await asAnon((c) => c.query(sql, values));
      // 스칼라 반환(int, text[] 등)은 값 그대로, void(oid 2278)는 null — PostgREST와 같게
      const scalar = r.fields.length === 1 && r.fields[0].name === fn;
      if (scalar) return { data: r.fields[0].dataTypeID === 2278 ? null : (r.rows[0]?.[fn] ?? null), error: null };
      return { data: r.rows[0] ?? null, error: null };
    } catch (e) {
      return { data: null, error: toError(e) };
    }
  }

  return { from, rpc } as unknown as SupabaseClient;
}
