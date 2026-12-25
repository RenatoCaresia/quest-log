import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { ResumoDaObra } from "./ResumoDaObra";

vi.mock("./CadernoDaObra", () => ({
  useCaderno: () => ({ caderno: { escolha: "", repeticoes: [] }, fuso: "America/Sao_Paulo", hoje: "2026-12-25", versao: 0 }),
}));

const MATRIX: ItemDoBacklog = {
  id: "tmdb-filme-603", midia: "filme", titulo: "Matrix", tituloOriginal: null, ano: 1999, autoria: null, capa: null, status: "concluido",
  adicionadoEm: "2026-12-01T15:00:00Z", statusDesde: "2026-12-20T15:00:00Z", dataDoStatus: null, nota: null, favorito: false, progresso: null,
};

describe("ResumoDaObra", () => {
  it.each([
    ["em_andamento", "Onde assisto"],
    ["pausado", "Onde assisto"],
    ["concluido", "1 sessão · Onde assisti"],
    ["abandonado", "Onde assisti"],
  ] as const)("ondeViu_Filme%s_UsaOTempoCerto", (status, esperado) => {
    // Act
    render(<ResumoDaObra item={{ ...MATRIX, status }} />);

    // Assert
    expect(screen.getByText(esperado)).toBeVisible();
  });
});
