import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { RespostaDaMudanca } from "@/lib/backlog/acoes";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { MudarStatus } from "./MudarStatus";

vi.mock("@/lib/backlog/acoes", () => ({ mudarStatusDoItem: vi.fn() }));

/** O MudarStatus de Duna, um livro, dentro do aviso de XP da página, como no app. */
function desenhar(status: StatusDoItem, resposta: RespostaDaMudanca = {}, nota: number | null = null) {
  const mudar = vi.fn().mockResolvedValue(resposta);
  render(
    <AvisoDeXpDaPagina>
      <MudarStatus item={{ id: "ol-OL893415W", status, midia: "livro", nota }} mudar={mudar} />
    </AvisoDeXpDaPagina>,
  );
  return { mudar };
}

/** Escolhe "Desmarcar conclusão" e devolve a pergunta que abriu. */
async function pedirParaDesmarcar() {
  const lista = await abrirALista();
  await userEvent.click(lista.getByRole("button", { name: "Desmarcar conclusão" }));
  return screen.getByRole("dialog", { name: "Desmarcar conclusão" });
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

  it("mudarStatus_Mudou_OFocoVoltaAoBotao", async () => {
    // Arrange
    desenhar("quero");
    const lista = await abrirALista();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Lendo" }));

    // Assert: a opção sumiu com a lista, e o foco não se perde
    await screen.findByText("Status mudado para Lendo.");
    expect(screen.getByRole("button", { name: "Mudar status" })).toHaveFocus();
  });
});

