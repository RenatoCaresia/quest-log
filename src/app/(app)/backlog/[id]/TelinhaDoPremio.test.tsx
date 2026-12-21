import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ConquistaDeAgora } from "@/lib/conquistas/tela";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { montarCena } from "@/lib/quests/partitura";
import { obrasDeTeste, premioDeTeste } from "@/lib/quests/premio-de-teste";
import { som } from "@/lib/som/som";
import { Comemoracao } from "./Comemoracao";

// Completar uma quest ou uma meta (docs/features/ql-07-quests-e-metas.feature, "completar uma quest ou
// uma meta tem uma comemoração só dela"). Os títulos e a conquista são inventados.
const QUEST = premioDeTeste({ titulo: "Concluir 3 filmes em 30 dias", xp: 750, quantidade: 3, proximo: { texto: "Criar outra quest", href: "/quests#nova-quest" } });
const META = premioDeTeste({
  titulo: "Ler 24 livros",
  xp: 18_000,
  midia: "livro",
  quantidade: 24,
  ano: 2026,
  obras: obrasDeTeste(24, "livro"),
  fato: "7.412 páginas lidas no ano",
  proximo: { texto: "Criar a meta de 2027", href: "/quests#criar-meta-livro-2027" },
});
const FAROIS: ConquistaDeAgora = { id: "1", nome: "Dois Faróis", frase: "Um pisca. O outro responde.", raridade: "incomum", xp: 1000, obras: [] };

/** O nível 20 vai de 190.000 a 210.000. */
const COM_QUEST: MudancaDeXp = { antes: 190_500, depois: 191_750, quests: [QUEST] };
const COM_META: MudancaDeXp = { antes: 190_500, depois: 209_000, metas: [META] };
const COM_TUDO: MudancaDeXp = { antes: 190_500, depois: 210_750, quests: [QUEST], metas: [META], descobertas: [FAROIS] };

const desenhar = (xp: MudancaDeXp) => render(<Comemoracao midia="filme" titulo="Filme concluído" conclusao={{ xp, nota: null }} />);
const caixa = () => document.querySelector<HTMLElement>(".comemoracao")!;
const telinha = () => screen.queryByRole<HTMLDialogElement>("dialog");
const pecas = () => [...telinha()!.querySelectorAll("[data-peca]")];

afterEach(() => vi.restoreAllMocks());

