import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { montarPartitura } from "@/lib/conquistas/partitura";
import type { ConquistaDeAgora } from "@/lib/conquistas/tela";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { premioDeTeste } from "@/lib/quests/premio-de-teste";
import { som } from "@/lib/som/som";
import { Comemoracao } from "./Comemoracao";

// A descoberta na ficha (docs/features/ql-06-conquistas.feature). Todas as conquistas são inventadas.
const FAROIS: ConquistaDeAgora = {
  id: "1",
  nome: "Dois Faróis",
  frase: "Um pisca. O outro responde.",
  raridade: "incomum",
  xp: 1000,
  obras: [
    { midia: "filme", titulo: "Farol de Zinco" },
    { midia: "livro", titulo: "Farol de Sal" },
  ],
};
const PORTAS: ConquistaDeAgora = { id: "2", nome: "Três Portas", frase: "Todas davam para o mesmo lugar.", raridade: "rara", xp: 1500, obras: [{ midia: "jogo", titulo: "Porta Leste" }] };
const FAROL: ConquistaDeAgora = { id: "3", nome: "O Último Farol", frase: "Depois dele, só o mar.", raridade: "lendaria", xp: 5000, obras: [{ midia: "serie", titulo: "Ilha de Vidro" }] };

/** De 115.000 para 120.500 XP: o nível 16 começa em 120.000. */
const LENDARIA: MudancaDeXp = { antes: 115_000, depois: 120_500, descobertas: [FAROL] };

function desenhar(xp: MudancaDeXp) {
  const ficha = (nota: MudancaDeXp | null) => <Comemoracao midia="filme" titulo="Filme concluído" conclusao={{ xp, nota }} />;
  const { rerender } = render(ficha(null));
  return { chegaANota: (nota: MudancaDeXp) => rerender(ficha(nota)) };
}

const caixa = () => document.querySelector<HTMLElement>(".comemoracao")!;
const telinha = () => screen.queryByRole("dialog");
const naCaixa = () => caixa().querySelector<HTMLButtonElement>(".descoberta-na-caixa")!;

afterEach(() => vi.restoreAllMocks());

