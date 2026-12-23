"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorList, Field, inputCls, Loading, PageHeader, errorText } from "@/components/ui";
import { loginRequired, sendLoginCode, signOut, useAuth, verifyLoginCode } from "@/lib/auth";
import { useDb } from "@/lib/hooks/use-db";
import { enterAsAdmin } from "@/lib/hooks/use-session";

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

/** 시연 모드: 운영자 로그인 (실제 운영에서는 이메일 인증번호 로그인으로 바뀜) */
function DemoEntry() {
  const db = useDb();
  const router = useRouter();
  if (!db) return <Loading />;
  const go = (id: string) => {
    enterAsAdmin(id);
    router.push("/admin");
  };
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="운영자 로그인" desc="마켓메이트 운영팀 전용입니다. 셀러는 로그인 없이 셀러 가입으로 시작해요." />
      <Card>
        <p className="text-sm text-slate-600">들어갈 운영자 계정을 고르세요.</p>
        <div className="mt-3 space-y-2">
          {db.admins.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => go(a.id)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-slate-900"
            >
              <span>
                <span className="block font-bold">{a.role === "HQ" ? `본사 운영자 ${a.name}` : `${a.regions.join("·")} 지역 담당 ${a.name}`}</span>
                <span className="block text-xs text-slate-500">{a.role === "HQ" ? "모든 지역 행사·셀러 관리" : `${a.regions.join("·")} 행사만 관리`}</span>
              </span>
              <span className="text-slate-400">→</span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-400">※ 시연 사이트라 비밀번호 없이 들어갑니다. 실제 운영에서는 운영자 이메일 인증번호로 로그인합니다.</p>
      </Card>
      <p className="mt-4 text-center text-sm text-slate-500">
        셀러이신가요?{" "}
        <Link href="/signup" className="font-semibold text-orange-700 underline">
          셀러 가입
        </Link>
      </p>
    </div>
  );
}
