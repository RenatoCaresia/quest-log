import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NovaQuest } from "./NovaQuest";

vi.mock("@/lib/quests/acoes", () => ({ criarSideQuest: vi.fn() }));

// Critérios em docs/features/ql-07-quests-e-metas.feature. Hoje é 10 de dezembro de 2026, em São Paulo.
const AGORA = "2026-12-10T15:00:00.000Z";

/** Desenha a "+ Nova quest" embaixo do título da lista, e abre a janela. */
async function abrir({ ativas = 0, criar = vi.fn().mockResolvedValue({}) } = {}) {
  const usuario = userEvent.setup();
  const tela = (quantas: number) => (
    <>
      <h2 id="titulo-das-side-quests" tabIndex={-1}>
        Side quests
      </h2>
      <NovaQuest ativas={quantas} fuso="America/Sao_Paulo" agora={AGORA} criar={criar} />
    </>
  );
  const { rerender } = render(tela(ativas));
  await usuario.click(screen.getByRole("button", { name: "+ Nova quest" }));
  return { criar, usuario, ficarCom: (quantas: number) => rerender(tela(quantas)) };
}

const resumo = () => screen.getByText(/^Concluir /).closest("div");

// Decidido em 15/12/2026: criar uma quest abre uma janela, no lugar da coluna ao lado da lista.
describe("NovaQuest, a janela", () => {
  it("NovaQuest_Fechada_SoOBotao", () => {
    // Act
    render(<NovaQuest ativas={2} fuso="America/Sao_Paulo" agora={AGORA} />);

    // Assert
    expect(screen.getByRole("button", { name: "+ Nova quest" })).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("NovaQuest_Abrir_OFocoVaiParaAMidiaMarcada", async () => {
    // Act
    await abrir();

    // Assert
    expect(screen.getByRole("dialog", { name: "Nova quest" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "Jogo" })).toHaveFocus();
  });

  // O "Criar outra quest" da comemoração (21/12/2026).
  it("NovaQuest_ChegaPeloConvite_AJanelaAbreUmaVezSo", async () => {
    // Arrange
    window.history.replaceState(null, "", "/quests#nova-quest");
    const usuario = userEvent.setup();

    // Act
    render(<NovaQuest ativas={2} fuso="America/Sao_Paulo" agora={AGORA} />);

    // Assert
    expect(screen.getByRole("dialog", { name: "Nova quest" })).toBeVisible();
    expect(window.location.hash).toBe("");
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("NovaQuest_ChegaPeloConviteComTresAtivas_SoOPorque", () => {
    // Arrange
    window.history.replaceState(null, "", "/quests#nova-quest");

    // Act
    render(<NovaQuest ativas={3} fuso="America/Sao_Paulo" agora={AGORA} />);

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    window.history.replaceState(null, "", "/quests");
  });

  it("NovaQuest_CancelarEAbrirDeNovo_ComecaDoZero", async () => {
    // Arrange
    const { criar, usuario } = await abrir();
    await usuario.click(screen.getByRole("radio", { name: "Livro" }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(criar).not.toHaveBeenCalled();
    await usuario.click(screen.getByRole("button", { name: "+ Nova quest" }));
    expect(screen.getByRole("radio", { name: "Jogo" })).toBeChecked();
  });

  it.each([
    [2, true],
    [3, false],
    [4, false],
  ])("NovaQuest_%iAtivas_OBotaoSoAbaixoDoLimite", (ativas, temBotao) => {
    // Act: desfazer uma completada pode deixar 4 ativas
    render(<NovaQuest ativas={ativas} fuso="America/Sao_Paulo" agora={AGORA} />);

    // Assert
    expect(screen.queryAllByRole("button", { name: "+ Nova quest" })).toHaveLength(temBotao ? 1 : 0);
    expect(screen.queryAllByText("Você já tem 3 quests ativas. Complete ou desista de uma para criar outra.")).toHaveLength(temBotao ? 0 : 1);
  });
});

describe("NovaQuest, o resumo", () => {
  it("NovaQuest_Comeco_TresJogosEmTrintaDias", async () => {
    // Act
    await abrir();

    // Assert
    expect(screen.getByRole("radio", { name: "Jogo" })).toBeChecked();
    expect(resumo()).toHaveTextContent("Concluir 3 jogos em 30 dias");
    expect(resumo()).toHaveTextContent("Vai até 8 de janeiro de 2027, às 23:59");
    expect(resumo()).toHaveTextContent("Recompensa: +3.000 XP");
  });

  it("NovaQuest_UmaSerieEmUmDia_ORusumoAcompanha", async () => {
    // Arrange
    const { usuario } = await abrir();

    // Act
    await usuario.click(screen.getByRole("radio", { name: "Série" }));
    await usuario.click(screen.getByRole("button", { name: "Diminuir a quantidade" }));
    await usuario.click(screen.getByRole("button", { name: "Diminuir a quantidade" }));
    await usuario.clear(screen.getByLabelText("Prazo em dias"));
    await usuario.type(screen.getByLabelText("Prazo em dias"), "1");

    // Assert
    expect(resumo()).toHaveTextContent("Concluir 1 série em 1 dia");
    expect(resumo()).toHaveTextContent("Vai até hoje, 10 de dezembro, às 23:59");
    expect(resumo()).toHaveTextContent("Recompensa: +750 XP");
  });

  it("NovaQuest_QualquerMidia_RecompensaACalcular", async () => {
    // Arrange
    const { usuario } = await abrir();

    // Act
    await usuario.click(screen.getByRole("radio", { name: "Qualquer uma" }));

    // Assert
    expect(resumo()).toHaveTextContent("Concluir 3 itens em 30 dias");
    expect(resumo()).toHaveTextContent("Recompensa: a calcular");
  });

  it.each([
    [1, "Diminuir a quantidade"],
    [10, "Aumentar a quantidade"],
  ])("NovaQuest_Quantidade%i_ParaNoLimite", async (limite, botao) => {
    // Arrange
    const { usuario } = await abrir();

    // Act: de 3 até o limite, e uma vez a mais
    for (let i = 0; i < Math.abs(limite - 3) + 1; i++) await usuario.click(screen.getByRole("button", { name: botao }));

    // Assert
    expect(screen.getByRole("group", { name: "Quantidade" })).toHaveTextContent(String(limite));
    expect(screen.getByRole("button", { name: botao })).toBeDisabled();
  });
});

describe("NovaQuest, criar", () => {
  it("NovaQuest_Criar_FechaAJanelaAvisaEOFocoVaiParaALista", async () => {
    // Arrange
    const { criar, usuario } = await abrir();

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(criar).toHaveBeenCalledWith({ midia: "jogo", quantidade: 3, dias: 30 });
    await vi.waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Quest criada: Concluir 3 jogos em 30 dias."));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Side quests" })).toHaveFocus();
  });

  it.each([
    ["0", "O prazo vai de 1 a 90 dias."],
    ["91", "O prazo vai de 1 a 90 dias."],
    ["", "O prazo vai de 1 a 90 dias."],
    ["1.5", "O prazo vai de 1 a 90 dias."],
  ])("NovaQuest_Prazo%s_NaoEnviaEExplica", async (prazo, mensagem) => {
    // Arrange
    const { criar, usuario } = await abrir();
    const campo = screen.getByLabelText("Prazo em dias");

    // Act
    await usuario.clear(campo);
    if (prazo) await usuario.type(campo, prazo);
    expect(screen.queryByRole("button", { pressed: true })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(mensagem);
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(criar).not.toHaveBeenCalled();
    expect(campo).toHaveAccessibleDescription(`De 1 a 90 dias. Hoje conta como o 1º dia. ${mensagem}`);
    expect(campo).toHaveAttribute("aria-invalid", "true");
  });

  it.each([
    [2, true],
    [3, false],
  ])("NovaQuest_%iAtivasComAJanelaAberta_CriaSoAbaixoDoLimite", async (ativas, cria) => {
    // Arrange: a lista mudou com a janela já aberta
    const { criar, usuario, ficarCom } = await abrir();
    ficarCom(ativas);

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(criar).toHaveBeenCalledTimes(cria ? 1 : 0);
    if (!cria) expect(screen.getByRole("alert")).toHaveTextContent("Você já tem 3 quests ativas. Complete ou desista de uma para criar outra.");
  });

  it("NovaQuest_OBancoRecusa_MostraOErroDele", async () => {
    // Arrange: outra aba criou a 3ª quest antes
    const criar = vi.fn().mockResolvedValue({ erro: "Você já tem 3 quests ativas. Complete ou desista de uma para criar outra." });
    const { usuario } = await abrir({ criar });

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Você já tem 3 quests ativas.");
    expect(screen.getByRole("dialog", { name: "Nova quest" })).toBeVisible();
    expect(screen.queryByText(/Quest criada/)).not.toBeInTheDocument();
  });

  it("NovaQuest_SemRede_NaoDeuParaCriar", async () => {
    // Arrange
    const { usuario } = await abrir({ criar: vi.fn().mockRejectedValue(new TypeError("Failed to fetch")) });

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para criar a quest agora. Tente de novo.");
  });
});

describe("NovaQuest, calendário do prazo", () => {
  it("NovaQuest_PrimeiroDiaDoMes_NomeAcessivelContemOTextoVisivel", async () => {
    // Arrange
    await abrir();
    const dia = screen.getByRole("button", { name: "1º de janeiro de 2027" });

    // Act
    const visivel = dia.textContent!.trim().split(/\s+/);
    const doNome = dia.getAttribute("aria-label")!.split(/\s+/);

    // Assert: palavra por palavra, como o axe confere. "jan" não é uma palavra do nome: o mês é só desenho.
    expect(doNome).toEqual(expect.arrayContaining(visivel));
    expect(dia.querySelector("[data-mes]")).toHaveAttribute("data-mes", "jan");
  });

  it("NovaQuest_AbrirCalendario_HojeETrintaDiasNaMesmaGrade", async () => {
    // Arrange
    const { usuario } = await abrir();

    // Act
    const hoje = screen.getByRole("button", { name: "10 de dezembro, hoje, começo do prazo" });
    const fim = screen.getByRole("button", { name: "8 de janeiro de 2027, fim do prazo, 30 dias" });

    // Assert
    expect(hoje).toHaveAttribute("aria-current", "date");
    expect(fim).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("30 dias, até 8 de janeiro de 2027")).toBeVisible();
    expect(screen.getByRole("button", { name: "24 de dezembro" })).toHaveAttribute("data-intervalo");
    const ontem = screen.getByRole("button", { name: "9 de dezembro" });
    expect(ontem).toBeDisabled();
    await usuario.click(ontem);
    expect(screen.getByLabelText("Prazo em dias")).toHaveValue(30);
  });

  it("NovaQuest_TocarNoDia_AtualizaOAtalhoEOsDiasEnviados", async () => {
    // Arrange
    const { usuario, criar } = await abrir();

    // Act
    await usuario.click(screen.getByRole("button", { name: "24 de dezembro" }));

    // Assert
    expect(screen.getByLabelText("Prazo em dias")).toHaveValue(15);
    expect(screen.getByText("15 dias, até 24 de dezembro")).toBeVisible();
    expect(screen.getByRole("button", { name: "24 de dezembro, fim do prazo, 15 dias" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "25 de dezembro" })).not.toHaveAttribute("data-intervalo");
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));
    expect(criar).toHaveBeenCalledWith({ midia: "jogo", quantidade: 3, dias: 15 });
  });

  it.each([
    ["1", "10 de dezembro, hoje, começo do prazo, fim do prazo, 1 dia"],
    ["2", "11 de dezembro, fim do prazo, 2 dias"],
    ["89", "8 de março de 2027, fim do prazo, 89 dias"],
    ["90", "9 de março de 2027, fim do prazo, 90 dias"],
  ])("NovaQuest_Digitar%sDias_MarcaOFim", async (dias, nome) => {
    // Arrange
    const { usuario } = await abrir();
    const campo = screen.getByLabelText("Prazo em dias");

    // Act
    await usuario.clear(campo);
    await usuario.type(campo, dias);

    // Assert
    expect(screen.getByRole("button", { pressed: true })).toHaveAccessibleName(nome);
    expect(campo).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("NovaQuest_TrocarDeMes_PermiteEscolherAteODiaNoventa", async () => {
    // Arrange
    const { usuario } = await abrir();
    const proximo = screen.getByRole("button", { name: "Próximo mês" });

    // Act
    for (let i = 0; i < 3; i++) await usuario.click(proximo);
    await usuario.click(screen.getByRole("button", { name: "10 de março de 2027" }));

    // Assert
    expect(proximo).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByLabelText("Prazo em dias")).toHaveValue(30);
    await usuario.click(screen.getByRole("button", { name: "9 de março de 2027" }));
    expect(screen.getByLabelText("Prazo em dias")).toHaveValue(90);
    await usuario.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { pressed: true })).toHaveFocus();
  });

  it("NovaQuest_SetasCruzamAGrade_EnterSelecionaSemCriar", async () => {
    // Arrange
    const { usuario, criar } = await abrir();
    screen.getByRole("button", { pressed: true }).focus();

    // Act: de 8 de janeiro a 15 de janeiro e de volta a 24 de dezembro
    await usuario.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "15 de janeiro de 2027" })).toHaveFocus();
    await usuario.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}{ArrowLeft}");
    expect(screen.getByLabelText("Prazo em dias")).toHaveValue(30);
    await usuario.keyboard("{Enter}");

    // Assert
    expect(criar).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "24 de dezembro, fim do prazo, 15 dias" })).toHaveFocus();
    expect(screen.getByLabelText("Prazo em dias")).toHaveValue(15);
  });
});
