import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // O que o Playwright gera ao rodar os testes de ponta a ponta (fora do git também).
    "playwright-report/**",
    "test-results/**",
    // O que o Stryker gera (npm run test:mutacao).
    ".stryker-tmp/**",
    "reports/**",
  ]),
]);

export default eslintConfig;
