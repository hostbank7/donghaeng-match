"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorList, Field, inputCls, Loading, PageHeader, errorText } from "@/components/ui";
import { loginRequired, sendLoginCode, signOut, useAuth, verifyLoginCode } from "@/lib/auth";

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  if (!loginRequired)
    return (
      <Card className="mx-auto max-w-md py-10 text-center text-sm text-slate-600">
        <p className="font-semibold text-slate-900">지금은 시연 모드입니다.</p>
        <p className="mt-1">로그인 없이 오른쪽 위에서 셀러·운영자 계정을 골라 둘러볼 수 있어요.</p>
        <Link href="/signup" className="mt-4 inline-block font-semibold text-orange-700 underline">
          새 셀러로 가입해 보기
        </Link>
      </Card>
    );
  if (!auth.ready) return <Loading />;
  if (auth.email)
    return (
      <Card className="mx-auto max-w-md py-10 text-center">
        <p className="font-semibold">{auth.email}로 로그인되어 있습니다.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white">
            행사 보러 가기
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
                router.push(me.adminId ? "/admin" : me.sellerId ? "/" : "/signup");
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
