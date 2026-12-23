import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { marcarItens } from "@/lib/perfil/marcar-itens";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { premioDeTeste } from "@/lib/quests/premio-de-teste";
import { esquecerEscolha } from "@/lib/som/preferencia";
import { som } from "@/lib/som/som";
import { Comemoracao } from "./Comemoracao";

vi.mock("@/lib/perfil/marcar-itens", () => ({ marcarItens: vi.fn(async () => {}) }));

const caixa = () => screen.getByRole("heading", { name: "Filme concluído" }).closest("section")!;
const barra = (parte: "agora" | "tinha") => caixa().querySelector<HTMLElement>(`.comemoracao-barra-${parte}`)!.style.transform;

function desenhar(xp: MudancaDeXp | null) {
  const ficha = (nota: MudancaDeXp | null) => <Comemoracao midia="filme" titulo="Filme concluído" conclusao={{ xp, nota }} />;
  const { rerender } = render(ficha(null));
  return { chegaANota: (nota: MudancaDeXp) => rerender(ficha(nota)) };
}

// Critérios em docs/features/ql-04-concluir-e-avaliar.feature (a comemoração). O jsdom não anima,
// como quem pede menos movimento: tudo aparece pronto.
describe("Comemoracao, com a tela parada", () => {
  it("comemoracao_SoConcluir_OXpOFocoEABarraComOQueEntrouAgora", () => {
    // Act: de 3.750 para 4.250, no nível 3 (de 3.000 a 6.000)
    desenhar({ antes: 3750, depois: 4250 });

    // Assert
    expect(screen.getByRole("heading", { name: "Filme concluído" })).toHaveFocus();
    expect(screen.getByRole("heading", { name: "Filme concluído" })).toHaveAccessibleDescription("+500 XP");
    expect(caixa().querySelector(".comemoracao-xp")).toHaveTextContent("+500 XP");
    expect(caixa().querySelector(".comemoracao-nivel")).toHaveTextContent("3Nível 3AprendizFaltam 1.750 XP para o nível 4");
    expect(barra("tinha")).toBe("translateX(-75%)");
    expect(barra("agora")).toMatch(/^translateX\(-58\.3/);
    expect(caixa()).not.toHaveAttribute("data-animando");
  });

  it("comemoracao_SubiuDeNivel_ONivelNovoComOTituloEABarraRecomecada", () => {
    // Act: de 9.700 para 10.200: o nível 5 começa em 10.000
    desenhar({ antes: 9700, depois: 10_200 });

    // Assert: o que já tinha ficou no nível anterior, e a barra mostra só o de agora
    expect(caixa().querySelector(".comemoracao-nivel")).toHaveTextContent("5Você chegou ao nível 5AventureiroFaltam 4.800 XP para o nível 6");
    expect(barra("tinha")).toBe("translateX(-100%)");
    expect(barra("agora")).toBe("translateX(-96%)");
    expect(document.querySelector(".subida-de-nivel")).not.toBeInTheDocument();
  });

  it("comemoracao_QuestEMeta_CadaUmaComOXpEOLink", async () => {
    // Act
    desenhar({ antes: 14_000, depois: 15_250, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 250 })], metas: [premioDeTeste({ titulo: "Assistir 2 filmes", xp: 500, ano: 2026 })] });

    // Assert: o desenho é para os olhos, e a frase pronta, para o leitor de tela
    const premios = [...caixa().querySelectorAll(".comemoracao-premio")].map((premio) => premio.textContent);
    expect(premios).toEqual(["Quest completadaConcluir 1 filme em 7 dias+250 XP", "Meta completadaAssistir 2 filmes+500 XP"]);
    expect(screen.getByRole("link", { name: "Ver em Quests" })).toHaveAttribute("href", "/quests#historico");
    expect(await screen.findByRole("dialog")).toHaveAccessibleDescription(
      "+500 XP, Você chegou ao nível 6, Quest completada: Concluir 1 filme em 7 dias, +250 XP, Meta completada: Assistir 2 filmes, +500 XP",
    );
  });

  it("comemoracao_PrimeiraNota_SomaNaMesmaBarra", () => {
    // Arrange
    const { chegaANota } = desenhar({ antes: 3750, depois: 4250 });

    // Act
    chegaANota({ antes: 4250, depois: 4450 });

    // Assert: a barra anda, e o "+500 XP" continua sendo só o do filme
    expect(caixa().querySelector(".comemoracao-falta")).toHaveTextContent("Faltam 1.550 XP para o nível 4");
    expect(caixa().querySelector(".comemoracao-xp")).toHaveTextContent("+500 XP");
    expect(within(caixa()).getByText("Nível 3, Aprendiz. Faltam 1.550 XP para o nível 4.")).toBeInTheDocument();
  });

  it("comemoracao_PrimeiraNotaComPremio_EntraNaMesmaCaixa", () => {
    // Arrange
    const { chegaANota } = desenhar({ antes: 3750, depois: 4750, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 500 })] });

    // Act: 200 XP da nota e 500 de um prêmio que chegou com ela
    chegaANota({ antes: 4750, depois: 5450, metas: [premioDeTeste({ titulo: "Assistir 2 filmes", xp: 500, ano: 2026 })] });

    // Assert
    const premios = [...caixa().querySelectorAll(".comemoracao-premio")];
    expect(premios.map((premio) => premio.textContent)).toEqual(["Quest completadaConcluir 1 filme em 7 dias+500 XP", "Meta completadaAssistir 2 filmes+500 XP"]);
    expect(premios.filter((premio) => premio.hasAttribute("data-por-vir"))).toEqual([]);
    expect(caixa().querySelector(".comemoracao-falta")).toHaveTextContent("Faltam 550 XP para o nível 4");
  });

  // docs/features/ql-13-perfil.feature, fatia 10.
  it("comemoracao_DeuUmItemDoPerfil_ALinhaComOCaminhoEParaOLeitorDeTela", () => {
    // Act: de 27.500 para 28.000, onde começa o nível 8
    desenhar({ antes: 27_500, depois: 28_000, itens: ["fundo:locadora"] });

    // Assert
    expect(within(caixa()).getByText("Novo no seu perfil: fundo Locadora")).toBeVisible();
    expect(within(caixa()).getByRole("link", { name: "Editar perfil" })).toHaveAttribute("href", "/perfil?editar=fundo");
    expect(screen.getByRole("heading", { name: "Filme concluído" })).toHaveAccessibleDescription("+500 XP, Você chegou ao nível 8, Novo no seu perfil: fundo Locadora");
  });

  it("comemoracao_ANotaDaOutroItem_ALinhaTemOsDois", () => {
    // Arrange
    const { chegaANota } = desenhar({ antes: 2500, depois: 3000, itens: ["avatar:fita"] });
    // Act
    chegaANota({ antes: 3000, depois: 3200, itens: ["moldura:pelicula"] });
    // Assert
    expect(within(caixa()).getByText("Novo no seu perfil: avatar Fita e moldura Película")).toBeVisible();
  });

  it("comemoracao_FaltaUmXp_NoSingular", () => {
    // Act
    desenhar({ antes: 5499, depois: 5999 });

    // Assert
    expect(caixa().querySelector(".comemoracao-falta")).toHaveTextContent("Falta 1 XP para o nível 4");
  });

  it.each([
    ["NaoDeuXp", { antes: 500, depois: 500 }],
    ["OServidorNaoMediu", null],
  ])("comemoracao_%s_SoOFilmeConcluido", (_cenario, xp) => {
    // Act
    desenhar(xp);

    // Assert
    expect(screen.getByRole("heading", { name: "Filme concluído" })).not.toHaveAccessibleDescription();
    expect(caixa()).toHaveTextContent(/^Filme concluído$/);
  });
});

