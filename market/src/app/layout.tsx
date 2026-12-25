import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { SiteFooter } from "@/components/site-footer";
import { ToastProvider } from "@/components/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "마켓메이트 — 프리마켓·푸드트럭 입점 신청",
  description: "여러 지역 프리마켓·푸드트럭 행사의 입점 신청과 부스 배정을 한 곳에서",
  // 하위 경로(GitHub Pages 등)에 올려도 매니페스트를 찾도록 basePath를 붙임
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/manifest.webmanifest`,
  appleWebApp: { capable: true, title: "마켓메이트", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ea580c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <ToastProvider>
          <Suspense fallback={<div className="h-[92px] border-b border-slate-200 bg-white print:hidden" />}>
            <AppHeader />
          </Suspense>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 print:max-w-none print:p-0">{children}</main>
          <SiteFooter />
        </ToastProvider>
      </body>
    </html>
  );
}
