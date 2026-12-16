import type { NextConfig } from "next";

/**
 * STATIC_EXPORT=1 이면 정적 사이트(out/)로 내보냅니다 — GitHub Pages 등 서버 없는 호스팅용.
 * NEXT_PUBLIC_BASE_PATH 로 하위 경로(예: /donghaeng-match/marketmate)를 지정합니다.
 * 정적 내보내기는 Cache Components를 지원하지 않아 그때만 끕니다.
 */
const isStaticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? { output: "export", trailingSlash: true, basePath, images: { unoptimized: true } }
    : { cacheComponents: true, partialPrefetching: true }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