describe("Comemoracao, o botão do som", () => {
  beforeEach(() => {
    window.localStorage.clear();
    esquecerEscolha();
  });

  it("comemoracao_DesligaOSom_OAparelhoLembra", async () => {
    // Arrange: o som vem ligado
    desenhar({ antes: 0, depois: 500 });
    const botao = screen.getByRole("button", { name: "Som" });
    expect(botao).toHaveAttribute("aria-pressed", "true");

    // Act
    await userEvent.click(botao);

    // Assert
    expect(botao).toHaveAttribute("aria-pressed", "false");
    expect(window.localStorage.getItem("quest-log:som")).toBe("desligado");
  });
});

describe("Comemoracao, com movimento", () => {
  beforeEach(() => {
    // Um navegador que anima, mas sem esperar: o que importa aqui é o roteiro.
    Element.prototype.animate = vi.fn(() => ({}) as Animation);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(Element.prototype, "animate");
  });

  const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const subida = () => document.querySelector(".subida-de-nivel");

  it("comemoracao_SobeDeNivelComQuest_CadaParteNaSuaVez", async () => {
    // Act: começa do zero, com o nível de antes
    desenhar({ antes: 9700, depois: 10_700, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 500 })] });

    // Assert
    expect(caixa()).toHaveAttribute("data-animando");
    expect(caixa().querySelector(".comemoracao-xp")).toHaveTextContent("+0 XP");
    expect(caixa().querySelector(".comemoracao-nivel")).toHaveTextContent("Nível 4");
    expect(caixa().querySelector(".comemoracao-premio")).toHaveAttribute("data-por-vir");

    // O XP sobe até o fim da barra, e o nível novo passa pela tela, sem entrar na leitura
    await passar(1300);
    expect(caixa().querySelector(".comemoracao-xp")).toHaveTextContent("+500 XP");
    expect(subida()).toHaveTextContent("Nível5");
    expect(subida()).toHaveAttribute("aria-hidden", "true");

    // Ele pousa na caixa, e a quest abre por último, com o XP dela na barra
    await passar(6000);
    expect(subida()).not.toBeInTheDocument();
    expect(caixa().querySelector(".comemoracao-nivel")).toHaveTextContent("5Você chegou ao nível 5AventureiroFaltam 4.300 XP para o nível 6");
    expect(caixa().querySelector(".comemoracao-premio")).not.toHaveAttribute("data-por-vir");
    expect(caixa()).not.toHaveAttribute("data-animando");
  });

  it("comemoracao_DeuUmItemDoPerfil_SoApareceEContaComoAvisadoNoFim", async () => {
    // Arrange
    vi.mocked(marcarItens).mockClear();
    const linha = () => screen.getByText("Novo no seu perfil: fundo Locadora").closest("p");
    // Act
    desenhar({ antes: 27_000, depois: 28_000, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 500 })], itens: ["fundo:locadora"] });
    // Assert: antes de o nível subir na tela, a linha só guarda o lugar
    await passar(500);
    expect(linha()).toHaveAttribute("data-esperando");
    expect(marcarItens).not.toHaveBeenCalled();
    await passar(6000);
    expect(linha()).not.toHaveAttribute("data-esperando");
    expect(marcarItens).toHaveBeenCalledExactlyOnceWith(["fundo:locadora"], false);
  });

  it("comemoracao_NotaNoMeio_EsperaAVezESomaNoFim", async () => {
    // Arrange: a nota chega enquanto o XP do filme ainda sobe
    const { chegaANota } = desenhar({ antes: 3700, depois: 4200 });
    await passar(400);

    // Act
    chegaANota({ antes: 4200, depois: 4400 });
    await passar(3000);

    // Assert
    expect(caixa().querySelector(".comemoracao-falta")).toHaveTextContent("Faltam 1.600 XP para o nível 4");
    expect(caixa()).not.toHaveAttribute("data-animando");
  });

  it("comemoracao_NotaComMeta_AbreDepoisDeATelinhaDaQuestFechar", async () => {
    // Arrange: a conclusão já terminou, com a telinha da quest aberta
    const { chegaANota } = desenhar({ antes: 3700, depois: 4700, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 500 })] });
    await passar(6000);
    const daQuest = screen.getByRole<HTMLDialogElement>("dialog", { name: "Quest completada Concluir 1 filme em 7 dias" });

    // Act: a nota espera; fechar a da quest abre a da meta
    chegaANota({ antes: 4700, depois: 5400, metas: [premioDeTeste({ titulo: "Assistir 2 filmes", xp: 500, ano: 2026 })] });
    await passar(3000);
    const antesDaVez = caixa().querySelectorAll(".comemoracao-premio[data-por-vir]").length;
    act(() => daQuest.close());
    await passar(9000);

    // Assert
    expect(antesDaVez).toBe(1);
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Meta anual completada Assistir 2 filmes");
    expect(caixa().querySelectorAll(".comemoracao-premio[data-por-vir]")).toHaveLength(0);
    expect(caixa().querySelector(".comemoracao-falta")).toHaveTextContent("Faltam 600 XP para o nível 4");
  });

  // Ao sair da ficha, o Next a guarda escondida (a Activity do React), e voltar a mostra de novo.
  it("comemoracao_SaiNoMeioEVolta_JaNoFimSemTocarDeNovo", async () => {
    // Arrange
    const ficha = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Comemoracao midia="filme" titulo="Filme concluído" conclusao={{ xp: { antes: 9700, depois: 10_200 }, nota: null }} />
      </Activity>
    );
    const carimbo = vi.spyOn(som, "carimbo");
    const { rerender } = render(ficha("visible"));
    await passar(1300);
    expect(subida()).toBeInTheDocument();

    // Act: sai com o nível na tela
    rerender(ficha("hidden"));
    await passar(100);

    // Assert: nada fica por cima da outra tela, e, na volta, o resultado está pronto
    expect(subida()).not.toBeInTheDocument();
    rerender(ficha("visible"));
    await passar(100);
    expect(caixa()).not.toHaveAttribute("data-animando");
    expect(caixa().querySelector(".comemoracao-nivel")).toHaveTextContent("5Você chegou ao nível 5AventureiroFaltam 4.800 XP para o nível 6");
    expect(carimbo).toHaveBeenCalledTimes(1);
    carimbo.mockRestore();
  });

  it("comemoracao_SaiDaTelaNoMeio_ParaSemErro", async () => {
    // Arrange
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(<Comemoracao midia="filme" titulo="Filme concluído" conclusao={{ xp: { antes: 9700, depois: 10_200 }, nota: null }} />);
    await passar(1300);

    // Act
    unmount();
    await passar(3000);

    // Assert
    expect(subida()).not.toBeInTheDocument();
    expect(erro).not.toHaveBeenCalled();
    erro.mockRestore();
  });
});
