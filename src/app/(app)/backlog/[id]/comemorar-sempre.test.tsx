import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import * as audio from "@/lib/som/som";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { ConcluirEAvaliar } from "./Concluir";
import { MudarStatus } from "./MudarStatus";
import { Progresso } from "./Progresso";

vi.mock("@/lib/backlog/acoes", () => ({
  darNotaAoItem: vi.fn(),
  mudarStatusDoItem: vi.fn(),
  verDeNovoOItem: vi.fn(),
  desfazerVerDeNovoDoItem: vi.fn(),
  registrarPaginaDoItem: vi.fn(),
  registrarEpisodioDoItem: vi.fn(),
  maisUmEpisodioDoItem: vi.fn(),
  voltarOProgressoDoItem: vi.fn(),
}));
vi.mock("./CompartilharNosStories", () => ({ CompartilharNosStories: () => null }));
vi.mock("@/lib/som/som", async (original) => {
  const som = await original<typeof import("@/lib/som/som")>();
  return { ...som, liberarOSom: vi.fn() };
});

/** A ficha de Matrix, com os quatro jeitos de mexer no item. O servidor, de mentira, dá o XP. */
function Ficha({ comeca, nota, xp }: { comeca: StatusDoItem; nota: number | null; xp: MudancaDeXp }) {
  const [status, setStatus] = useState(comeca);
  const item = { id: "tmdb-filme-603", midia: "filme" as const, titulo: "Matrix", status, nota };
  const mudar = async (_: string, para: StatusDoItem) => {
    setStatus(para);
    return { xp };
  };
  return (
    <AvisoDeXpDaPagina>
      <ConcluirEAvaliar item={item} concluir={mudar} dar={async () => ({ xp })} rever={async () => ({ sessao: { nova: true, dia: "2026-08-12", xp } })} />
      <MudarStatus item={item} mudar={mudar} />
    </AvisoDeXpDaPagina>
  );
}

/** A ficha de uma série em T1 E2, com 3 episódios na temporada 1. */
function FichaDaSerie({ xp, maisUm = async () => ({ xp }) }: { xp?: MudancaDeXp; maisUm?: () => Promise<object> }) {
  const progresso = { midia: "serie" as const, onde: { temporada: 1, episodio: 2 }, episodios: [3, 3] };
  const item = { id: "tmdb-serie-990000001", midia: "serie" as const, titulo: "Ilha de Vidro", status: "em_andamento" as const, nota: null, progresso };
  return (
    <AvisoDeXpDaPagina>
      <Progresso item={item} status={null} maisUm={maisUm} />
      <ConcluirEAvaliar item={item} />
      <MudarStatus item={item} />
    </AvisoDeXpDaPagina>
  );
}

const terminarATemporada = () => userEvent.click(screen.getByRole("button", { name: "Marcar T1 E3 como visto" }));

async function pelaLista(opcao: string) {
  await userEvent.click(screen.getByRole("button", { name: "Mudar status" }));
  await userEvent.click(within(screen.getByRole("list", { name: "Mudar para" })).getByRole("button", { name: opcao }));
}

async function peloBotao() {
  await userEvent.click(screen.getByRole("button", { name: "Marcar como assistido" }));
  await userEvent.click(screen.getByRole("button", { name: /^Confirmar \+/ }));
}

const darANota = () => userEvent.click(screen.getByRole("radio", { name: "4 estrelas e meia" }));
const assistirDeNovo = () => userEvent.click(screen.getByRole("button", { name: "Assisti de novo" }));

