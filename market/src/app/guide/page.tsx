"use client";

import Link from "next/link";
import { Card } from "@/components/ui";
import { OPS_CONTACT } from "@/lib/domain/notify";
import { NO_SHOW_RESTRICT_THRESHOLD, RESTRICT_DAYS, WARNING_RESTRICT_THRESHOLD } from "@/lib/domain/policy";
import { DOC_LABEL } from "@/lib/domain/rules";
import { useDb } from "@/lib/hooks/use-db";
import { useViewer } from "@/lib/hooks/use-viewer";

const STEPS = [
  { icon: "🙋", title: "셀러 가입", desc: "대표자·상호·사업자등록번호·휴대폰·주 업종만 입력하면 끝나요. 1분이면 됩니다." },
  { icon: "📁", title: "서류 올리기", desc: "내 서류에 사업자등록증 등을 한 번 올려 두면, 신청할 때마다 자동으로 첨부돼요." },
  { icon: "🗺", title: "행사 고르고 부스 신청", desc: "행사 배치도에서 빈 부스(초록)를 누르고 대표 메뉴를 적어 신청해요." },
  { icon: "✅", title: "운영팀 확인", desc: "운영팀이 확인 후 확정하거나, 사유와 함께 반려해요. 결과는 문자와 '알림'으로 알려 드려요." },
  { icon: "🎪", title: "행사 당일", desc: "확정 안내문(입차 시간·위치)을 확인하고, 도착하면 현장 담당자에게 체크인해요." },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "신청을 취소하고 싶어요.",
    a: "운영팀이 확인하기 전(승인 대기)에는 '내 신청'에서 바로 취소할 수 있어요. 확정된 뒤에는 운영팀에 연락해 주세요. 행사 직전 취소는 '당일 취소' 경고로 남을 수 있어요.",
  },
  {
    q: "비가 오면 어떻게 되나요?",
    a: "운영팀이 우천 연기나 행사 취소를 결정하면 긴급 공지와 문자로 바로 알려 드려요. 운영팀 사정으로 취소된 행사는 경고 기록이 남지 않아요.",
  },
  {
    q: "내 업종이 '마감'이라고 나와요.",
    a: "같은 업종이 너무 몰리지 않도록 행사마다 업종별 자리 수가 정해져 있어요. 다 차면 마감되는데, '자리 대기'를 걸어 두면 자리가 났을 때 순서대로 알려 드려요.",
  },
  {
    q: "다른 업종으로도 신청할 수 있나요?",
    a: "아니요. 가입할 때 고른 주 업종으로만 신청할 수 있어요. 실제로 판매하는 업종으로 자리를 나눠야 행사가 알차고 빈자리도 생기지 않아요. 업종이 바뀌었다면 운영팀에 문의해 주세요.",
  },
  {
    q: "같은 날 행사 두 곳에 신청할 수 있나요?",
    a: "아니요. 한 셀러는 하루에 한 행사만 참여할 수 있어요 (1인 1일 1행사). 이미 신청한 날짜의 다른 행사는 신청 버튼이 막혀요.",
  },
  {
    q: "신청이 반려됐어요.",
    a: "'내 신청'에서 반려 사유를 볼 수 있어요. 서류 문제라면 '내 서류'에서 새로 올린 뒤 다시 신청하면 돼요.",
  },
  {
    q: "참가비는 어떻게 내나요?",
    a: "참가비는 행사마다 다르고 행사 상세에 적혀 있어요. 이 사이트에서는 결제하지 않으며, 확정 후 안내에 따라 현장이나 계좌이체로 내요.",
  },
  {
    q: "어느 지역 행사가 있나요?",
    a: "지금은 서울·경기·인천 행사를 모집해요. 가입할 때 관심 지역을 골라 두면 그 지역에 새 행사가 열릴 때 알려 드려요.",
  },
];

