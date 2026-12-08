import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { RespostaDaMudanca } from "@/lib/backlog/acoes";
import type { Midia } from "@/lib/busca/resultado";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { Concluir } from "./Concluir";

vi.mock("@/lib/backlog/acoes", () => ({ mudarStatusDoItem: vi.fn() }));

const ID = "tmdb-serie-95396";

function desenhar(midia: Midia = "serie", titulo = "Ruptura", resposta: RespostaDaMudanca = {}) {
  const concluir = vi.fn().mockResolvedValue(resposta);
  render(
    <AvisoDeXpDaPagina>
      <Concluir item={{ id: ID, midia, titulo }} concluir={concluir} />
    </AvisoDeXpDaPagina>,
  );
  return { concluir };
}

// Critérios em docs/features/ql-10-progresso.feature ("concluir pela ficha pede confirmação").
describe("Concluir", () => {
  it.each<[Midia, string, string, string]>([
    ["serie", "Ruptura", "Concluir série", "Concluir série · +1.500 XP"],
    ["livro", "Duna", "Concluir livro", "Concluir livro · +1.500 XP"],
    ["jogo", "Hollow Knight", "Concluir jogo", "Concluir jogo · +2.000 XP"],
    ["filme", "Duna: Parte 2", "Concluir filme", "Concluir filme · +500 XP"],
  ])("concluir_%s_PerguntaComOXpAntes", async (midia, titulo, botao, confirmar) => {
    // Arrange
    const { concluir } = desenhar(midia, titulo);

    // Act
    await userEvent.click(screen.getByRole("button", { name: botao }));

    // Assert: a pergunta aparece com o foco nela, e nada foi concluído ainda
    expect(screen.getByRole("heading", { name: `Concluir ${titulo}?` })).toHaveFocus();
    expect(screen.getByRole("button", { name: confirmar })).toBeInTheDocument();
    expect(concluir).not.toHaveBeenCalled();
  });

  it("concluir_Confirma_ConcluiEMostraOXp", async () => {
    // Arrange
    const { concluir } = desenhar("serie", "Ruptura", { xp: { antes: 71_500, depois: 73_000 } });
    await userEvent.click(screen.getByRole("button", { name: "Concluir série" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Concluir série · +1.500 XP" }));

    // Assert
    expect(concluir).toHaveBeenCalledWith(ID, "concluido");
    expect(await screen.findByText("+1.500 XP")).toBeInTheDocument();
  });

  it("concluir_Cancela_NaoConcluiEOFocoVoltaAoBotao", async () => {
    // Arrange
    const { concluir } = desenhar();
    await userEvent.click(screen.getByRole("button", { name: "Concluir série" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    // Assert
    expect(concluir).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Concluir Ruptura?" })).not.toBeInTheDocument();
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Concluir série" })).toHaveFocus());
  });

  it("concluir_OServidorRecusou_OAviso", async () => {
    // Arrange
    desenhar("serie", "Ruptura", { erro: "Não deu para mudar o status agora. Tente de novo." });
    await userEvent.click(screen.getByRole("button", { name: "Concluir série" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Concluir série · +1.500 XP" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para mudar o status agora. Tente de novo.");
  });
});