// Critérios em docs/features/ql-05-xp-e-niveis.feature ("desmarcar a conclusão pede confirmação").
describe("MudarStatus, desmarcar a conclusão", () => {
  it("mudarStatus_EscolheDesmarcar_PerguntaComOXpQueSaiENaoMudaAinda", async () => {
    // Arrange: um livro concluído com 4 estrelas vale 1.500 + 200
    const { mudar } = desenhar("concluido", {}, 8);

    // Act
    const pergunta = await pedirParaDesmarcar();

    // Assert: começa no Cancelar, para um Enter sem querer não tirar o XP
    expect(pergunta).toHaveAttribute("open");
    expect(pergunta).toHaveAccessibleDescription("Desmarcar a conclusão tira 1.700 XP.");
    expect(within(pergunta).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(mudar).not.toHaveBeenCalled();
  });

  it("mudarStatus_DesmarcarDesfariaUmaQuest_APerguntaContaOXpDela", async () => {
    // Arrange: Duna completou "Concluir 2 livros em 14 dias" (docs/features/ql-07-quests-e-metas.feature)
    render(
      <AvisoDeXpDaPagina>
        <MudarStatus
          item={{ id: "ol-OL893415W", status: "concluido", midia: "livro", nota: null }}
          questsDesfeitas={[{ titulo: "Concluir 2 livros em 14 dias", xp: 1500 }]}
          mudar={vi.fn()}
        />
      </AvisoDeXpDaPagina>,
    );

    // Act
    const pergunta = await pedirParaDesmarcar();

    // Assert
    expect(pergunta).toHaveAccessibleDescription("Desmarcar a conclusão tira 3.000 XP: 1.500 do livro e 1.500 da quest \"Concluir 2 livros em 14 dias\".");
  });

  it("mudarStatus_DesmarcarDesfariaAQuestEAMeta_APerguntaContaAsDuas", async () => {
    // Arrange: o filme completou uma quest e a meta do ano (decidido em 11/12/2026)
    render(
      <AvisoDeXpDaPagina>
        <MudarStatus
          item={{ id: "tmdb-filme-603", status: "concluido", midia: "filme", nota: null }}
          questsDesfeitas={[{ titulo: "Concluir 1 filme em 7 dias", xp: 250 }]}
          metaDesfeita={{ titulo: "Assistir 30 filmes", xp: 7500 }}
          mudar={vi.fn()}
        />
      </AvisoDeXpDaPagina>,
    );

    // Act
    const pergunta = await pedirParaDesmarcar();

    // Assert
    expect(pergunta).toHaveAccessibleDescription(
      "Desmarcar a conclusão tira 8.250 XP: 500 do filme, 250 da quest \"Concluir 1 filme em 7 dias\" e 7.500 da meta \"Assistir 30 filmes\".",
    );
  });

  it("mudarStatus_CancelaADesmarcacao_FechaSemMudar", async () => {
    // Arrange
    const { mudar } = desenhar("concluido", {}, 8);
    const pergunta = await pedirParaDesmarcar();

    // Act
    await userEvent.click(within(pergunta).getByRole("button", { name: "Cancelar" }));

    // Assert
    expect(pergunta).not.toHaveAttribute("open");
    expect(mudar).not.toHaveBeenCalled();
  });

  it("mudarStatus_ConfirmaADesmarcacao_VoltaParaLendoEAvisaOEstorno", async () => {
    // Arrange: 2.000 XP, no nível 2; o livro sem nota vale 1.500, e o estorno leva ao nível 1
    const { mudar } = desenhar("concluido", { xp: { antes: 2000, depois: 500 } });
    const pergunta = await pedirParaDesmarcar();

    // Act
    await userEvent.click(within(pergunta).getByRole("button", { name: "Desmarcar" }));

    // Assert
    expect(mudar).toHaveBeenCalledWith("ol-OL893415W", "em_andamento");
    expect(pergunta).not.toHaveAttribute("open");
    const aviso = await screen.findByText("−1.500 XP");
    expect(aviso.closest("[role=status]")).toHaveTextContent("−1.500 XP, Você voltou ao nível 1");
  });
});

// Critérios em docs/features/ql-05-xp-e-niveis.feature ("concluir um item dá o XP da mídia dele").
describe("MudarStatus, o aviso de XP", () => {
  it("mudarStatus_Conclui_AvisaOXpEONivelNaRegiaoDeStatus", async () => {
    // Arrange: de 500 para 2.000 XP, do nível 1 para o 2
    desenhar("quero", { xp: { antes: 500, depois: 2000 } });
    const lista = await abrirALista();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert: o leitor de tela anuncia o mesmo que se vê
    const aviso = await screen.findByText("+1.500 XP");
    expect(aviso.closest("[role=status]")).toHaveTextContent("+1.500 XP, Você chegou ao nível 2");
  });

  it("mudarStatus_AbandonaPelaPrimeiraVez_AvisaODesapegoSemXpDaAcao", async () => {
    // Arrange: abandonar não dá XP; os 500 são do Desapego (docs/features/ql-06-conquistas.feature)
    desenhar("em_andamento", { xp: { antes: 600, depois: 1100, conquistas: ["desapego"] } });
    const lista = await abrirALista();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Abandonado" }));

    // Assert
    const conquista = await screen.findByRole("listitem");
    const regiao = conquista.closest("[role=status]");
    expect(regiao).toHaveTextContent(/^Você chegou ao nível 2Conquista desbloqueada: Desapego · , \+500 XPVer no Perfil$/);
    expect(within(conquista).getByText("·")).toHaveAttribute("aria-hidden", "true");
  });

  it("mudarStatus_ConcluiECompletaUmaQuest_AvisaAQuestComOVerEmQuests", async () => {
    // Arrange: 500 de Duna, 500 da quest e 500 da Missão Cumprida (docs/features/ql-07-quests-e-metas.feature)
    desenhar("quero", {
      xp: { antes: 3500, depois: 5000, conquistas: ["missao-cumprida"], quests: [{ titulo: "Concluir 2 filmes em 7 dias", xp: 500 }] },
    });
    const lista = await abrirALista();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert: o número é o XP do filme; a quest e a conquista vêm embaixo, cada uma com o seu
    const quest = (await screen.findByText(/^Quest completada/)).closest("li") as HTMLElement;
    expect(quest).toHaveTextContent("Quest completada: Concluir 2 filmes em 7 dias · , +500 XP");
    expect(within(quest).getByText("·")).toHaveAttribute("aria-hidden", "true");
    const regiao = quest.closest("[role=status]");
    expect(within(regiao as HTMLElement).getByText("+500 XP", { selector: ".aviso-de-xp-numero" })).toBeVisible();
    expect(within(regiao as HTMLElement).getByRole("link", { name: "Ver em Quests" })).toHaveAttribute("href", "/quests#historico");
    expect(within(regiao as HTMLElement).getByText(/Missão Cumprida/)).toBeVisible();
  });

  it("mudarStatus_ConcluiECompletaAMeta_AvisaAMetaComOVerEmQuests", async () => {
    // Arrange: 500 do filme e 7.500 da meta (docs/features/ql-07-quests-e-metas.feature)
    desenhar("quero", { xp: { antes: 50000, depois: 58000, metas: [{ titulo: "Assistir 30 filmes", xp: 7500 }] } });
    const lista = await abrirALista();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert
    const meta = (await screen.findByText(/^Meta completada/)).closest("li") as HTMLElement;
    expect(meta).toHaveTextContent("Meta completada: Assistir 30 filmes · , +7.500 XP");
    const regiao = meta.closest("[role=status]");
    expect(within(regiao as HTMLElement).getByText("+500 XP", { selector: ".aviso-de-xp-numero" })).toBeVisible();
    expect(within(regiao as HTMLElement).getByRole("link", { name: "Ver em Quests" })).toHaveAttribute("href", "/quests");
  });

  it("mudarStatus_MudaSemMexerNoXp_ApagaOAvisoAnterior", async () => {
    // Arrange: concluir deu XP; depois, uma mudança que não mexe no XP
    const { mudar } = desenhar("quero", { xp: { antes: 0, depois: 1500 } });
    await userEvent.click((await abrirALista()).getByRole("button", { name: "Concluído" }));
    await screen.findByText("+1.500 XP");
    mudar.mockResolvedValue({ xp: { antes: 1500, depois: 1500 } });

    // Act
    await userEvent.click((await abrirALista()).getByRole("button", { name: "Abandonado" }));

    // Assert: o aviso mostra sempre a última mudança
    await screen.findByText("Status mudado para Abandonado.");
    expect(screen.queryByText("+1.500 XP")).not.toBeInTheDocument();
  });

  it("mudarStatus_SemOXpNaResposta_MudaSemAviso", async () => {
    // Arrange: o banco não respondeu o XP, mas a mudança foi gravada
    desenhar("quero", {});
    const lista = await abrirALista();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert
    await screen.findByText("Status mudado para Concluído.");
    expect(screen.queryByText(/XP/)).not.toBeInTheDocument();
  });
});

// Critérios em docs/features/ql-10-progresso.feature ("concluir pela ficha pede confirmação").
describe("MudarStatus, em andamento", () => {
  it("mudarStatus_LivroLendo_SemConcluidoNaLista", async () => {
    // Arrange
    desenhar("em_andamento");

    // Act
    const lista = await abrirALista();

    // Assert: concluir é pelo botão "Concluir livro", que pergunta antes
    expect(lista.getAllByRole("button").map((opcao) => opcao.textContent)).toEqual(["Quero", "Pausado", "Abandonado"]);
  });
});
