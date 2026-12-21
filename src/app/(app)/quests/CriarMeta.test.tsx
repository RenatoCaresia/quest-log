import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { CriarMeta } from "./CriarMeta";

vi.mock("@/lib/quests/acoes", () => ({ criarMetaAnual: vi.fn() }));

// Critérios em docs/features/ql-07-quests-e-metas.feature. Hoje é 10 de dezembro de 2026, em São Paulo.
const AGORA = "2026-12-10T15:00:00.000Z";

type Desenho = { midia?: Midia; ano?: number; concluidos?: number; dica?: string; resposta?: { erro?: string; problema?: string } };

function desenhar({ midia = "livro", ano = 2026, concluidos = 5, dica = "Você já leu 5 livros em 2026. A meta vai de 6 a 100.", resposta = {} }: Desenho = {}) {
  const criar = vi.fn().mockResolvedValue(resposta);
  render(
    <>
      <h2 id={`titulo-das-metas-de-${ano}`} tabIndex={-1}>
        Metas anuais · {ano}
      </h2>
      <CriarMeta midia={midia} ano={ano} concluidos={concluidos} dica={dica} fuso="America/Sao_Paulo" agora={AGORA} criar={criar} />
    </>,
  );
  return { criar, usuario: userEvent.setup() };
}

/** Abre a janela e digita a quantidade. */
async function digitar(usuario: ReturnType<typeof userEvent.setup>, quantidade: string, nome = "livros", ano = 2026) {
  await usuario.click(screen.getByRole("button", { name: `+ Criar meta de ${nome} de ${ano}` }));
  const campo = screen.getByLabelText(`Quantidade de ${nome} em ${ano}`);
  if (quantidade) await usuario.type(campo, quantidade);
  return campo;
}

