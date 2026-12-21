import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { RespostaDaMudanca } from "@/lib/backlog/acoes";
import { premioDeTeste } from "@/lib/quests/premio-de-teste";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { ConcluirEAvaliar } from "./Concluir";
import { LinhaDoStatus } from "./LinhaDoStatus";
import { MudarStatus } from "./MudarStatus";

vi.mock("@/lib/backlog/acoes", () => ({ darNotaAoItem: vi.fn(), mudarStatusDoItem: vi.fn(), mudarDataDoItem: vi.fn(), verDeNovoOItem: vi.fn(), desfazerVerDeNovoDoItem: vi.fn() }));
vi.mock("./CompartilharNosStories", () => ({ CompartilharNosStories: () => null }));

/** O MudarStatus de Duna, um livro, com o XP da página em volta. */
function desenhar(status: StatusDoItem, resposta: RespostaDaMudanca = {}, nota: number | null = null) {
  const mudar = vi.fn().mockResolvedValue(resposta);
  render(
    <AvisoDeXpDaPagina>
      <MudarStatus item={{ id: "ol-OL893415W", status, midia: "livro", nota }} mudar={mudar} />
    </AvisoDeXpDaPagina>,
  );
  return { mudar };
}

/** A ficha de Duna em Na lista: ao mudar, o status novo chega junto com a resposta, como no app. */
function desenharAFicha(resposta: RespostaDaMudanca) {
  const mudar = vi.fn().mockResolvedValue(resposta);
  function Ficha() {
    const [status, setStatus] = useState<StatusDoItem>("quero");
    const item = { id: "ol-OL893415W", titulo: "Duna", status, midia: "livro" as const, nota: null };
    const mudarNaFicha = (id: string, para: StatusDoItem) => {
      setStatus(para);
      return mudar(id, para);
    };
    return (
      <AvisoDeXpDaPagina>
        <ConcluirEAvaliar item={item} />
        <MudarStatus item={item} mudar={mudarNaFicha} />
      </AvisoDeXpDaPagina>
    );
  }
  render(<Ficha />);
  return { mudar };
}

/** Escolhe "Desmarcar conclusão" e devolve a pergunta que abriu. */
async function pedirParaDesmarcar() {
  const lista = aFileira();
  await userEvent.click(lista.getByRole("button", { name: "Desmarcar conclusão" }));
  return screen.getByRole("dialog", { name: "Desmarcar conclusão" });
}

/** As opções de status, sempre à vista na ficha. */
function aFileira() {
  return within(screen.getByRole("list", { name: "Status" }));
}

/** O nome das opções, com a de agora entre colchetes: "[Na lista]", "Lendo"… */
function nomesNaFileira() {
  return aFileira()
    .getAllByRole("button")
    .map((opcao) => (opcao.getAttribute("aria-pressed") === "true" ? `[${opcao.textContent}]` : opcao.textContent));
}

