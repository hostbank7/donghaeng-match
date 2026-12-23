"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, Loading } from "@/components/ui";
import { loginRequired, useAuth } from "@/lib/auth";
import { useDb } from "@/lib/hooks/use-db";
import { useViewer } from "@/lib/hooks/use-viewer";

/** 셀러 화면인데 셀러가 아닐 때 (가입 안내, 로그인 모드: 로그인/가입) */
export function NeedSeller() {
  const auth = useAuth();
  const router = useRouter();
  if (!auth.ready) return <Loading />;
  if (!loginRequired)
    return (
      <Card className="mx-auto max-w-md py-10 text-center">
        <p className="text-3xl">🙋</p>
        <p className="mt-1 font-semibold">셀러 전용 화면이에요.</p>
        <p className="mt-1 text-sm text-slate-500">가입한 셀러는 로그인하고, 처음이면 셀러 가입으로 시작해요.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/login" className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            로그인
          </Link>
          <Link href="/signup" className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700">
            셀러 가입
          </Link>
          <Link href="/guide" className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            입점 안내
          </Link>
        </div>
        <button type="button" className="mt-3 text-xs text-slate-500 underline" onClick={() => router.push("/")}>
          행사 보러 가기
        </button>
      </Card>
    );
  return (
    <Card className="mx-auto max-w-md py-10 text-center">
      <p className="font-semibold">{auth.email ? "셀러 가입을 마무리해 주세요." : "로그인이 필요합니다."}</p>
      <p className="mt-1 text-sm text-slate-500">
        {auth.email ? `${auth.email} 계정에 연결된 셀러 정보가 없습니다.` : "이메일로 받은 인증번호로 간단히 로그인할 수 있어요."}
      </p>
      <div className="mt-4 flex justify-center gap-2">
        <Link
          href={auth.email ? "/signup" : "/login"}
          className="inline-block rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
        >
          {auth.email ? "셀러 가입하기" : "로그인"}
        </Link>
        {!auth.email && (
          <Link href="/signup" className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            셀러 가입
          </Link>
        )}
      </div>
    </Card>
  );
}

/** 운영자 화면 보호: 운영자가 아니면 막음 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const db = useDb();
  const viewer = useViewer(db);
  if (!loginRequired) {
    if (viewer.kind === "admin") return <>{children}</>;
    return (
      <Card className="mx-auto max-w-md py-10 text-center">
        <p className="text-3xl">🛠</p>
        <p className="mt-1 font-semibold">운영자 전용 화면이에요.</p>
        <p className="mt-1 text-sm text-slate-500">운영자 로그인 후 이용할 수 있어요.</p>
        <Link href="/login?as=admin" className="mt-4 inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
          운영자 로그인
        </Link>
        <p className="mt-3">
          <Link href="/" className="text-xs text-slate-500 underline">
            행사 보러 가기
          </Link>
        </p>
      </Card>
    );
  }
  if (!auth.ready) return <Loading />;
  if (auth.email && viewer.kind === "admin") return <>{children}</>;
  return (
    <Card className="mx-auto max-w-md py-10 text-center">
      <p className="font-semibold">운영자 로그인이 필요합니다.</p>
      <p className="mt-1 text-sm text-slate-500">
        {auth.email ? `${auth.email} 계정은 운영자로 등록되어 있지 않습니다. 본사에 등록을 요청해 주세요.` : "운영자 이메일로 로그인해 주세요."}
      </p>
      {!auth.email && (
        <Link href="/login" className="mt-4 inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">
          로그인
        </Link>
      )}
    </Card>
  );
}