// O jsdom não anima, como quem pede menos movimento: tudo aparece pronto.
describe("TelinhaDoPremio, com a tela parada", () => {
  it("telinha_CompletaUmaQuest_TudoProntoEDitoDeUmaVez", async () => {
    // Act
    desenhar(COM_QUEST);

    // Assert
    const aberta = await screen.findByRole("dialog", { name: "Quest completada Concluir 3 filmes em 30 dias" });
    expect(aberta).toHaveAccessibleDescription("+500 XP, Quest completada: Concluir 3 filmes em 30 dias, +750 XP");
    expect(screen.getByRole("heading", { name: "Concluir 3 filmes em 30 dias" })).toHaveFocus();
    expect(screen.getByRole("heading", { name: "Filme concluído" })).not.toHaveAccessibleDescription();
    expect(aberta).toHaveAttribute("data-fase", "auge");
    expect(aberta.querySelector("[data-placar]")).toHaveTextContent("3 /de 3");
    expect(aberta.querySelector("[data-fato]")).toHaveTextContent("9 dias antes do prazo");
    expect(aberta.querySelector("[data-xp]")).toHaveTextContent("+750 XP");
    expect(aberta.querySelector(".telinha-soma")).toHaveTextContent("500 do filme e 750 da quest. +1.250 XP no total");
    expect(aberta.querySelector(".comemoracao-nivel")).toHaveTextContent(/^20Nível 20.*1\.750 de 20\.000 XP$/);
    expect(within(aberta).getByRole("link", { name: "Criar outra quest" })).toHaveAttribute("href", "/quests#nova-quest");
  });

  it("telinha_CompletaUmaMeta_OAnoEALombadaDeCadaTitulo", async () => {
    // Act
    desenhar(COM_META);

    // Assert
    const aberta = await screen.findByRole("dialog", { name: "Meta anual completada Ler 24 livros" });
    expect(aberta.querySelector("[data-ano]")).toHaveTextContent("2026");
    expect(aberta.querySelector("[data-placar]")).toHaveTextContent("24 /de 24");
    expect(aberta.querySelector("[data-fato]")).toHaveTextContent("7.412 páginas lidas no ano");
    expect(pecas()).toHaveLength(24);
    expect(pecas()[23]).toHaveTextContent("Título 24");
    expect(within(aberta).getByRole("link", { name: "Criar a meta de 2027" })).toHaveAttribute("href", "/quests#criar-meta-livro-2027");
  });

  it("telinha_MetaDeOitoTitulos_AsCapasDeFrente", async () => {
    // Act
    desenhar({ antes: 0, depois: 2500, metas: [{ ...META, quantidade: 8, xp: 2000, obras: obrasDeTeste(8, "livro") }] });

    // Assert
    await screen.findByRole("dialog");
    expect(pecas()).toHaveLength(8);
    expect(pecas().every((peca) => peca.querySelector(".capa-vhs"))).toBe(true);
  });

  it.each([
    ["Quest", { ...COM_QUEST, quests: [{ ...QUEST, obras: [] }] }, 3],
    ["QuestDeQualquerMidia", { ...COM_QUEST, quests: [{ ...QUEST, midia: null, obras: [] }] }, 3],
    ["Meta", { ...COM_META, metas: [{ ...META, obras: [] }] }, 24],
  ])("telinha_%sSemOsTitulos_OsLugaresContinuam", async (_nome, xp, lugares) => {
    // Act: o banco deu a recompensa, mas não respondeu quando a tela pediu os títulos
    desenhar(xp);

    // Assert
    await screen.findByRole("dialog");
    expect(pecas()).toHaveLength(lugares);
  });

  it("telinha_FaltouUmTitulo_OLugarVazioEDoComeco", async () => {
    // Act
    desenhar({ ...COM_META, metas: [{ ...META, obras: obrasDeTeste(24, "livro").slice(1) }] });

    // Assert: o de agora continua fechando a estante
    await screen.findByRole("dialog");
    expect(pecas()[0]).not.toHaveTextContent("Título");
    expect(pecas()[23]).toHaveTextContent("Título 24");
  });

  it("telinha_QuestMetaEConquista_SoAUltimaAbreEACaixaTemTudo", async () => {
    // Act
    desenhar(COM_TUDO);

    // Assert
    const aberta = await screen.findByRole("dialog");
    expect(aberta).toHaveAccessibleName("Conquista desbloqueada Dois Faróis");
    expect(aberta).toHaveAccessibleDescription(/Quest completada: Concluir 3 filmes em 30 dias, \+750 XP, Meta completada: Ler 24 livros, \+18\.000 XP/);
    expect(caixa().querySelectorAll(".comemoracao-premio:not([data-por-vir])")).toHaveLength(2);
  });

  it("telinha_GiraOCelular_OMeioPassaARolarSoQuandoNaoCabe", async () => {
    // Arrange: em pé, tudo cabe
    let alturaDoTexto = 400;
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => alturaDoTexto);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
    desenhar(COM_QUEST);
    const aberta = await screen.findByRole("dialog");
    const meio = aberta.querySelector(".telinha-rola")!;
    const girar = (width: number, height: number) => act(() => void (Object.assign(window, { innerWidth: width, innerHeight: height }), window.dispatchEvent(new Event("resize"))));
    const emPe = meio.getAttribute("tabindex");

    // Act: deitado, não cabe mais
    alturaDoTexto = 700;
    girar(844, 390);
    const deitado = meio.getAttribute("tabindex");
    alturaDoTexto = 400;
    girar(390, 844);

    // Assert: quem rola também recebe o foco, para rolar pelo teclado
    expect([emPe, deitado, meio.getAttribute("tabindex")]).toEqual([null, "0", null]);
    girar(1024, 768);
  });

  it("telinha_DuasQuestsIguais_CadaUmaComASua", async () => {
    // Arrange: nada impede criar a mesma quest duas vezes
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});

    // Act
    desenhar({ antes: 190_500, depois: 192_500, quests: [QUEST, QUEST] });

    // Assert
    expect(await screen.findByRole("dialog")).toHaveTextContent("500 do filme e 1.500 das quests. +2.000 XP no total");
    expect(caixa().querySelectorAll(".comemoracao-premio")).toHaveLength(2);
    expect(document.querySelectorAll("dialog")).toHaveLength(2);
    expect(erro).not.toHaveBeenCalled();
  });

  it("telinha_Continuar_FechaEDeixaACaixa", async () => {
    // Arrange
    desenhar(COM_QUEST);
    await screen.findByRole("dialog");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Continuar" }));

    // Assert
    expect(telinha()).toBeNull();
    expect(caixa().querySelector(".comemoracao-premio")).toHaveTextContent("Quest completadaConcluir 3 filmes em 30 dias+750 XP");
    expect(screen.getByRole("link", { name: "Ver em Quests" })).toBeInTheDocument();
  });
});

