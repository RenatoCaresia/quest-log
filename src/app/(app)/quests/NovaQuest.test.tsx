import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NovaQuest } from "./NovaQuest";

vi.mock("@/lib/quests/acoes", () => ({ criarSideQuest: vi.fn() }));

// Critérios em docs/features/ql-07-quests-e-metas.feature. Hoje é 10 de dezembro de 2026, em São Paulo.
const AGORA = "2026-12-10T15:00:00.000Z";

function desenhar({ ativas = 0, resposta = {} as { erro?: string } } = {}) {
  const criar = vi.fn().mockResolvedValue(resposta);
  render(<NovaQuest ativas={ativas} fuso="America/Sao_Paulo" agora={AGORA} criar={criar} />);
  return { criar, usuario: userEvent.setup() };
}

const resumo = () => screen.getByText(/^Concluir /).closest("div");

describe("NovaQuest, o resumo", () => {
  it("NovaQuest_Comeco_TresJogosEmTrintaDias", () => {
    // Act
    desenhar();

    // Assert
    expect(screen.getByRole("radio", { name: "Jogo" })).toBeChecked();
    expect(resumo()).toHaveTextContent("Concluir 3 jogos em 30 dias");
    expect(resumo()).toHaveTextContent("Vai até 8 de janeiro de 2027, às 23:59");
    expect(resumo()).toHaveTextContent("Recompensa: +3.000 XP");
  });

  it("NovaQuest_UmaSerieEmUmDia_ORusumoAcompanha", async () => {
    // Arrange
    const { usuario } = desenhar();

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
    const { usuario } = desenhar();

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
    const { usuario } = desenhar();

    // Act: de 3 até o limite, e uma vez a mais
    for (let i = 0; i < Math.abs(limite - 3) + 1; i++) await usuario.click(screen.getByRole("button", { name: botao }));

    // Assert
    expect(screen.getByRole("group", { name: "Quantidade" })).toHaveTextContent(String(limite));
    expect(screen.getByRole("button", { name: botao })).toBeDisabled();
  });
});

describe("NovaQuest, criar", () => {
  it("NovaQuest_Criar_EnviaAQuestEAvisa", async () => {
    // Arrange
    const { criar, usuario } = desenhar();

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(criar).toHaveBeenCalledWith({ midia: "jogo", quantidade: 3, dias: 30 });
    expect(await screen.findByText("Quest criada: Concluir 3 jogos em 30 dias.")).toBeVisible();
  });

  it.each([
    ["0", "O prazo vai de 1 a 90 dias."],
    ["91", "O prazo vai de 1 a 90 dias."],
    ["", "O prazo vai de 1 a 90 dias."],
    ["1.5", "O prazo vai de 1 a 90 dias."],
  ])("NovaQuest_Prazo%s_NaoEnviaEExplica", async (prazo, mensagem) => {
    // Arrange
    const { criar, usuario } = desenhar();
    const campo = screen.getByLabelText("Prazo em dias");

    // Act
    await usuario.clear(campo);
    if (prazo) await usuario.type(campo, prazo);
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(criar).not.toHaveBeenCalled();
    expect(campo).toHaveAccessibleDescription(`De 1 a 90 dias. Hoje conta como o 1º dia. ${mensagem}`);
    expect(campo).toHaveAttribute("aria-invalid", "true");
  });

  it.each([
    [2, true],
    [3, false],
  ])("NovaQuest_%iAtivas_CriaSoAbaixoDoLimite", async (ativas, cria) => {
    // Arrange
    const { criar, usuario } = desenhar({ ativas });

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(criar).toHaveBeenCalledTimes(cria ? 1 : 0);
    if (!cria) expect(screen.getByRole("alert")).toHaveTextContent("Você já tem 3 quests ativas. Complete ou desista de uma para criar outra.");
  });

  it("NovaQuest_OBancoRecusa_MostraOErroDele", async () => {
    // Arrange: outra aba criou a 3ª quest antes
    const { usuario } = desenhar({ resposta: { erro: "Você já tem 3 quests ativas. Complete ou desista de uma para criar outra." } });

    // Act
    await usuario.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Você já tem 3 quests ativas.");
    expect(screen.queryByText(/Quest criada/)).not.toBeInTheDocument();
  });

  it("NovaQuest_SemRede_NaoDeuParaCriar", async () => {
    // Arrange
    const criar = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    render(<NovaQuest ativas={0} fuso="America/Sao_Paulo" agora={AGORA} criar={criar} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Criar quest" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para criar a quest agora. Tente de novo.");
  });
});