// O jsdom não anima, como quem pede menos movimento: tudo aparece pronto.
describe("TelinhaDaConquista, com a tela parada", () => {
  it("telinha_OFilmeDescobreUma_TudoNumaVezEASomaUmaVezSo", async () => {
    // Act
    desenhar(LENDARIA);

    // Assert: a telinha diz tudo, e o título da caixa não repete
    const aberta = await screen.findByRole("dialog", { name: "Conquista desbloqueada O Último Farol" });
    expect(aberta).toHaveAccessibleDescription("+500 XP, Você chegou ao nível 16, Conquista desbloqueada: O Último Farol, Lendária, +5.000 XP");
    expect(screen.getByRole("heading", { name: "O Último Farol" })).toHaveFocus();
    expect(screen.getByRole("heading", { name: "Filme concluído" })).not.toHaveAccessibleDescription();
    expect(aberta.querySelector(".telinha-raridade")).toHaveTextContent("Lendária · +5.000 XP");
    expect(aberta).toHaveTextContent("Depois dele, só o mar.");
    expect(aberta.querySelector(".comemoracao-nivel")).toHaveTextContent(/^16Nível 16.*500 de 16\.000 XP$/);
    expect(aberta.querySelector(".telinha-soma")).toHaveTextContent("500 do filme e 5.000 da conquista. +5.500 XP no total");
    expect(caixa().querySelector(".comemoracao-xp")).toHaveTextContent("+500 XP");
    expect(aberta).toHaveAttribute("data-fase", "auge");
    expect(aberta.querySelector(".telinha-fagulha, .telinha-poeira, .telinha-anel")).not.toBeInTheDocument();
  });

  it("telinha_OXpVeioSoDaConquista_SemASoma", async () => {
    // Act
    desenhar({ antes: 0, depois: 1000, descobertas: [FAROIS] });

    // Assert
    expect((await screen.findByRole("dialog")).querySelector(".telinha-soma")).not.toBeInTheDocument();
  });

  it("telinha_ComoDesbloqueei_MostraEEscondeAsObras", async () => {
    // Arrange
    desenhar({ antes: 0, depois: 1500, descobertas: [FAROIS] });
    const como = within(await screen.findByRole("dialog")).getByRole("button", { name: "Como desbloqueei?" });
    expect(screen.queryByText("Farol de Zinco")).not.toBeInTheDocument();

    // Act
    await userEvent.click(como);

    // Assert
    expect(como).toHaveAttribute("aria-expanded", "true");
    expect(within(telinha()!).getAllByRole("listitem").map((obra) => obra.textContent)).toEqual(["Farol de Zinco Filme", "Farol de Sal Livro"]);
    await userEvent.click(como);
    expect(screen.queryByText("Farol de Zinco")).not.toBeInTheDocument();
  });

  it("telinha_DuasDeUmaVez_UmaTelinhaSoComASomaDasDuas", async () => {
    // Act
    desenhar({ antes: 0, depois: 3000, descobertas: [PORTAS, FAROIS] });

    // Assert
    const aberta = await screen.findByRole("dialog", { name: "2 conquistas desbloqueadas +2.500 XP" });
    expect(document.querySelectorAll("dialog")).toHaveLength(1);
    expect(within(aberta).getAllByRole("heading", { level: 3 }).map((nome) => nome.textContent)).toEqual(["Três Portas", "Dois Faróis"]);
    expect([...aberta.querySelectorAll(".telinha-lista-xp")].map((xp) => xp.textContent)).toEqual(["Rara · +1.500 XP", "Incomum · +1.000 XP"]);
    expect(aberta.querySelector(".telinha-soma")).toHaveTextContent("500 do filme e 2.500 das conquistas. +3.000 XP no total");
    await userEvent.click(within(aberta).getByRole("button", { name: "Como desbloqueei?" }));
    for (const obra of ["Porta Leste", "Farol de Zinco", "Farol de Sal"]) expect(within(aberta).getByText(obra)).toBeInTheDocument();
    expect(naCaixa()).toHaveAccessibleName("2 conquistas Ver cada uma +2.500 XP");
  });

  // O celular pode levar até 0,4 s para liberar o som, e a telinha já está na tela.
  it("telinha_FechaAntesDeAMusicaComecar_AMusicaNaoToca", async () => {
    // Arrange
    let comecar!: (relogio: () => number) => void;
    vi.spyOn(som, "musica").mockReturnValue(new Promise((resolver) => (comecar = resolver)));
    desenhar(LENDARIA);
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Continuar" }));
    const calar = vi.spyOn(som, "calar");

    // Act
    await act(async () => comecar(() => 0));

    // Assert
    expect(calar).toHaveBeenCalledTimes(1);
    expect(telinha()).not.toBeInTheDocument();
  });

  it("telinha_AbreDeNovoPelaCaixa_ParadaEEmSilencio", async () => {
    // Arrange
    const musica = vi.spyOn(som, "musica");
    desenhar(LENDARIA);
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Continuar" }));
    expect(telinha()).not.toBeInTheDocument();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Conquista Lendária O Último Farol +5.000 XP" }));

    // Assert: só a conquista, sem o nível nem a soma, que já passaram
    expect(telinha()).toHaveTextContent("Depois dele, só o mar.");
    expect(telinha()).not.toHaveAccessibleDescription();
    expect(telinha()!.querySelector(".telinha-nivel")).not.toBeInTheDocument();
    await userEvent.click(within(telinha()!).getByRole("button", { name: "Voltar" }));
    expect(telinha()).not.toBeInTheDocument();
    expect(musica).toHaveBeenCalledTimes(1);
  });

  it("telinha_APrimeiraNotaDescobre_ATelinhaDaNota", async () => {
    // Arrange
    const { chegaANota } = desenhar({ antes: 800, depois: 1300 });
    expect(telinha()).not.toBeInTheDocument();

    // Act
    chegaANota({ antes: 1300, depois: 2500, descobertas: [FAROIS] });

    // Assert
    const aberta = await screen.findByRole("dialog", { name: "Conquista desbloqueada Dois Faróis" });
    expect(aberta.querySelector(".telinha-soma")).toHaveTextContent("200 da nota e 1.000 da conquista. +1.200 XP no total");
    expect(aberta.querySelector(".comemoracao-nivel")).toHaveTextContent("1.500 de 2.000 XP");
  });
});