// Critérios em docs/features/ql-04-backlog.feature ("Mudar o status na página do item").
describe("MudarStatus", () => {
  // Uma linha por status, com as transições da tabela das regras do jogo. De Na lista e de Abandonado não
  // dá para pausar; em andamento, concluir é pelo botão "Marcar como lido", que pergunta antes.
  it.each<[StatusDoItem, string[]]>([
    ["quero", ["[Na lista]", "Lendo", "Concluído", "Abandonado"]],
    ["em_andamento", ["Na lista", "[Lendo]", "Pausado", "Abandonado"]],
    ["pausado", ["Na lista", "Lendo", "[Pausado]", "Concluído", "Abandonado"]],
    ["concluido", ["[Concluído]", "Desmarcar conclusão"]],
    ["abandonado", ["Na lista", "Lendo", "Concluído", "[Abandonado]"]],
  ])("mudarStatus_LivroEm_%s_AsOpcoesAVistaComODeAgoraDestacado", (status, esperado) => {
    // Arrange
    desenhar(status);

    // Act
    const nomes = nomesNaFileira();

    // Assert
    expect(nomes).toEqual(esperado);
  });

  it("mudarStatus_TocaNoStatusDeAgora_NaoMuda", async () => {
    // Arrange
    const { mudar } = desenhar("quero");

    // Act
    await userEvent.click(aFileira().getByRole("button", { name: "Na lista" }));

    // Assert
    expect(mudar).not.toHaveBeenCalled();
  });

  it("mudarStatus_EscolheLendo_PedeAMudancaEAvisa", async () => {
    // Arrange
    const { mudar } = desenhar("quero");
    const lista = aFileira();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Lendo" }));

    // Assert
    expect(mudar).toHaveBeenCalledWith("ol-OL893415W", "em_andamento");
    expect(await screen.findByText("Status mudado para Lendo.")).toBeInTheDocument();
  });

  it("mudarStatus_EnquantoGrava_AEscolhaApareceNaHoraEUmSegundoToqueNaoMuda", async () => {
    // Arrange: o servidor ainda não respondeu
    const servidor = Promise.withResolvers<RespostaDaMudanca>();
    const mudar = vi.fn(() => servidor.promise);
    const item = { id: "ol-OL893415W", status: "quero" as const, midia: "livro" as const, nota: null, statusDesde: "2026-12-05T13:00:00+00:00", dataDoStatus: null };
    render(
      <AvisoDeXpDaPagina>
        <LinhaDoStatus item={item} />
        <MudarStatus item={item} mudar={mudar} />
      </AvisoDeXpDaPagina>,
    );

    // Act
    await userEvent.click(aFileira().getByRole("button", { name: "Lendo" }));
    await userEvent.click(aFileira().getByRole("button", { name: "Abandonado" }));

    // Assert: a fileira e a linha já mostram o status novo
    expect(nomesNaFileira()).toEqual(["Na lista", "[Lendo]", "Pausado", "Abandonado"]);
    expect(screen.getByText("Lendo · salvando…")).toBeInTheDocument();
    expect(mudar).toHaveBeenCalledTimes(1);

    // Act: o servidor recusa
    servidor.resolve({ erro: "Não deu para mudar o status agora. Tente de novo." });

    // Assert: tudo volta ao que está gravado
    await screen.findByRole("alert");
    await vi.waitFor(() => expect(nomesNaFileira()).toEqual(["[Na lista]", "Lendo", "Concluído", "Abandonado"]));
    expect(screen.getByText("Na lista · desde 5 de dezembro")).toBeInTheDocument();
  });

  it("mudarStatus_ServidorRecusou_AvisaEContinuaNoStatusDeAntes", async () => {
    // Arrange
    desenhar("quero", { erro: "Não deu para mudar o status agora. Tente de novo." });
    const lista = aFileira();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para mudar o status agora. Tente de novo.");
    await vi.waitFor(() => expect(nomesNaFileira()[0]).toBe("[Na lista]"));
  });

  it("mudarStatus_Mudou_OFocoFicaNaOpcaoEscolhida", async () => {
    // Arrange
    desenharAFicha({});
    const lista = aFileira();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Lendo" }));

    // Assert
    await screen.findByText("Status mudado para Lendo.");
    const lendo = aFileira().getByRole("button", { name: "Lendo" });
    expect(lendo).toHaveFocus();
    expect(lendo).toHaveAttribute("aria-pressed", "true");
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
// Ganhar XP comemora como em qualquer outro caminho (comemorar-sempre.test.tsx); perder, só avisa.
describe("MudarStatus, o XP da mudança", () => {
  it("mudarStatus_Conclui_OFocoNoResultadoComOXpEONivel", async () => {
    // Arrange: de 500 para 2.000 XP, do nível 1 para o 2
    desenharAFicha({ xp: { antes: 500, depois: 2000 } });
    const lista = aFileira();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert: o leitor de tela lê o resultado com o mesmo que se vê
    const resultado = await screen.findByRole("heading", { name: "Livro concluído" });
    // O foco chega num efeito, logo depois de o título aparecer.
    await vi.waitFor(() => expect(resultado).toHaveFocus());
    expect(resultado).toHaveAccessibleDescription("+1.500 XP, Você chegou ao nível 2");
  });

  it("mudarStatus_ConcluiECompletaUmaQuest_AQuestNaCaixaComOVerEmQuests", async () => {
    // Arrange: 1.500 de Duna e 500 da quest (docs/features/ql-07-quests-e-metas.feature)
    desenharAFicha({
      xp: { antes: 3500, depois: 5500, quests: [premioDeTeste({ titulo: "Concluir 2 livros em 7 dias", xp: 500 })] },
    });
    const lista = aFileira();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert: o número é o XP do livro; a quest vem embaixo, com o seu
    await screen.findByRole("heading", { name: "Livro concluído" });
    expect(document.querySelector(".comemoracao-xp")).toHaveTextContent("+1.500 XP");
    const premios = [...document.querySelectorAll(".comemoracao-premio")].map((premio) => premio.textContent);
    expect(premios).toEqual(["Quest completadaConcluir 2 livros em 7 dias+500 XP"]);
    expect(screen.getByRole("link", { name: "Ver em Quests" })).toHaveAttribute("href", "/quests#historico");
  });

  it("mudarStatus_ConcluiECompletaAMeta_AMetaNaCaixaComOVerEmQuests", async () => {
    // Arrange: 1.500 do livro e 7.500 da meta (docs/features/ql-07-quests-e-metas.feature)
    desenharAFicha({ xp: { antes: 50000, depois: 59000, metas: [premioDeTeste({ titulo: "Ler 10 livros", xp: 7500, ano: 2026 })] } });
    const lista = aFileira();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert
    await screen.findByRole("heading", { name: "Livro concluído" });
    expect(document.querySelector(".comemoracao-xp")).toHaveTextContent("+1.500 XP");
    expect(document.querySelector(".comemoracao-premio")).toHaveTextContent("Meta completadaLer 10 livros+7.500 XP");
    expect(screen.getByRole("link", { name: "Ver em Quests" })).toHaveAttribute("href", "/quests");
  });

  it("mudarStatus_SemOXpNaResposta_MudaSemAviso", async () => {
    // Arrange: o banco não respondeu o XP, mas a mudança foi gravada
    desenhar("quero", {});
    const lista = aFileira();

    // Act
    await userEvent.click(lista.getByRole("button", { name: "Concluído" }));

    // Assert
    await screen.findByText("Status mudado para Concluído.");
    expect(screen.queryByText(/XP/)).not.toBeInTheDocument();
  });
});

// Documento de ajustes de UX, 17/12/2026: a ação responde na hora em todos os lugares que mostram o dado.
describe("MudarStatus, enquanto outro botão da ficha conclui", () => {
  it("concluir_PeloMarcarComoEEnquantoGrava_ALinhaEAFileiraJaMostramConcluido", async () => {
    // Arrange: o servidor ainda não respondeu
    const servidor = Promise.withResolvers<RespostaDaMudanca>();
    const concluir = vi.fn(() => servidor.promise);
    const mudar = vi.fn();
    const item = { id: "igdb-113112", titulo: "Hades", status: "em_andamento" as const, midia: "jogo" as const, nota: null, statusDesde: "2026-12-05T13:00:00+00:00", dataDoStatus: null };
    render(
      <AvisoDeXpDaPagina>
        <LinhaDoStatus item={item} />
        <ConcluirEAvaliar item={item} concluir={concluir} />
        <MudarStatus item={item} mudar={mudar} />
      </AvisoDeXpDaPagina>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Marcar como jogado" }));

    // Act: confirma e, antes da resposta, toca na fileira
    await userEvent.click(screen.getByRole("button", { name: "Confirmar +2.000 XP" }));
    await userEvent.click(aFileira().getByRole("button", { name: "Desmarcar conclusão" }));

    // Assert
    expect(screen.getByText("Concluído · salvando…")).toBeInTheDocument();
    expect(nomesNaFileira()).toEqual(["[Concluído]", "Desmarcar conclusão"]);
    expect(mudar).not.toHaveBeenCalled();

    // Act: o servidor recusa
    servidor.resolve({ erro: "Não deu para mudar o status agora. Tente de novo." });

    // Assert: tudo volta ao que está gravado
    await screen.findByRole("alert");
    await vi.waitFor(() => expect(screen.getByText("Jogando · desde 5 de dezembro")).toBeInTheDocument());
  });
});