describe("CriarMeta, o lugar vazio", () => {
  it("CriarMeta_Fechado_ADicaEOBotaoComOLugar", () => {
    // Act
    desenhar();

    // Assert
    expect(screen.getByText("Você já leu 5 livros em 2026. A meta vai de 6 a 100.")).toBeVisible();
    expect(screen.getByRole("button", { name: "+ Criar meta de livros de 2026" })).toBeVisible();
  });

  // O "Criar a meta de 2027" da comemoração (21/12/2026).
  it.each([
    ["AJanelaDela", "livro" as const, 2027, "Meta de livros de 2027"],
    ["OutraMidia", "filme" as const, 2027, null],
    ["OutroAno", "livro" as const, 2026, null],
  ])("CriarMeta_ChegaPeloConviteDeLivros2027_%s", (_nome, midia, ano, janela) => {
    // Arrange
    window.history.replaceState(null, "", "/quests#criar-meta-livro-2027");

    // Act
    desenhar({ midia, ano, concluidos: 0 });

    // Assert
    expect(screen.queryAllByRole("dialog").map((aberta) => aberta.querySelector("h2")!.textContent)).toEqual(janela ? [janela] : []);
    window.history.replaceState(null, "", "/quests");
  });

  it("CriarMeta_Abrir_OFocoVaiParaAQuantidade", async () => {
    // Arrange
    const { usuario } = desenhar();

    // Act
    const campo = await digitar(usuario, "");

    // Assert
    expect(screen.getByRole("dialog", { name: "Meta de livros de 2026" })).toBeVisible();
    expect(campo).toHaveFocus();
    expect(campo).toHaveAccessibleDescription("Você já leu 5 livros em 2026. A meta vai de 6 a 100.");
  });

  it("CriarMeta_Cancelar_FechaSemCriar", async () => {
    // Arrange
    const { criar, usuario } = desenhar();
    await digitar(usuario, "24");

    // Act
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    // Assert
    expect(criar).not.toHaveBeenCalled();
    // Quem devolve o foco ao botão é o <dialog> do navegador: está no Playwright.
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  // Decidido em 15/12/2026: o lugar vazio ocupa uma linha, e a dica só aparece quando diz algo novo.
  it("CriarMeta_NadaConcluidoNoAno_SoOBotao", () => {
    // Act
    desenhar({ midia: "jogo", concluidos: 0, dica: "De 1 a 100 jogos." });

    // Assert
    expect(screen.getByRole("button", { name: "+ Criar meta de jogos de 2026" })).toBeVisible();
    expect(screen.queryByText("De 1 a 100 jogos.")).not.toBeInTheDocument();
  });
});

describe("CriarMeta, o resumo", () => {
  it("CriarMeta_24Livros_OTituloOFimEARecompensa", async () => {
    // Arrange
    const { usuario } = desenhar();

    // Act
    await digitar(usuario, "24");

    // Assert: o cenário "Criar uma meta conta o que já concluí no ano"
    expect(screen.getByText("Ler 24 livros")).toBeVisible();
    expect(screen.getByText("Vai até 31 de dezembro, às 23:59")).toBeVisible();
    expect(screen.getByText("Recompensa: +18.000 XP")).toBeVisible();
    expect(screen.getByText("Metade do XP dos itens pedidos: 24 × 1.500 ÷ 2.")).toBeVisible();
  });

  it("CriarMeta_MetaDe2027EmDezembro_OFimComOAno", async () => {
    // Arrange
    const { usuario } = desenhar({ midia: "jogo", ano: 2027, concluidos: 0, dica: "De 1 a 100 jogos." });

    // Act
    await digitar(usuario, "10", "jogos", 2027);

    // Assert
    expect(screen.getByText("Jogar 10 jogos")).toBeVisible();
    expect(screen.getByText("Vai até 31 de dezembro de 2027, às 23:59")).toBeVisible();
    expect(screen.getByText("Recompensa: +10.000 XP")).toBeVisible();
  });

  it("CriarMeta_SemQuantidade_PedeAQuantidadeSemRecompensa", async () => {
    // Arrange
    const { usuario } = desenhar();

    // Act
    await digitar(usuario, "");

    // Assert
    expect(screen.getByText("Escolha quantos itens a meta pede.")).toBeVisible();
    expect(screen.queryByText(/Recompensa/)).not.toBeInTheDocument();
  });
});

describe("CriarMeta, criar", () => {
  it("CriarMeta_24Livros_EnviaEOFocoVaiParaOAno", async () => {
    // Arrange
    const { criar, usuario } = desenhar();
    await digitar(usuario, "24");

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar meta" }));

    // Assert
    expect(criar).toHaveBeenCalledWith({ midia: "livro", quantidade: 24, ano: 2026 });
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await vi.waitFor(() => expect(screen.getByRole("heading", { name: "Metas anuais · 2026" })).toHaveFocus());
  });

  // O Esquema "A meta precisa pedir mais do que já concluí no ano", com 5 livros lidos, e os
  // limites de 1 a 100.
  it.each([
    ["4", "Você já leu 5 livros em 2026: a meta precisa pedir mais."],
    ["5", "Você já leu 5 livros em 2026: a meta precisa pedir mais."],
    ["0", "A meta vai de 1 a 100."],
    ["101", "A meta vai de 1 a 100."],
    ["2.5", "A meta vai de 1 a 100."],
    ["", "A meta vai de 1 a 100."],
  ])("CriarMeta_%sCom5Lidos_NaoEnviaEExplica", async (quantidade, mensagem) => {
    // Arrange
    const { criar, usuario } = desenhar();
    const campo = await digitar(usuario, quantidade);

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar meta" }));

    // Assert
    expect(criar).not.toHaveBeenCalled();
    expect(campo).toHaveAccessibleDescription(`Você já leu 5 livros em 2026. A meta vai de 6 a 100. ${mensagem}`);
    expect(campo).toHaveAttribute("aria-invalid", "true");
  });

  it.each([
    ["6", true],
    ["100", true],
  ])("CriarMeta_%sCom5Lidos_Envia", async (quantidade) => {
    // Arrange
    const { criar, usuario } = desenhar();
    await digitar(usuario, quantidade);

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar meta" }));

    // Assert
    expect(criar).toHaveBeenCalledWith({ midia: "livro", quantidade: Number(quantidade), ano: 2026 });
  });

  it.each([
    ["ja-existe", "Você já tem a meta de livros de 2026."],
    ["pedir-mais", "Você já leu 5 livros em 2026: a meta precisa pedir mais."],
  ])("CriarMeta_OBancoRecusa%s_ExplicaComOQueATelaSabe", async (problema, mensagem) => {
    // Arrange: outra aba criou a meta, ou concluiu um livro, antes
    const { usuario } = desenhar({ resposta: { problema } });
    await digitar(usuario, "24");

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar meta" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent(mensagem);
    expect(screen.getByRole("heading", { name: "Metas anuais · 2026" })).not.toHaveFocus();
  });

  it("CriarMeta_SemRede_NaoDeuParaCriar", async () => {
    // Arrange
    const criar = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    render(<CriarMeta midia="filme" ano={2026} concluidos={0} dica="De 1 a 100 filmes." fuso="America/Sao_Paulo" agora={AGORA} criar={criar} />);
    const usuario = userEvent.setup();
    await digitar(usuario, "30", "filmes");

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar meta" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para criar a meta agora. Tente de novo.");
  });
});
