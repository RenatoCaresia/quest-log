import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DarNota } from "./DarNota";

vi.mock("@/lib/backlog/acoes", () => ({ darNotaAoItem: vi.fn() }));

function grupo() {
  return within(screen.getByRole("group", { name: "Sua nota" }));
}

// Critérios em docs/features/ql-04-backlog.feature (regra da nota).
describe("DarNota", () => {
  it("darNota_SemNota_DezOpcoesDeMeiaACincoEstrelasNenhumaMarcada", () => {
    // Act
    render(<DarNota idNaFonte="igdb-1" nota={null} dar={vi.fn()} />);

    // Assert: de meia em meia, e sem uma opção "sem nota"
    const opcoes = grupo().getAllByRole("radio");
    expect(opcoes.map((opcao) => opcao.closest("label")?.textContent)).toEqual([
      "meia estrela",
      "1 estrela",
      "1 estrela e meia",
      "2 estrelas",
      "2 estrelas e meia",
      "3 estrelas",
      "3 estrelas e meia",
      "4 estrelas",
      "4 estrelas e meia",
      "5 estrelas",
    ]);
    expect(opcoes.filter((opcao) => (opcao as HTMLInputElement).checked)).toHaveLength(0);
  });

  it("darNota_Com9_QuatroEstrelasEMeiaMarcada", () => {
    // Act
    render(<DarNota idNaFonte="igdb-1" nota={9} dar={vi.fn()} />);

    // Assert
    expect(grupo().getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
  });

  it("darNota_TrocaDe3Para4Estrelas_GravaANota8", async () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({});
    render(<DarNota idNaFonte="igdb-1" nota={6} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "4 estrelas" }));

    // Assert
    expect(dar).toHaveBeenCalledWith("igdb-1", 8);
  });

  it("darNota_ServidorNaoGravou_Avisa", async () => {
    // Arrange
    const dar = vi.fn().mockResolvedValue({ erro: "Não deu para salvar a nota agora. Tente de novo." });
    render(<DarNota idNaFonte="igdb-1" nota={null} dar={dar} />);

    // Act
    await userEvent.click(grupo().getByRole("radio", { name: "meia estrela" }));

    // Assert
    expect(await screen.findByText("Não deu para salvar a nota agora. Tente de novo.")).toBeInTheDocument();
  });
});
