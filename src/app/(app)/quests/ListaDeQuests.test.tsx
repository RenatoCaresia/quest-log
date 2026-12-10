import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CartaoDaQuest } from "@/lib/quests/tela";
import { ListaDeQuests } from "./ListaDeQuests";

const desistirDaSideQuest = vi.hoisted(() => vi.fn());
vi.mock("@/lib/quests/acoes", () => ({ desistirDaSideQuest }));

// Critérios em docs/features/ql-07-quests-e-metas.feature ("A tela de Quests" e "Desistir").
function cartao(id: string, titulo: string, estado: CartaoDaQuest["estado"], andamentoFalado: string): CartaoDaQuest {
  const selo = { ativa: "Ativa", completada: "Completada", falhou: "Falhou" }[estado];
  return { id, titulo, midia: "jogo", estado, selo, placar: "1 / 3", fracao: 1 / 3, prazo: "Até 8 de janeiro de 2027", recompensa: "+3.000 XP", andamentoFalado };
}

const ATIVA = cartao("jogos", "Concluir 3 jogos em 30 dias", "ativa", "ativa, 1 de 3, até 8 de janeiro de 2027, recompensa de 3.000 XP");
const COMPLETADA = cartao("filmes", "Concluir 2 filmes em 7 dias", "completada", "completada, 2 de 2, em 10 de dezembro, 500 XP recebidos");
const FALHOU = cartao("livros", "Concluir 2 livros em 14 dias", "falhou", "falhou, 1 de 2, terminou em 9 de dezembro, você não perdeu XP, sem recompensa");

const daQuest = (titulo: string) => screen.getByRole("heading", { name: titulo, level: 3 }).closest("li") as HTMLElement;

describe("ListaDeQuests", () => {
  it("ListaDeQuests_SemQuests_ConvidaACriar", () => {
    // Act
    render(<ListaDeQuests ativas={[]} terminadas={[]} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Side quests · 0 de 3 ativas", level: 2 })).toBeVisible();
    expect(screen.getByText(/Nenhuma side quest ainda/)).toBeVisible();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("ListaDeQuests_AtivasETerminadas_AsAtivasEmCima", () => {
    // Act
    render(<ListaDeQuests ativas={[ATIVA]} terminadas={[COMPLETADA, FALHOU]} />);

    // Assert
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Side quests · 1 de 3 ativas");
    expect(screen.getAllByRole("heading", { level: 3 }).map((titulo) => titulo.textContent)).toEqual([
      "Concluir 3 jogos em 30 dias",
      "Concluir 2 filmes em 7 dias",
      "Concluir 2 livros em 14 dias",
    ]);
  });

  it("ListaDeQuests_CadaQuest_OLeitorDeTelaOuveOAndamentoNumaFraseSo", () => {
    // Act
    render(<ListaDeQuests ativas={[ATIVA]} terminadas={[]} />);

    // Assert: o que se vê fica escondido do leitor de tela, que ouve a frase
    const quest = daQuest("Concluir 3 jogos em 30 dias");
    expect(within(quest).getByText("ativa, 1 de 3, até 8 de janeiro de 2027, recompensa de 3.000 XP")).toHaveClass("sr-only");
    expect(within(quest).getByText("1 / 3").closest("[aria-hidden]")).toHaveAttribute("aria-hidden", "true");
    expect(within(quest).getByText("Ativa")).toHaveAttribute("aria-hidden", "true");
  });

  it("ListaDeQuests_CompletadaEFalhou_SemDesistir", () => {
    // Act
    render(<ListaDeQuests ativas={[ATIVA]} terminadas={[COMPLETADA, FALHOU]} />);

    // Assert
    expect(screen.getAllByRole("button", { name: /^Desistir/ })).toHaveLength(1);
    expect(within(daQuest("Concluir 3 jogos em 30 dias")).getByRole("button", { name: "Desistir de Concluir 3 jogos em 30 dias" })).toBeVisible();
  });
});

describe("ListaDeQuests, desistir", () => {
  it("desistir_PerguntaAntes_ComOFocoNaPergunta", async () => {
    // Arrange
    render(<ListaDeQuests ativas={[ATIVA]} terminadas={[]} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Desistir de Concluir 3 jogos em 30 dias" }));

    // Assert
    expect(screen.getByRole("heading", { name: "Desistir de Concluir 3 jogos em 30 dias?" })).toHaveFocus();
    expect(screen.getByText("A quest sai da lista, sem XP, e a vaga fica livre para outra.")).toBeVisible();
    expect(desistirDaSideQuest).not.toHaveBeenCalled();
  });

  it("desistir_Confirmar_DesisteDaQuestEOFocoVaiParaALista", async () => {
    // Arrange
    desistirDaSideQuest.mockResolvedValue({});
    render(<ListaDeQuests ativas={[ATIVA]} terminadas={[]} />);
    await userEvent.click(screen.getByRole("button", { name: "Desistir de Concluir 3 jogos em 30 dias" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Desistir da quest" }));

    // Assert: no app, a quest sai da lista quando a página volta do servidor
    expect(desistirDaSideQuest).toHaveBeenCalledWith("jogos");
    await vi.waitFor(() => expect(screen.getByRole("heading", { level: 2 })).toHaveFocus());
  });

  it("desistir_Continuar_OFocoVoltaAoBotao", async () => {
    // Arrange
    render(<ListaDeQuests ativas={[ATIVA]} terminadas={[]} />);
    await userEvent.click(screen.getByRole("button", { name: "Desistir de Concluir 3 jogos em 30 dias" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Continuar nela" }));

    // Assert
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Desistir de Concluir 3 jogos em 30 dias" })).toHaveFocus());
  });

  it.each([
    ["OBancoRecusa", () => desistirDaSideQuest.mockResolvedValue({ erro: "Não deu para desistir da quest agora. Tente de novo." })],
    ["SemRede", () => desistirDaSideQuest.mockRejectedValue(new TypeError("Failed to fetch"))],
  ])("desistir_%s_AQuestFicaEAvisa", async (_caso, preparar) => {
    // Arrange
    preparar();
    render(<ListaDeQuests ativas={[ATIVA]} terminadas={[]} />);
    await userEvent.click(screen.getByRole("button", { name: "Desistir de Concluir 3 jogos em 30 dias" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Desistir da quest" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para desistir da quest agora. Tente de novo.");
    expect(screen.getByRole("heading", { name: "Concluir 3 jogos em 30 dias", level: 3 })).toBeVisible();
  });
});
