import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: { NEXT_PUBLIC_DEMO_TODAY: "2026-12-16" },
  },
});
