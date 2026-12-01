import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Dois grupos de teste:
// - "regras": as regras do jogo (src/domain), em Node puro, que é mais rápido.
// - "componentes": os componentes React (.tsx), no jsdom, um navegador simulado.
export default defineConfig({
  plugins: [react()],
  // O Vite já entende os atalhos do tsconfig (como "@/..."), sem plugin extra.
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "regras",
          include: ["src/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          name: "componentes",
          include: ["src/**/*.test.tsx"],
          environment: "jsdom",
          setupFiles: ["./vitest.setup.ts"],
        },
      },
    ],
  },
});