describe("TelinhaDaConquista, com movimento", () => {
  beforeEach(() => {
    Element.prototype.animate = vi.fn(() => ({ cancel: () => {} }) as Animation);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(Element.prototype, "animate");
  });

  const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const { momentos, auge, fim } = montarPartitura({ antes: 115_000, acao: 500, premios: [], descobertas: [FAROL] });
  const instante = (tipo: string) => momentos.find((momento) => momento.tipo === tipo)!.em * 1000;

  /** Aparece o escuro, com a música a caminho. A folga é a da música e a de um quadro da tela. */
  const FOLGA = 600;

  it("descoberta_DoCarimboAEstrela_CadaParteNaSuaVezComUmaMusicaSo", async () => {
    // Arrange
    const sons = { musica: vi.spyOn(som, "musica"), carimbo: vi.spyOn(som, "carimbo"), nivel: vi.spyOn(som, "nivel") };
    desenhar(LENDARIA);
    expect(caixa()).toHaveAttribute("data-animando");
    expect(naCaixa()).toBeDisabled();
    expect(telinha()).not.toBeInTheDocument();

    // Act: até o nível novo, que aqui passa por dentro da telinha
    await passar(instante("nivel") + FOLGA);

    // Assert
    expect(telinha()).toBeInTheDocument();
    expect(telinha()!.querySelector(".subida-de-nivel")).toHaveTextContent("Nível16");
    expect(telinha()).not.toHaveAttribute("data-fase", "auge");

    // No fim, a estrela abriu, e a caixa também está pronta
    await passar((fim - instante("nivel") / 1000) * 1000 + FOLGA);
    expect(telinha()).toHaveAttribute("data-fase", "auge");
    expect(telinha()!.querySelector(".comemoracao-nivel")).toHaveTextContent("500 de 16.000 XP");
    expect(document.querySelector(".subida-de-nivel")).not.toBeInTheDocument();
    expect(caixa()).not.toHaveAttribute("data-animando");
    expect(caixa().querySelector(".comemoracao-xp")).toHaveTextContent("+500 XP");
    expect(naCaixa()).toBeEnabled();
    expect(sons.musica).toHaveBeenCalledTimes(1);
    expect(sons.carimbo).not.toHaveBeenCalled();
    expect(sons.nivel).not.toHaveBeenCalled();
  });

  it("descoberta_FechaNoMeio_CalaOQueFaltaEMostraTudoPronto", async () => {
    // Arrange
    desenhar(LENDARIA);
    await passar(instante("nivel") + FOLGA);
    const calar = vi.spyOn(som, "calar");

    // Act
    act(() => document.querySelector("dialog")!.close());
    await passar(50);

    // Assert
    expect(calar).toHaveBeenCalled();
    expect(telinha()).not.toBeInTheDocument();
    expect(document.querySelector(".subida-de-nivel")).not.toBeInTheDocument();
    expect(caixa()).not.toHaveAttribute("data-animando");
    expect(caixa().querySelector(".comemoracao-nivel")).toHaveTextContent("16Você chegou ao nível 16");
    expect(naCaixa()).toBeEnabled();
    await passar(auge * 1000);
    expect(telinha()).not.toBeInTheDocument();
  });

  it("descoberta_TrocaDeAplicativoAntesDaTelinha_ElaEsperaPronta", async () => {
    // Arrange
    desenhar(LENDARIA);
    await passar(300);
    const calar = vi.spyOn(som, "calar");

    // Act
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await passar(50);

    // Assert
    expect(calar).toHaveBeenCalled();
    expect(telinha()).toHaveAttribute("data-fase", "auge");
    expect(telinha()!.querySelector(".comemoracao-nivel")).toHaveTextContent("500 de 16.000 XP");
  });

  it("descoberta_SaiDaFichaEVolta_SemATelinhaPorCimaESemTocarDeNovo", async () => {
    // Arrange
    const musica = vi.spyOn(som, "musica");
    const ficha = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Comemoracao midia="filme" titulo="Filme concluído" conclusao={{ xp: LENDARIA, nota: null }} />
      </Activity>
    );
    const { rerender } = render(ficha("visible"));
    await passar(instante("nivel") + FOLGA);
    expect(document.querySelector("dialog")!.open).toBe(true);

    // Act
    rerender(ficha("hidden"));
    await passar(100);

    // Assert
    expect(document.querySelector("dialog")!.open).toBe(false);
    rerender(ficha("visible"));
    await passar(auge * 1000);
    expect(telinha()).not.toBeInTheDocument();
    expect(caixa().querySelector(".comemoracao-nivel")).toHaveTextContent("16Você chegou ao nível 16");
    expect(naCaixa()).toBeEnabled();
    expect(musica).toHaveBeenCalledTimes(1);
  });

  it("descoberta_TocarForaLogoQueAbre_SoFechaDepoisDoToqueDuplo", async () => {
    // Arrange
    desenhar(LENDARIA);
    while (!telinha()) await passar(50);

    // Act: o segundo toque de um toque duplo no botão de concluir
    await passar(300);
    fireEvent.click(document.querySelector(".telinha-noite")!);

    // Assert
    expect(telinha()).toBeInTheDocument();
    await passar(600);
    fireEvent.click(document.querySelector(".telinha-noite")!);
    expect(telinha()).not.toBeInTheDocument();
  });

  it("descoberta_NotaComumNoMeio_SomaSoDepoisDeATelinhaFechar", async () => {
    // Arrange: a nota chega logo que o filme bate na caixa
    const { chegaANota } = desenhar(LENDARIA);
    await passar(300);
    chegaANota({ antes: 120_500, depois: 120_700 });
    await passar(fim * 1000 + FOLGA);
    expect(telinha()!.querySelector(".comemoracao-nivel")).toHaveTextContent("500 de 16.000 XP");

    // Act
    act(() => document.querySelector("dialog")!.close());
    await passar(2000);

    // Assert
    expect(caixa().querySelector(".comemoracao-falta")).toHaveTextContent("Faltam 15.300 XP para o nível 17");
    expect(caixa()).not.toHaveAttribute("data-animando");
  });

  it("descoberta_PelaNotaDepoisDaConclusao_SegueNaMesmaCaixaComOsPremiosDela", async () => {
    // Arrange: a conclusão completou uma quest, e já terminou
    const { chegaANota } = desenhar({ antes: 3700, depois: 4700, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 500 })] });
    await passar(6000);
    act(() => screen.getByRole<HTMLDialogElement>("dialog").close());

    // Act
    chegaANota({ antes: 4700, depois: 6900, metas: [premioDeTeste({ titulo: "Assistir 2 filmes", xp: 1000, ano: 2026 })], descobertas: [FAROIS] });
    await passar(50);
    const antesDaVez = caixa().querySelectorAll(".comemoracao-premio[data-por-vir]").length;
    await passar(15_000);

    // Assert
    expect(antesDaVez).toBe(1);
    expect(caixa().querySelectorAll(".comemoracao-premio[data-por-vir]")).toHaveLength(0);
    expect(caixa().querySelector(".comemoracao-xp")).toHaveTextContent("+500 XP");
    expect(telinha()!.querySelector(".comemoracao-nivel")).toHaveTextContent("900 de 4.000 XP");
    expect(caixa()).not.toHaveAttribute("data-animando");
  });
});
