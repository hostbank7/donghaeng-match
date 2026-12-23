"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Card, ErrorList, Field, inputCls, Loading, PageHeader, errorText } from "@/components/ui";
import { loginRequired, sendLoginCode, signOut, useAuth, verifyLoginCode } from "@/lib/auth";
import { useDb } from "@/lib/hooks/use-db";
import { enterAsAdmin, enterAsSeller } from "@/lib/hooks/use-session";
import { adminLabel } from "@/lib/domain/scope";
import { TEST_SELLER_ID } from "@/lib/data/seed";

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

/** 시연 모드: 셀러는 휴대폰 번호·사업자등록번호로, 운영자는 계정을 골라 들어감 (실제 운영에서는 이메일 인증번호) */
function DemoEntry() {
  return (
    <Suspense fallback={<Loading />}>
      <DemoEntryInner />
    </Suspense>
  );
}

function DemoEntryInner() {
  const db = useDb();
  const router = useRouter();
  const adminFirst = useSearchParams().get("as") === "admin";
  const [key, setKey] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  if (!db) return <Loading />;
  const goAdmin = (id: string) => {
    enterAsAdmin(id);
    router.push("/admin");
  };
  const sellerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const d = key.replace(/[^0-9]/g, "");
    if (d.length < 10) return setErrors(["휴대폰 번호 또는 사업자등록번호를 입력해 주세요."]);
    const s = db.sellers.find((x) => x.phone.replace(/[^0-9]/g, "") === d || x.businessNumber.replace(/[^0-9]/g, "") === d);
    if (!s) return setErrors(["가입된 셀러를 찾지 못했어요. 번호를 확인하거나 셀러 가입을 해 주세요."]);
    enterAsSeller(s.id);
    router.push("/me");
  };
  const sample = db.sellers.find((x) => x.id === TEST_SELLER_ID) ?? db.sellers[0];

  const sellerCard = (
    <Card>
      <h2 className="font-extrabold">🙋 셀러 로그인</h2>
      <form onSubmit={sellerLogin} className="mt-3 space-y-3">
        <Field label="휴대폰 번호 또는 사업자등록번호" hint="가입할 때 적은 번호로 들어와요.">
          <input className={inputCls} inputMode="numeric" autoComplete="tel" value={key} onChange={(e) => setKey(e.target.value)} placeholder="010-1234-5678" />
        </Field>
        <ErrorList errors={errors} />
        <Button type="submit" className="w-full">
          셀러로 들어가기
        </Button>
      </form>
      {sample && (
        <div className="mt-3 rounded-lg bg-orange-50 px-3 py-2 text-xs text-orange-900">
          <b>🧪 직접 해 보기용 테스트 셀러</b> — {sample.businessName} · 휴대폰 <b className="whitespace-nowrap">{sample.phone}</b>
          <button
            type="button"
            onClick={() => {
              enterAsSeller(sample.id);
              router.push("/me");
            }}
            className="ml-2 rounded border border-orange-300 bg-white px-2 py-0.5 font-semibold hover:bg-orange-100"
          >
            이 계정으로 들어가기
          </button>
        </div>
      )}
      <p className="mt-3 text-center text-sm text-slate-500">
        처음이신가요?{" "}
        <Link href="/signup" className="font-semibold text-orange-700 underline">
          셀러 가입
        </Link>
      </p>
    </Card>
  );

  const adminCard = (
    <Card>
      <h2 className="font-extrabold">🛠 운영자 로그인</h2>
      <p className="mt-1 text-sm text-slate-600">마켓메이트 운영팀 전용입니다. 들어갈 운영자 계정을 고르세요.</p>
      <div className="mt-3 space-y-2">
        {db.admins.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => goAdmin(a.id)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-slate-900"
          >
            <span>
              <span className="block font-bold">{adminLabel(a)}</span>
              <span className="block text-xs text-slate-500">{a.role === "HQ" ? "모든 지역 행사·셀러를 보고 관리" : `${a.regions.join("·")} 지역 행사·셀러만 보고 관리`}</span>
            </span>
            <span className="text-slate-400">→</span>
          </button>
        ))}
      </div>
    </Card>
  );

  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageHeader title={adminFirst ? "운영자 로그인" : "로그인"} />
      {adminFirst ? adminCard : sellerCard}
      {adminFirst ? (
        <p className="text-center text-sm text-slate-500">
          셀러이신가요?{" "}
          <Link href="/login" className="font-semibold text-orange-700 underline">
            셀러 로그인
          </Link>
        </p>
      ) : (
        <p className="text-center text-xs text-slate-400">
          <Link href="/login?as=admin" className="underline">
            운영자 로그인
          </Link>
        </p>
      )}
      <p className="text-center text-xs text-slate-400">※ 시연 사이트라 비밀번호 없이 들어갑니다. 실제 운영에서는 이메일 인증번호로 로그인합니다.</p>
    </div>
  );
}
