import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reportsDirectory: "coverage",
      include: [
        "src/lib/leads.ts",
        "src/lib/cms.ts",
        "src/lib/utils.ts",
        "src/hooks/use-toast.ts",
      ],
    },
  },
});
