import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DiaDoHistorico, LinhaDoHistorico } from "@/lib/perfil/historico";
import { AtividadeRecente } from "./AtividadeRecente";

// docs/features/ql-13-perfil.feature, fatia 8: "A atividade recente" e "O banco não respondeu".
const nivel = (n: number): LinhaDoHistorico => ({ chave: `nivel:${n}`, tipo: "nivel", nivel: n, dia: "2026-12-22", em: null, titulo: `Nível ${n}`, detalhe: "Subiu de nível · Aprendiz" });
const dia = (linhas: LinhaDoHistorico[], nome = "Hoje"): DiaDoHistorico => ({ dia: nome, nome, linhas });

describe("AtividadeRecente", () => {
  it.each([
    [6, 6, false],
    [7, 7, false],
    [8, 7, true],
  ])("atividadeRecente_Com%iLinhas_Mostra%i", (linhas, visiveis, temMais) => {
    // Act
    render(<AtividadeRecente historico={[dia(Array.from({ length: linhas }, (_, i) => nivel(i + 2)))]} />);

    // Assert
    expect(within(screen.getByRole("region", { name: "Atividade recente" })).getAllByRole("listitem")).toHaveLength(visiveis);
    expect(screen.queryAllByRole("link", { name: "Histórico completo" })).toHaveLength(temMais ? 1 : 0);
  });

  it("atividadeRecente_UmaObraComNota_AbreAFichaELeANota", () => {
    // Arrange
    const obra: LinhaDoHistorico = { chave: "obra:tmdb/1", tipo: "obra", obra: { id: "tmdb/1", midia: "filme", capa: null }, nota: 9, dia: "2026-12-22", em: null, titulo: "Farol de Sal", detalhe: "Assistiu ao filme" };

    // Act
    render(<AtividadeRecente historico={[dia([obra, nivel(2)])]} />);

    // Assert
    expect(screen.getByRole("heading", { level: 3, name: "Hoje" })).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName(/^Farol de Sal Assistiu ao filme\s?, nota 4,5$/);
    expect(link).toHaveAttribute("href", "/backlog/tmdb%2F1?de=perfil");
  });

  it("atividadeRecente_OBancoNaoRespondeu_OTituloComOAviso", () => {
    // Act
    render(<AtividadeRecente historico={null} />);

    // Assert
    expect(within(screen.getByRole("region", { name: "Atividade recente" })).getByRole("alert")).toHaveTextContent("Não deu para abrir a sua atividade agora.");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