// A regra "ganhar XP comemora sempre" de docs/features/ql-04-concluir-e-avaliar.feature, pedida pelo
// Renato em 16/12/2026. Cada jeito de ganhar XP na ficha é uma linha aqui.
describe("ganhar XP na ficha comemora sempre", () => {
  const sons = { carimbo: vi.spyOn(audio.som, "carimbo"), pouso: vi.spyOn(audio.som, "pouso") };
  beforeEach(() => {
    vi.mocked(audio.liberarOSom).mockClear();
    Object.values(sons).forEach((som) => som.mockClear());
  });
  afterEach(() => vi.useRealTimers());

  it.each<[string, StatusDoItem, () => Promise<void>, string, MudancaDeXp]>([
    ["ConcluirPeloBotao", "em_andamento", peloBotao, "Filme concluído", { antes: 800, depois: 1300 }],
    ["ConcluirPelaListaDeQuero", "quero", () => pelaLista("Concluído"), "Filme concluído", { antes: 800, depois: 1300 }],
    ["ConcluirPelaListaDePausado", "pausado", () => pelaLista("Concluído"), "Filme concluído", { antes: 800, depois: 1300 }],
    ["ConcluirPelaListaDeAbandonado", "abandonado", () => pelaLista("Concluído"), "Filme concluído", { antes: 800, depois: 1300 }],
    ["PrimeiraNotaDepois", "concluido", darANota, "Primeira nota", { antes: 800, depois: 1000 }],
  ])("ficha_%s_ABarraONivelNovoEOSom", async (_cenario, comeca, agir, titulo, xp) => {
    // Arrange: 800 XP, no nível 1; a ação leva ao nível 2, que começa em 1.000
    render(<Ficha comeca={comeca} nota={null} xp={xp} />);

    // Act
    await agir();

    // Assert: uma comemoração só, com a barra do nível novo, e nenhum aviso parado
    const caixa = (await screen.findByRole("heading", { name: titulo })).closest<HTMLElement>(".comemoracao")!;
    expect(document.querySelectorAll(".comemoracao")).toHaveLength(1);
    expect(caixa.querySelector(".comemoracao-nivel")).toHaveTextContent("Você chegou ao nível 2");
    expect(caixa.querySelector(".comemoracao-barra-agora")).toBeInTheDocument();
    expect(document.querySelector(".aviso-de-xp")).not.toBeInTheDocument();
    await waitFor(() => expect(sons.carimbo).toHaveBeenCalledTimes(1));
    expect(sons.pouso).toHaveBeenCalledTimes(1);
  });

  // Quem descobre é o servidor, e todos os jeitos de ganhar XP passam pela mesma cena (QL-06).
  it.each<[string, StatusDoItem, () => Promise<void>, string, MudancaDeXp, string]>([
    ["ConcluirPeloBotao", "em_andamento", peloBotao, "Filme concluído", { antes: 800, depois: 2300 }, "500 do filme e 1.000 da conquista."],
    ["ConcluirPelaListaDeQuero", "quero", () => pelaLista("Concluído"), "Filme concluído", { antes: 800, depois: 2300 }, "500 do filme e 1.000 da conquista."],
    ["ConcluirPelaListaDePausado", "pausado", () => pelaLista("Concluído"), "Filme concluído", { antes: 800, depois: 2300 }, "500 do filme e 1.000 da conquista."],
    ["ConcluirPelaListaDeAbandonado", "abandonado", () => pelaLista("Concluído"), "Filme concluído", { antes: 800, depois: 2300 }, "500 do filme e 1.000 da conquista."],
    ["PrimeiraNotaDepois", "concluido", darANota, "Primeira nota", { antes: 800, depois: 2000 }, "200 da nota e 1.000 da conquista."],
    // Rever só dá o XP da conquista, que a telinha já mostra.
    ["AssistirDeNovo", "concluido", assistirDeNovo, "Filme assistido de novo", { antes: 800, depois: 1800 }, "Incomum · +1.000 XP"],
    ["TerminarUmaTemporada", "em_andamento", terminarATemporada, "Temporada terminada", { antes: 800, depois: 1800 }, "Incomum · +1.000 XP"],
  ])("ficha_%sEDescobreUmaConquista_ATelinhaEAMusica", async (_cenario, comeca, agir, titulo, xp, conta) => {
    // Arrange
    const musica = vi.spyOn(audio.som, "musica");
    const obras = [{ midia: "filme" as const, titulo: "Farol de Zinco" }];
    const descobertas = [{ id: "1", nome: "Dois Faróis", frase: "Um pisca. O outro responde.", raridade: "incomum" as const, xp: 1000, obras }];
    render(agir === terminarATemporada ? <FichaDaSerie xp={{ ...xp, descobertas }} /> : <Ficha comeca={comeca} nota={null} xp={{ ...xp, descobertas }} />);

    // Act
    await agir();

    // Assert: uma comemoração só, a telinha por cima dela, e a música no lugar dos sons soltos
    const telinha = await screen.findByRole("dialog", { name: "Conquista desbloqueada Dois Faróis" });
    expect(telinha).toHaveTextContent(conta);
    expect(document.querySelectorAll(".comemoracao")).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Som", hidden: true })).toHaveLength(1);
    expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument();
    await waitFor(() => expect(musica).toHaveBeenCalledTimes(1));
    expect(sons.carimbo).not.toHaveBeenCalled();
    musica.mockRestore();
  });

  // O celular só libera o som dentro do toque: esperar a resposta do servidor seria tarde demais.
  it("ficha_EscolheConcluidoNaLista_OSomSeLiberaAntesDeOServidorResponder", async () => {
    // Arrange
    let responder!: (resposta: object) => void;
    const mudar = vi.fn(() => new Promise<object>((resolver) => (responder = resolver)));
    render(
      <AvisoDeXpDaPagina>
        <MudarStatus item={{ id: "tmdb-filme-603", midia: "filme", status: "quero", nota: null }} mudar={mudar} />
      </AvisoDeXpDaPagina>,
    );

    // Act
    await pelaLista("Concluído");

    // Assert
    expect(audio.liberarOSom).toHaveBeenCalled();
    expect(vi.mocked(audio.liberarOSom).mock.invocationCallOrder[0]).toBeLessThan(mudar.mock.invocationCallOrder[0]);
    await act(async () => responder({}));
  });

  it("ficha_MarcaOEpisodio_OSomSeLiberaAntesDeOServidorResponder", async () => {
    // Arrange
    let responder!: (resposta: object) => void;
    const maisUm = vi.fn(() => new Promise<object>((resolver) => (responder = resolver)));
    render(<FichaDaSerie maisUm={maisUm} />);

    // Act
    await terminarATemporada();

    // Assert
    expect(audio.liberarOSom).toHaveBeenCalled();
    expect(vi.mocked(audio.liberarOSom).mock.invocationCallOrder[0]).toBeLessThan(maisUm.mock.invocationCallOrder[0]);
    await act(async () => responder({}));
  });

  it("ficha_PrimeiraNotaDepois_OFocoFicaNasEstrelas", async () => {
    // Arrange
    render(<Ficha comeca="concluido" nota={null} xp={{ antes: 800, depois: 1000 }} />);

    // Act
    await darANota();

    // Assert: quem usa o teclado continua nas estrelas, e o leitor de tela ouve tudo na situação
    await screen.findByRole("heading", { name: "Primeira nota" });
    expect(screen.getByRole("radio", { name: "4 estrelas e meia" })).toHaveFocus();
    const situacao = within(screen.getByRole("group", { name: "Sua nota" })).getByRole("status");
    await waitFor(() => expect(situacao).toHaveTextContent("Nota salva+200 XP, Você chegou ao nível 2"));
  });

  it("ficha_DesmarcarAConclusao_AvisoParadoSemSom", async () => {
    // Arrange: perder XP não se comemora
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    render(<Ficha comeca="concluido" nota={null} xp={{ antes: 1300, depois: 800 }} />);

    // Act
    await pelaLista("Desmarcar conclusão");
    await userEvent.click(screen.getByRole("button", { name: "Desmarcar" }));

    // Assert
    expect((await screen.findByText("−500 XP")).closest("[role=status]")).toHaveTextContent("−500 XP, Você voltou ao nível 1");
    expect(document.querySelector(".comemoracao")).not.toBeInTheDocument();
    await act(async () => {});
    expect(sons.carimbo).not.toHaveBeenCalled();
  });
});

// O botão de desligar fica sempre à vista onde algo toca, e nunca em dobro.
describe("o botão do som na ficha", () => {
  it("ficha_AbertaJaConcluida_OBotaoDoSomJuntoDasEstrelas", () => {
    // Act
    render(<Ficha comeca="concluido" nota={9} xp={{ antes: 0, depois: 0 }} />);

    // Assert
    expect(screen.getByRole("button", { name: "Som" })).toHaveAttribute("aria-pressed", "true");
  });

  it("ficha_Comemorando_UmBotaoSoNaCaixa", async () => {
    // Arrange
    render(<Ficha comeca="quero" nota={null} xp={{ antes: 800, depois: 1300 }} />);

    // Act
    await pelaLista("Concluído");

    // Assert
    const caixa = (await screen.findByRole("heading", { name: "Filme concluído" })).closest<HTMLElement>(".comemoracao")!;
    expect(screen.getAllByRole("button", { name: "Som" })).toEqual([within(caixa).getByRole("button", { name: "Som" })]);
  });
});