describe("TelinhaDoPremio, com movimento", () => {
  beforeEach(() => {
    // Um navegador que anima, mas sem esperar: o que importa aqui é o roteiro.
    Element.prototype.animate = vi.fn(() => ({}) as Animation);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(Element.prototype, "animate");
  });

  /** Um quadro da tela e o relógio, que começa um instante depois do toque. */
  const FOLGA = 40;
  let relogio = 0;
  beforeEach(() => void (relogio = 0));
  /** Vai até um instante da cena, em segundos. */
  const ate = async (segundos: number) => {
    const falta = segundos * 1000 + FOLGA - relogio;
    relogio += falta;
    await act(() => vi.advanceTimersByTimeAsync(falta));
  };
  const cenaDe = ({ antes, quests = [], metas = [], descobertas = [] }: MudancaDeXp) =>
    montarCena({ antes, acao: 500, premios: [...quests.map((quest) => ({ ...quest, tipo: "quest" as const })), ...metas.map((meta) => ({ ...meta, tipo: "meta" as const }))], descobertas });

  it("telinha_CompletaUmaQuest_CadaTituloNaSuaVezEOUltimoAFecha", async () => {
    // Arrange
    const [{ em, pousos, contar }] = cenaDe(COM_QUEST).palcos;
    desenhar(COM_QUEST);

    // Assert: primeiro, só o filme, na caixa
    await ate(em - 0.2);
    expect(telinha()).toBeNull();
    expect(caixa().querySelector(".comemoracao-xp")).toHaveTextContent("+500 XP");

    // Os lugares vazios, e um título depois do outro
    await ate(em);
    expect(telinha()!.querySelector(".telinha-rotulo")).toHaveTextContent("Side quest");
    expect(telinha()!.querySelector("[data-placar]")).toHaveTextContent("0 /de 3");
    await ate(pousos[1]);
    expect(telinha()!.querySelector("[data-placar]")).toHaveTextContent("2 /de 3");
    expect(pecas().filter((peca) => peca.hasAttribute("data-caiu"))).toHaveLength(2);
    expect(caixa().querySelector(".comemoracao-premio")).toHaveAttribute("data-por-vir");

    // O último fecha a quest, e só então o XP dela conta
    await ate(pousos[2]);
    expect(telinha()).toHaveAttribute("data-fase", "auge");
    expect(telinha()!.querySelector("[data-fato]")).toHaveTextContent("9 dias antes do prazo");
    expect(telinha()!.querySelector("[data-xp]")).toHaveTextContent("+0 XP");
    expect(caixa().querySelector(".comemoracao-premio")).not.toHaveAttribute("data-por-vir");
    await ate(contar.fim + 0.05);
    expect(telinha()!.querySelector("[data-xp]")).toHaveTextContent("+750 XP");
    expect(telinha()!.querySelector(".comemoracao-nivel")).toHaveTextContent("1.750 de 20.000 XP");
  });

  it("telinha_CompletaUmaMeta_OMesDeCadaTituloAteOFato", async () => {
    // Arrange
    const [{ pousos }] = cenaDe(COM_META).palcos;
    desenhar(COM_META);
    const fato = () => telinha()!.querySelector("[data-fato]");

    // Act e Assert: metade em março e metade em dezembro
    await ate(pousos[2]);
    expect(fato()).toHaveTextContent("março");
    await ate(pousos[14]);
    expect(fato()).toHaveTextContent("dezembro");
    await ate(pousos[23]);
    expect(fato()).toHaveTextContent("7.412 páginas lidas no ano");
  });

  it("telinha_QuestMetaEConquista_UmaDeCadaVezSemContarOQueVem", async () => {
    // Arrange
    const cena = cenaDe(COM_TUDO);
    desenhar(COM_TUDO);
    const soma = () => telinha()!.querySelector(".telinha-soma")!.textContent;

    // Act e Assert: a quest, depois a meta e, por último, a conquista
    await ate(cena.palcos[0].contar.fim);
    expect(telinha()).toHaveAccessibleName("Quest completada Concluir 3 filmes em 30 dias");
    expect(telinha()).toHaveAttribute("data-segue");
    expect(soma()).toBe("500 do filme e 750 da quest. +1.250 XP no total");
    await ate(cena.palcos[1].contar.fim);
    expect(telinha()).toHaveAccessibleName("Meta anual completada Ler 24 livros");
    expect(soma()).toBe("500 do filme, 750 da quest e 18.000 da meta. +19.250 XP no total");
    await ate(cena.fim + 0.1);
    expect(telinha()).toHaveAccessibleName("Conquista desbloqueada Dois Faróis");
    expect(soma()).toMatch(/1\.000 da conquista\. \+20\.250 XP no total$/);
    expect(caixa()).not.toHaveAttribute("data-animando");
  });

  it("telinha_FechaNoMeioDaQuest_CalaEMostraTudoProntoNaCaixa", async () => {
    // Arrange
    const calar = vi.spyOn(som, "calar");
    const [{ pousos }] = cenaDe(COM_TUDO).palcos;
    desenhar(COM_TUDO);
    await ate(pousos[1]);
    calar.mockClear();

    // Act
    act(() => telinha()!.close());
    await ate(30);

    // Assert: a meta e a conquista não abrem depois, mas estão na caixa
    expect(calar).toHaveBeenCalled();
    expect(telinha()).toBeNull();
    expect(caixa().querySelectorAll(".comemoracao-premio:not([data-por-vir])")).toHaveLength(2);
    expect(caixa().querySelector(".descoberta-na-caixa")).toBeEnabled();
    expect(caixa().querySelector(".comemoracao-falta")).toHaveTextContent("Faltam 20.250 XP para o nível 22");
    expect(caixa()).not.toHaveAttribute("data-animando");
  });

  it("telinha_TrocaDeAplicativoNaQuest_AUltimaEsperaPronta", async () => {
    // Arrange
    const xp: MudancaDeXp = { antes: 190_500, depois: 209_750, quests: [QUEST], metas: [META] };
    const [{ pousos }] = cenaDe(xp).palcos;
    desenhar(xp);
    await ate(pousos[1]);

    // Act
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await ate(pousos[1] + 0.2);

    // Assert
    expect(telinha()).toHaveAccessibleName("Meta anual completada Ler 24 livros");
    expect(telinha()).toHaveAttribute("data-fase", "auge");
    expect(telinha()!.querySelector("[data-xp]")).toHaveTextContent("+18.000 XP");
  });

  it("telinha_SaiDaFichaNoMeio_NaoFicaPorCimaENaVoltaEstaPronta", async () => {
    // Arrange
    const ficha = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Comemoracao midia="filme" titulo="Filme concluído" conclusao={{ xp: COM_QUEST, nota: null }} />
      </Activity>
    );
    const { rerender } = render(ficha("visible"));
    await ate(cenaDe(COM_QUEST).palcos[0].pousos[1]);
    const dialogo = telinha()!;

    // Act
    rerender(ficha("hidden"));
    const depoisDeSair = dialogo.open;
    rerender(ficha("visible"));
    await ate(20);

    // Assert
    expect(depoisDeSair).toBe(false);
    expect(telinha()).toBeNull();
    expect(caixa().querySelector(".comemoracao-premio")).not.toHaveAttribute("data-por-vir");
    expect(caixa()).not.toHaveAttribute("data-animando");
  });
});
