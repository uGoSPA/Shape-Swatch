import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "core/src/**/*.test.ts",
      "vanilla/src/**/*.test.ts",
      "preact/src/**/*.test.ts",
      "preact/src/**/*.test.tsx",
    ],
  },
});
