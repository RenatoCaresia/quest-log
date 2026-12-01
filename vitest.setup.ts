// Roda antes de cada arquivo de teste de componente.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Desmonta o que cada teste desenhou, para um teste não enxergar o que o outro deixou na tela.
afterEach(() => {
  cleanup();
});
