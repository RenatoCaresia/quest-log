import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AnoDasMetas, CartaoDaMeta } from "@/lib/quests/tela-das-metas";
import { MetasAnuais } from "./MetasAnuais";

const apagarMetaAnual = vi.hoisted(() => vi.fn());
vi.mock("@/lib/quests/acoes", () => ({ apagarMetaAnual, criarMetaAnual: vi.fn() }));

// Critérios em docs/features/ql-07-quests-e-metas.feature ("Uma meta por mídia em cada ano",
// "Apagar uma meta" e "As metas dos anos passados ficam embaixo").
const AGORA = "2026-12-10T15:00:00.000Z";

function cartao(id: string, titulo: string, estado: CartaoDaMeta["estado"], andamentoFalado: string, paginas: string | null = null): CartaoDaMeta {
  const selo = { ativa: "Ativa", completada: "Completada", falhou: "Falhou" }[estado];
  return { id, titulo, midia: "livro", estado, selo, placar: "5 / 24", fracao: 5 / 24, prazo: "Faltam 21 dias", ate: "até 31 de dezembro", recompensa: "+18.000 XP", paginas, andamentoFalado };
}

const LIVROS = cartao("livros", "Ler 24 livros", "ativa", "ativa, 5 de 24, faltam 21 dias, até 31 de dezembro, recompensa de 18.000 XP, 1.830 páginas lidas", "1.830 páginas lidas");
const LIVROS_DE_2025 = cartao("livros-2025", "Ler 12 livros", "completada", "completada, 12 de 12, em 3 de novembro de 2025, 9.000 XP recebidos");

const vazio = (midia: CartaoDaMeta["midia"], dica = "De 1 a 100 itens.") => ({ midia, meta: null, concluidos: 0, dica });

const ANOS: AnoDasMetas[] = [
  { ano: 2026, titulo: "Metas anuais · 2026", lugares: [vazio("filme"), vazio("serie"), { midia: "livro", meta: LIVROS }, vazio("jogo")] },
  { ano: 2027, titulo: "Metas anuais · 2027", lugares: [vazio("filme"), vazio("serie"), vazio("livro"), vazio("jogo")] },
  { ano: 2025, titulo: "Metas anuais · 2025", lugares: [{ midia: "livro", meta: LIVROS_DE_2025 }] },
];

const desenhar = (anos = ANOS) => render(<MetasAnuais anos={anos} fuso="America/Sao_Paulo" agora={AGORA} />);
const daMeta = (titulo: string) => screen.getByRole("heading", { name: titulo, level: 3 }).closest("li") as HTMLElement;

describe("MetasAnuais", () => {
  it("MetasAnuais_TresAnos_UmaRegiaoPorAnoNaOrdemDada", () => {
    // Act
    desenhar();

    // Assert
    expect(screen.getAllByRole("heading", { level: 2 }).map((titulo) => titulo.textContent)).toEqual([
      "Metas anuais · 2026",
      "Metas anuais · 2027",
      "Metas anuais · 2025",
    ]);
    expect(screen.getByRole("region", { name: "Metas anuais · 2026" })).toBeVisible();
    // A explicação aparece uma vez só, no primeiro ano.
    expect(screen.getAllByText("Uma por mídia, até 31 de dezembro. Não contam no limite de quests.")).toHaveLength(1);
  });

  it("MetasAnuais_LugaresVazios_UmCriarMetaPorMidiaNosAnosAbertos", () => {
    // Act
    desenhar();

    // Assert
    expect(within(screen.getByRole("region", { name: "Metas anuais · 2026" })).getAllByRole("button", { name: /Criar meta/ }).map((botao) => botao.textContent)).toEqual([
      "+ Criar meta de filmes de 2026",
      "+ Criar meta de séries de 2026",
      "+ Criar meta de jogos de 2026",
    ]);
    expect(within(screen.getByRole("region", { name: "Metas anuais · 2025" })).queryByRole("button", { name: /Criar meta/ })).not.toBeInTheDocument();
  });

  it("MetasAnuais_CadaMeta_OLeitorDeTelaOuveOAndamentoNumaFraseSo", () => {
    // Act
    desenhar();

    // Assert: o que se vê fica escondido do leitor de tela, que ouve a frase
    const meta = daMeta("Ler 24 livros");
    expect(within(meta).getByText(LIVROS.andamentoFalado)).toHaveClass("sr-only");
    expect(within(meta).getByText("5 / 24").closest("[aria-hidden]")).toHaveAttribute("aria-hidden", "true");
    expect(within(meta).getByText("1.830 páginas lidas")).toHaveAttribute("aria-hidden", "true");
    expect(within(meta).queryByText("Ativa")).not.toBeInTheDocument();
    expect(within(daMeta("Ler 12 livros")).getByText("Completada").closest("[aria-hidden]")).toHaveAttribute("aria-hidden", "true");
  });

  it("MetasAnuais_AtivaECompletada_SoAAtivaTemOApagar", () => {
    // Act
    desenhar();

    // Assert
    expect(screen.getAllByRole("button", { name: /^Apagar/ })).toHaveLength(1);
    expect(within(daMeta("Ler 24 livros")).getByRole("button", { name: "Apagar a meta Ler 24 livros" })).toBeVisible();
  });
});

describe("MetasAnuais, apagar", () => {
  it("apagar_PerguntaAntes_ComOFocoNaPergunta", async () => {
    // Arrange
    desenhar();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Apagar a meta Ler 24 livros" }));

    // Assert
    expect(screen.getByRole("heading", { name: "Apagar a meta Ler 24 livros?" })).toHaveFocus();
    expect(screen.getByText(/A meta sai, sem XP, e o lugar fica livre para outra/)).toBeVisible();
    expect(apagarMetaAnual).not.toHaveBeenCalled();
  });

  it("apagar_ManterAMeta_OFocoVoltaAoBotao", async () => {
    // Arrange
    desenhar();
    await userEvent.click(screen.getByRole("button", { name: "Apagar a meta Ler 24 livros" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Manter a meta" }));

    // Assert
    // O foco volta no quadro seguinte, depois de o botão voltar à tela.
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Apagar a meta Ler 24 livros" })).toHaveFocus());
    expect(apagarMetaAnual).not.toHaveBeenCalled();
  });

  it("apagar_Confirmar_ApagaEOFocoVaiParaOAno", async () => {
    // Arrange
    apagarMetaAnual.mockResolvedValueOnce({});
    desenhar();
    await userEvent.click(screen.getByRole("button", { name: "Apagar a meta Ler 24 livros" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Apagar a meta" }));

    // Assert
    expect(apagarMetaAnual).toHaveBeenCalledWith("livros");
    await vi.waitFor(() => expect(screen.getByRole("heading", { name: "Metas anuais · 2026" })).toHaveFocus());
  });

  it.each([
    ["o banco recusou", () => apagarMetaAnual.mockResolvedValueOnce({ erro: "Não deu para apagar a meta agora. Tente de novo." })],
    ["sem rede", () => apagarMetaAnual.mockRejectedValueOnce(new TypeError("Failed to fetch"))],
  ])("apagar_%s_NaoDeuParaApagar", async (_caso, falhar) => {
    // Arrange
    falhar();
    desenhar();
    await userEvent.click(screen.getByRole("button", { name: "Apagar a meta Ler 24 livros" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Apagar a meta" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para apagar a meta agora. Tente de novo.");
  });
});
