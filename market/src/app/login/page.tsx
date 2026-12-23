"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorList, Field, inputCls, Loading, PageHeader, errorText } from "@/components/ui";
import { loginRequired, sendLoginCode, signOut, useAuth, verifyLoginCode } from "@/lib/auth";
import { useDb } from "@/lib/hooks/use-db";
import { DEMO_SELLER_ID, enterAsAdmin, enterAsSeller } from "@/lib/hooks/use-session";

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  if (!loginRequired) return <DemoEntry />;
  if (!auth.ready) return <Loading />;
  if (auth.email)
    return (
      <Card className="mx-auto max-w-md py-10 text-center">
        <p className="font-semibold">{auth.email}로 로그인되어 있습니다.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/me" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white">
            내 홈으로
          </Link>
          <Button variant="secondary" onClick={() => signOut()}>
            로그아웃
          </Button>
        </div>
      </Card>
    );

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErrors([]);
    try {
      await fn();
    } catch (err) {
      setErrors([errorText(err)]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="로그인" desc="비밀번호 없이, 이메일로 받은 6자리 인증번호로 로그인합니다. 처음이면 로그인 후 셀러 가입으로 이어집니다." />
      <Card>
        {!sent ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErrors(["이메일 주소를 확인해 주세요."]);
              run(async () => {
                await sendLoginCode(email);
                setSent(true);
              });
            }}
          >
            <Field label="이메일">
              <input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <ErrorList errors={errors} />
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "보내는 중…" : "인증번호 받기"}
            </Button>
          </form>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const me = await verifyLoginCode(email, code);
                router.push(me.adminId ? "/admin" : me.sellerId ? "/me" : "/signup");
              });
            }}
          >
            <p className="text-sm text-slate-600">
              <b>{email}</b>로 인증번호를 보냈습니다. 메일함(스팸함 포함)을 확인해 주세요.
            </p>
            <Field label="인증번호 6자리">
              <input
                className={`${inputCls} text-center text-lg tracking-[0.4em]`}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </Field>
            <ErrorList errors={errors} />
            <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
              {busy ? "확인 중…" : "로그인"}
            </Button>
            <button type="button" className="w-full text-center text-xs text-slate-500 underline" onClick={() => setSent(false)}>
              이메일 다시 입력
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}

/** 시연 모드: 로그인 대신 체험 계정으로 들어가기 */
function DemoEntry() {
  const db = useDb();
  const router = useRouter();
  if (!db) return <Loading />;
  const demoSeller = db.sellers.find((s) => s.id === DEMO_SELLER_ID);
  const regional = db.admins.filter((a) => a.role === "REGION");
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="체험하기" desc="시연 사이트라 로그인 없이 셀러나 운영자 화면을 직접 써 볼 수 있어요. 실제 운영에서는 이메일 인증번호로 로그인합니다." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col">
          <p className="text-3xl">🙋</p>
          <h2 className="mt-1 text-lg font-extrabold">셀러로 체험</h2>
          <p className="mt-1 flex-1 text-sm text-slate-600">
            &lsquo;{demoSeller?.businessName ?? "샘플 셀러"}&rsquo; 계정으로 행사 신청, 내 서류, 알림을 써 봅니다.
          </p>
          <Button
            className="mt-4 w-full"
            onClick={() => {
              enterAsSeller();
              router.push("/me");
            }}
          >
            셀러로 들어가기
          </Button>
          <Link href="/signup" className="mt-2 text-center text-xs font-semibold text-orange-700 underline">
            새 셀러로 가입해 보기
          </Link>
          <details className="mt-3 text-xs text-slate-500">
            <summary className="cursor-pointer text-center">다른 샘플 셀러로 체험 (시연 시나리오용)</summary>
            <label className="sr-only" htmlFor="demo-seller">샘플 셀러</label>
            <select
              id="demo-seller"
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                enterAsSeller(e.target.value);
                router.push("/me");
              }}
            >
              <option value="">셀러를 고르세요</option>
              {db.sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.businessName}
                </option>
              ))}
            </select>
          </details>
        </Card>
        <div id="admin" className="scroll-mt-32">
        <Card className="flex h-full flex-col">
          <p className="text-3xl">🛠</p>
          <h2 className="mt-1 text-lg font-extrabold">운영자로 체험</h2>
          <p className="mt-1 flex-1 text-sm text-slate-600">본사 운영자로 신청 승인, 행사·도면, 현장 운영, 공지·문자 발송을 써 봅니다.</p>
          <button
            type="button"
            className="mt-4 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            onClick={() => {
              enterAsAdmin();
              router.push("/admin");
            }}
          >
            운영자로 들어가기
          </button>
          {regional.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-500">
              지역 담당으로:
              {regional.map((a) => (
                <button
                  key={a.id}
                  className="font-semibold text-slate-700 underline"
                  onClick={() => {
                    enterAsAdmin(a.id);
                    router.push("/admin");
                  }}
                >
                  {a.regions.join("·")}
                </button>
              ))}
            </div>
          )}
        </Card>
        </div>
      </div>
    </div>
  );
}