export default function GuidePage() {
  const db = useDb();
  const viewer = useViewer(db);
  const isSeller = viewer.kind === "seller";
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 p-6 text-white sm:p-8">
        <p className="text-sm font-semibold opacity-90">처음 오신 셀러를 위한</p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">입점 안내</h1>
        <p className="mt-2 max-w-xl text-sm opacity-90">
          서울·경기·인천 프리마켓·푸드트럭 행사에 셀러로 참여하는 방법을 한 페이지에 모았어요.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {isSeller ? (
            <Link href="/" className="rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-orange-600 shadow">
              신청할 행사 찾기
            </Link>
          ) : (
            <Link href="/signup" className="rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-orange-600 shadow">
              🙋 셀러 가입하기
            </Link>
          )}
          <a href="#faq" className="rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold ring-1 ring-white/40">
            자주 묻는 질문 ↓
          </a>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-extrabold">신청은 이렇게 해요</h2>
        <ol className="grid gap-3 sm:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="flex items-center gap-2 text-sm font-extrabold">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-orange-600 text-xs text-white">{i + 1}</span>
                {s.icon} {s.title}
              </p>
              <p className="mt-2 text-sm text-slate-600">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-extrabold">필요한 서류</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <p className="font-bold">⛺ 일반 부스 (수공예·의류·디저트 등)</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              <li>✔ {DOC_LABEL.businessLicense}</li>
              <li>✔ {DOC_LABEL.insurance}</li>
            </ul>
          </Card>
          <Card>
            <p className="font-bold">🚚 푸드트럭</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              <li>✔ {DOC_LABEL.businessLicense}</li>
              <li>✔ {DOC_LABEL.insurance}</li>
              <li>✔ {DOC_LABEL.healthCert}</li>
              <li>✔ {DOC_LABEL.vehicleReg}</li>
            </ul>
          </Card>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          보건증·보험처럼 유효기간이 있는 서류는 <b>행사 마지막 날까지</b> 유효해야 신청할 수 있어요. 기간이 끝나 가면 미리 알려 드려요.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-extrabold">꼭 알아 두세요</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Rule icon="📅" title="하루에 한 행사만">같은 날짜에는 한 행사에만 신청할 수 있어요. 여러 지점이 같은 날 열려도 한 곳을 골라 주세요.</Rule>
          <Rule icon="🔢" title="업종별 자리 수">행사마다 같은 업종은 정해진 팀 수만 받아요. 다 차면 자동으로 마감되고, 자리 대기를 걸 수 있어요.</Rule>
          <Rule icon="⚠️" title="무단 불참은 경고 기록">
            연락 없이 불참하면 경고 기록이 남아요. 무단 불참 {NO_SHOW_RESTRICT_THRESHOLD}회 또는 경고 {WARNING_RESTRICT_THRESHOLD}회가 쌓이면 {RESTRICT_DAYS}일 동안 모든 지점 신청이 제한돼요.
          </Rule>
          <Rule icon="💳" title="결제는 사이트 밖에서">이 사이트에서는 결제하지 않아요. 참가비는 행사마다 다르며 확정 후 안내에 따라 내요.</Rule>
        </div>
      </section>

      <section id="faq" className="scroll-mt-32">
        <h2 className="mb-3 text-xl font-extrabold">자주 묻는 질문</h2>
        <div className="space-y-2">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-xl border border-slate-200 bg-white px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold">
                Q. {f.q}
                <span className="text-slate-400 transition group-open:rotate-180">▾</span>
              </summary>
              <p className="mt-2 text-sm text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-3 bg-slate-50">
        <p className="text-sm text-slate-700">
          더 궁금한 점은 <b>{OPS_CONTACT}</b>로 연락해 주세요.
          <span className="block text-xs text-slate-500">
            셀러가 아니라 행사를 열고 싶은 곳(지자체·상가·아파트·회사)이라면{" "}
            <Link href="/host" className="font-semibold text-orange-700 underline">
              행사 개최 문의
            </Link>
            를 남겨 주세요.
          </span>
        </p>
        {!isSeller && (
          <Link href="/signup" className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700">
            셀러 가입하기
          </Link>
        )}
      </Card>
    </div>
  );
}

function Rule({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="font-bold">
        {icon} {title}
      </p>
      <p className="mt-1 text-sm text-slate-600">{children}</p>
    </div>
  );
}
