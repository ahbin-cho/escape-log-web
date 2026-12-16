import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig 의 "@/*" 와 같게(라우트 파일도 테스트에서 불러올 수 있도록)
  resolve: { alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("./", import.meta.url)) }] },
  test: {
    include: ["lib/**/*.test.ts"],
    environment: "node",
  },
});
