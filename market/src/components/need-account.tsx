"use client";

import Link from "next/link";
import { Card, Loading } from "@/components/ui";
import { loginRequired, useAuth } from "@/lib/auth";
import { useSession } from "@/lib/hooks/use-session";

/** 셀러 계정이 없을 때 (로그인 모드: 로그인/가입 안내, 시연 모드: 계정 선택 안내) */
export function NeedSeller() {
  const auth = useAuth();
  if (!auth.ready) return <Loading />;
  if (!loginRequired)
    return (
      <Card className="py-10 text-center text-sm text-slate-600">
        오른쪽 위에서 셀러 계정을 고르거나{" "}
        <Link href="/signup" className="font-semibold text-orange-700 underline">
          새 셀러로 가입
        </Link>
        해 주세요.
      </Card>
    );
  return (
    <Card className="py-10 text-center">
      <p className="font-semibold">{auth.email ? "셀러 가입을 마무리해 주세요." : "로그인이 필요합니다."}</p>
      <p className="mt-1 text-sm text-slate-500">
        {auth.email ? `${auth.email} 계정에 연결된 셀러 정보가 없습니다.` : "이메일로 받은 인증번호로 간단히 로그인할 수 있어요."}
      </p>
      <Link
        href={auth.email ? "/signup" : "/login"}
        className="mt-4 inline-block rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
      >
        {auth.email ? "셀러 가입하기" : "로그인"}
      </Link>
    </Card>
  );
}

/** 운영자 화면 보호 (로그인 모드에서 운영자 계정이 아니면 막음) */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const [session] = useSession();
  if (!loginRequired) return <>{children}</>;
  if (!auth.ready) return <Loading />;
  if (auth.email && session.adminId) return <>{children}</>;
  return (
    <Card className="py-10 text-center">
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
