import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import { MudarStatus } from "./MudarStatus";

vi.mock("@/lib/backlog/acoes", () => ({ mudarStatusDoItem: vi.fn() }));

function desenhar(status: StatusDoItem, resposta: { erro?: string } = {}, nota: number | null = null) {
  const mudar = vi.fn().mockResolvedValue(resposta);
  render(<MudarStatus item={{ id: "ol-OL893415W", status, midia: "livro", nota }} mudar={mudar} />);
  return { mudar };
}

async function abrirALista() {
  await userEvent.click(screen.getByRole("button", { name: "Mudar status" }));
  return within(screen.getByRole("list", { name: "Mudar para" }));
}

// Critérios em docs/features/ql-04-backlog.feature ("Mudar o status na página do item").
describe("MudarStatus", () => {
  it("mudarStatus_Fechada_SoOBotao", () => {
    // Arrange
    desenhar("quero");

    // Act
    const botao = screen.getByRole("button", { name: "Mudar status" });

    // Assert
    expect(botao).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "Mudar para" })).not.toBeInTheDocument();
  });

  it("mudarStatus_LivroQuero_LendoConcluidoEAbandonadoSemPausado", async () => {
    // Arrange
    desenhar("quero");

    // Act
    const lista = await abrirALista();

    // Assert: de Quero não dá para pausar
    expect(lista.getAllByRole("button").map((opcao) => opcao.textContent)).toEqual(["Lendo", "Concluído", "Abandonado"]);
  });

  it("mudarStatus_Concluido_SoDesmarcarConclusao", async () => {
    // Arrange
    desenhar("concluido");

    // Act
    const lista = await abrirALista();

    // Assert
    expect(lista.getAllByRole("button").map((opcao) => opcao.textContent)).toEqual(["Desmarcar conclusão"]);
  });

  it("mudarStatus_EscolheLendo_PedeAMudancaFechaEAvisa", async () => {
    // Arrange
    const { mudar } = desenhar("quero");
    const lista = await abrirALista();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Lendo" }));

    // Assert
    expect(mudar).toHaveBeenCalledWith("ol-OL893415W", "em_andamento");
    expect(await screen.findByText("Status mudado para Lendo.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Mudar para" })).not.toBeInTheDocument();
  });

  it("mudarStatus_ServidorRecusou_AvisaEDeixaAListaAberta", async () => {
    // Arrange
    desenhar("quero", { erro: "Não deu para mudar o status agora. Tente de novo." });
    const lista = await abrirALista();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para mudar o status agora. Tente de novo.");
    expect(screen.getByRole("list", { name: "Mudar para" })).toBeInTheDocument();
  });
});
