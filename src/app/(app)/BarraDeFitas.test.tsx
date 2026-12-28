import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ALTURA_DO_CAMPO } from "@/lib/navegacao/barra";
import { BarraDeFitas } from "./BarraDeFitas";
import { BuscaDoApp, useBuscaDoApp } from "./BuscaDoApp";

// A página aberta e a troca de página vêm do Next; aqui o teste decide quais são.
const navegacao = vi.hoisted(() => ({ caminho: "/inicio", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navegacao.caminho,
  useRouter: () => ({ push: navegacao.push }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

/** A fileira das fitas, onde o dedo arrasta. */
const fileira = (container: HTMLElement) => container.querySelector<HTMLElement>(".fileira-de-fitas")!;

// Critérios em docs/features/s2-02-barra-do-app.feature.
describe("BarraDeFitas ao rolar", () => {
  /** O Safari com a barra dele recolhida: a janela cresce 48 px, e o clientHeight continua o de antes. */
  const JANELA = 698;
  const FIM_DA_PAGINA = 1650 - JANELA;

  beforeEach(() => {
    navegacao.caminho = "/inicio";
    vi.useFakeTimers();
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(1650);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(650);
    vi.stubGlobal("innerHeight", JANELA);
    vi.stubGlobal("scrollY", 0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** Quanto a barra está recolhida: 0 é o tamanho inteiro, e 1, o menor. */
  const recolhida = () => Number(screen.getByRole("navigation").style.getPropertyValue("--recolhida"));

  function rolar(y: number) {
    vi.stubGlobal("scrollY", y);
    fireEvent.scroll(window);
    act(() => vi.advanceTimersToNextFrame());
  }

  /** O tamanho da barra em cada quadro, enquanto ninguém rola. */
  function quadros(quantos: number) {
    return Array.from({ length: quantos }, () => {
      act(() => vi.advanceTimersToNextFrame());
      return recolhida();
    });
  }

  const esperarParar = () => act(() => vi.advanceTimersByTime(1000));

  // Bug visto no iPhone em 27/12/2026: mais da metade da mudança cabia num quadro só.
  it("barraDeFitas_ArrancoRapido_MudaDeTamanhoSemTranco", () => {
    // Arrange
    render(<BarraDeFitas />);

    // Act
    rolar(300);
    const tamanhos = [recolhida(), ...quadros(40)];

    // Assert
    const passos = tamanhos.map((tamanho, i) => tamanho - (tamanhos[i - 1] ?? 0));
    expect(tamanhos.at(-1)).toBe(1);
    expect(Math.max(...passos)).toBeLessThan(0.15);
    expect(Math.min(...passos)).toBeGreaterThanOrEqual(0);
    expect(passos[0]).toBeLessThan(0.08);
  });

  it("barraDeFitas_DedoNoMeioDoCaminho_FicaNoMeioAteSoltar", () => {
    // Arrange
    render(<BarraDeFitas />);
    fireEvent.touchStart(window);

    // Act
    for (let y = 6; y <= 48; y += 6) rolar(y);
    esperarParar();
    const comODedo = recolhida();
    fireEvent.touchEnd(window, { touches: [] });
    esperarParar();

    // Assert: 48 dos 72 px do caminho
    expect(comODedo).toBeCloseTo(48 / 72, 5);
    expect(recolhida()).toBe(1);
  });

  it.each([
    [35, 0],
    [36, 1],
    [72, 1],
  ])("barraDeFitas_Descer%ipxESoltar_TerminaEm%i", (distancia, esperado) => {
    // Arrange
    render(<BarraDeFitas />);

    // Act
    rolar(distancia);
    esperarParar();

    // Assert
    expect(recolhida()).toBe(esperado);
  });

  it("barraDeFitas_SubirPouco_VoltaAFicarMenor_SubirMais_FicaInteira", () => {
    // Arrange
    render(<BarraDeFitas />);
    rolar(300);
    esperarParar();

    // Act / Assert
    rolar(290);
    esperarParar();
    expect(recolhida()).toBe(1);
    rolar(250);
    esperarParar();
    expect(recolhida()).toBe(0);
  });

  // No mesmo vídeo: no fim da página, a volta do elástico contava como subida, e a barra crescia sozinha.
  it("barraDeFitas_ElasticoNoFimDaPagina_NaoConfundeComSubida", () => {
    // Arrange
    render(<BarraDeFitas />);
    rolar(FIM_DA_PAGINA);
    esperarParar();

    // Act
    rolar(FIM_DA_PAGINA + 23);
    rolar(FIM_DA_PAGINA + 9);
    rolar(FIM_DA_PAGINA);

    // Assert
    expect([recolhida(), ...quadros(30)].every((tamanho) => tamanho === 1)).toBe(true);
  });

  it("barraDeFitas_ToqueNaBusca_ExpandeNoPrimeiroToqueEFicaInteira", () => {
    // Arrange
    render(<BarraDeFitas />);
    rolar(90);
    esperarParar();
    expect(recolhida()).toBe(1);

    // Act
    const linha = screen.getByRole("button", { name: "Mostrar a busca" });
    fireEvent.pointerDown(linha);
    esperarParar();
    expect(recolhida()).toBe(0);
    fireEvent.pointerUp(linha);
    fireEvent.click(linha);
    esperarParar();
    rolar(200);
    esperarParar();

    // Assert
    expect(linha).toHaveAttribute("aria-expanded", "true");
    expect(recolhida()).toBe(0);
  });

  it("barraDeFitas_ReduzirMovimento_TrocaDeTamanhoSemAnimar", () => {
    // Arrange
    vi.stubGlobal("matchMedia", (consulta: string) =>
      Object.assign(new EventTarget(), { matches: consulta.includes("reduced-motion"), media: consulta }),
    );
    render(<BarraDeFitas />);

    // Act
    rolar(40);
    const noMeio = recolhida();
    esperarParar();

    // Assert
    expect(noMeio).toBe(0);
    expect(recolhida()).toBe(1);
  });

  it("barraDeFitas_NoComputador_NaoRecolheAoRolar", () => {
    // Arrange
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    render(<BarraDeFitas />);

    // Act
    rolar(120);
    esperarParar();

    // Assert
    expect(recolhida()).toBe(0);
  });
});

describe("BarraDeFitas", () => {
  beforeEach(() => {
    navegacao.caminho = "/inicio";
    navegacao.push.mockClear();
  });

  it("barraDeFitas_Sempre_MostraAsQuatroFitasNaOrdem", () => {
    // Arrange: desde 14/12/2026, a Busca é a linha em cima das fitas
    render(<BarraDeFitas />);

    // Act
    const nomes = screen.getAllByRole("link").map((link) => link.textContent);

    // Assert
    expect(nomes).toEqual(["Início", "Backlog", "Quests", "Perfil"]);
  });

  it("barraDeFitas_NoBacklog_SoAFitaDoBacklogEhAPaginaAtual", () => {
    // Arrange
    navegacao.caminho = "/backlog";
    render(<BarraDeFitas />);

    // Act
    const atuais = screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page");

    // Assert
    expect(atuais.map((link) => link.textContent)).toEqual(["Backlog"]);
  });

  it("barraDeFitas_PaginaDentroDoBacklog_FitaDoBacklogContinuaInserida", () => {
    // Arrange
    navegacao.caminho = "/backlog/duna";
    render(<BarraDeFitas />);

    // Act
    const backlog = screen.getByRole("link", { name: "Backlog" });

    // Assert
    expect(backlog).toHaveAttribute("aria-current", "page");
  });

  it("barraDeFitas_EscolherAFitaDaTelaAtual_NaoTrocaDeTela", () => {
    // Arrange
    render(<BarraDeFitas />);
    const inicio = screen.getByRole("link", { name: "Início" });

    // Act: fireEvent devolve false quando o clique foi cancelado
    const seguiu = fireEvent.click(inicio);

    // Assert
    expect(seguiu).toBe(false);
  });

  it("barraDeFitas_ArrastarAteQuestsESoltar_AbreQuests", () => {
    // Arrange: uma fileira de 364 px, com 91 px por fita; Quests é a terceira (de 182 a 273 px)
    const { container } = render(<BarraDeFitas />);
    const aparelho = fileira(container);
    vi.spyOn(aparelho, "getBoundingClientRect").mockReturnValue({ left: 0, width: 364 } as DOMRect);

    // Act
    fireEvent.pointerDown(aparelho, { clientX: 30, pointerId: 1 });
    fireEvent.pointerMove(aparelho, { clientX: 250, pointerId: 1 });
    fireEvent.pointerUp(aparelho, { clientX: 250, pointerId: 1 });

    // Assert
    expect(navegacao.push).toHaveBeenCalledWith("/quests");
  });

  it("barraDeFitas_ArrastarESoltarNaFitaAtual_ContinuaNaMesmaTela", () => {
    // Arrange
    const { container } = render(<BarraDeFitas />);
    const aparelho = fileira(container);
    vi.spyOn(aparelho, "getBoundingClientRect").mockReturnValue({ left: 0, width: 364 } as DOMRect);

    // Act: vai até Quests e volta para o Início antes de soltar
    fireEvent.pointerDown(aparelho, { clientX: 30, pointerId: 1 });
    fireEvent.pointerMove(aparelho, { clientX: 250, pointerId: 1 });
    fireEvent.pointerMove(aparelho, { clientX: 20, pointerId: 1 });
    fireEvent.pointerUp(aparelho, { clientX: 20, pointerId: 1 });

    // Assert
    expect(navegacao.push).not.toHaveBeenCalled();
  });

  it("barraDeFitas_TecladoDepoisDeUmArrasto_AbreAFita", async () => {
    // Arrange: bug achado no teste de ponta a ponta. Depois de um arrasto, o próximo Enter
    // numa fita era cancelado, porque a trava do clique do arrasto ficava presa.
    const { container } = render(<BarraDeFitas />);
    const aparelho = fileira(container);
    vi.spyOn(aparelho, "getBoundingClientRect").mockReturnValue({ left: 0, width: 364 } as DOMRect);
    fireEvent.pointerDown(aparelho, { clientX: 30, pointerId: 1 });
    fireEvent.pointerMove(aparelho, { clientX: 250, pointerId: 1 });
    fireEvent.pointerUp(aparelho, { clientX: 250, pointerId: 1 });
    await new Promise((pronto) => setTimeout(pronto, 0));

    // Act: o Enter do teclado vira um clique no link, sem toque antes
    const seguiu = fireEvent.click(screen.getByRole("link", { name: "Quests" }));

    // Assert
    expect(seguiu).toBe(true);
  });
});

// Os carretéis do pacote quest-log-vhs-360 (11/12/2026): só os da fita da tela atual giram.
describe("BarraDeFitas, os carretéis", () => {
  beforeEach(() => {
    navegacao.caminho = "/inicio";
  });

  /** Os carretéis que giram, pelo nome da fita e o lado. */
  const girando = (container: HTMLElement) =>
    [...container.querySelectorAll("svg.fita-carretel[data-girar]")].map(
      (svg) => `${svg.closest("a")?.textContent} ${svg.classList.contains("carretel-vhs-esquerda") ? "esquerda" : "direita"}`,
    );

  it("barraDeFitas_NoInicio_SoOsDoisCarreteisDoInicioGiram", () => {
    // Act
    const { container } = render(<BarraDeFitas />);

    // Assert: nas outras, o atributo nem existe
    expect(girando(container)).toEqual(["Início esquerda", "Início direita"]);
    expect(container.querySelectorAll("svg.fita-carretel")).toHaveLength(8);
  });

  it("barraDeFitas_DoInicioParaOBacklogEDeVolta_OsCarreteisAcompanhamAFita", () => {
    // Arrange
    const { container, rerender } = render(<BarraDeFitas />);

    // Act
    navegacao.caminho = "/backlog";
    rerender(<BarraDeFitas />);
    const noBacklog = girando(container);
    navegacao.caminho = "/inicio";
    rerender(<BarraDeFitas />);

    // Assert
    expect(noBacklog).toEqual(["Backlog esquerda", "Backlog direita"]);
    expect(girando(container)).toEqual(["Início esquerda", "Início direita"]);
  });

  it("barraDeFitas_OitoCarreteis_CadaUmUsaOsPropriosGradientesERecortes", () => {
    // Act
    const { container } = render(<BarraDeFitas />);

    // Assert: nenhum id se repete, e cada url(#...) aponta para um id do próprio carretel
    const ids = [...container.querySelectorAll("[id]")].map((elemento) => elemento.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const svg of container.querySelectorAll("svg.fita-carretel")) {
      const referencias = [...svg.querySelectorAll("[fill^=\"url(\"], [clip-path]")].map((elemento) =>
        (elemento.getAttribute("fill") ?? elemento.getAttribute("clip-path"))!.slice(5, -1),
      );
      expect(referencias).toHaveLength(5);
      for (const id of referencias) expect(svg.querySelector(`[id="${id}"]`)).not.toBeNull();
    }
  });
});

/** O termo que chegou à Busca pelo campo da barra, para conferir o que a barra entrega. */
function TermoDaBusca() {
  const busca = useBuscaDoApp();
  return (
    <>
      <output aria-label="Termo da busca">{busca?.termo}</output>
      <output aria-label="Confirmações">{busca?.confirmacoes}</output>
    </>
  );
}

const barraComABusca = () => (
  <BuscaDoApp>
    <BarraDeFitas />
    <TermoDaBusca />
  </BuscaDoApp>
);

/** A gaveta com o campo de busca, e quantos px dela estão à vista. */
const gaveta = (container: HTMLElement) => container.querySelector<HTMLElement>(".gaveta-da-busca")!;
const aVista = (container: HTMLElement) => gaveta(container).style.height;

/**
 * Aperta a linha, move o dedo para cima (ou para baixo, com um número negativo) e solta. O ponteiro é
 * o 1, o único que o jsdom considera ativo: a captura do arrasto recusa os outros, como o navegador.
 */
function arrastarALinha(linha: HTMLElement, paraCima: number, soltar = true) {
  fireEvent.pointerDown(linha, { clientY: 400, pointerId: 1 });
  fireEvent.pointerMove(linha, { clientY: 400 - paraCima, pointerId: 1 });
  if (soltar) {
    fireEvent.pointerUp(linha, { clientY: 400 - paraCima, pointerId: 1 });
    // O navegador dispara um clique depois de soltar, como faz depois de um toque.
    fireEvent.click(linha);
  }
}

// Gherkin: "no celular, a busca fica escondida numa linha em cima das fitas" (14/12/2026).
describe("BarraDeFitas, a linha da busca", () => {
  beforeEach(() => {
    navegacao.caminho = "/inicio";
    navegacao.push.mockClear();
  });

  it("barraDeFitas_NoInicio_SoALinhaComOCampoEscondido", () => {
    // Arrange
    const { container } = render(barraComABusca());

    // Act
    const linha = screen.getByRole("button", { name: "Mostrar a busca" });

    // Assert: escondido, o campo sai do caminho do Tab e do leitor de tela
    expect(linha).toHaveAttribute("aria-expanded", "false");
    expect(aVista(container)).toBe("0px");
    expect(gaveta(container)).toHaveAttribute("inert");
  });

  it("barraDeFitas_TocarNaLinha_MostraOCampoSemOTecladoNaMesmaTela", () => {
    // Arrange
    const { container } = render(barraComABusca());

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Mostrar a busca" }));

    // Assert
    expect(screen.getByRole("button", { name: "Esconder a busca" })).toHaveAttribute("aria-expanded", "true");
    expect(aVista(container)).toBe(`${ALTURA_DO_CAMPO}px`);
    expect(gaveta(container)).not.toHaveAttribute("inert");
    expect(screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" })).not.toHaveFocus();
    expect(navegacao.push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Esconder a busca" }).querySelector("svg")).toHaveAttribute("width", "21");
    expect(gaveta(container).querySelector("svg")).toBeNull();
  });

  it("barraDeFitas_TocarNaLinhaDeNovo_EscondeOCampo", () => {
    // Arrange
    const { container } = render(barraComABusca());
    fireEvent.click(screen.getByRole("button", { name: "Mostrar a busca" }));

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Esconder a busca" }));

    // Assert
    expect(aVista(container)).toBe("0px");
  });

  it("barraDeFitas_ArrastarALinhaParaCima_OCampoSegueODedo", () => {
    // Arrange
    const { container } = render(barraComABusca());

    // Act: o dedo ainda não soltou
    arrastarALinha(screen.getByRole("button", { name: "Mostrar a busca" }), 20, false);

    // Assert
    expect(aVista(container)).toBe("20px");
  });

  it("barraDeFitas_ArrastarALinhaParaBaixoComOCampoAberto_OCampoSeEscondeComODedo", () => {
    // Arrange
    const { container } = render(barraComABusca());
    fireEvent.click(screen.getByRole("button", { name: "Mostrar a busca" }));

    // Act
    arrastarALinha(screen.getByRole("button", { name: "Esconder a busca" }), -20, false);

    // Assert
    expect(aVista(container)).toBe(`${ALTURA_DO_CAMPO - 20}px`);
  });

  // Valores-limite na metade do campo: um abaixo volta a esconder; a metade exata e um acima abrem.
  it.each([
    [ALTURA_DO_CAMPO / 2 - 1, "0px"],
    [ALTURA_DO_CAMPO / 2, `${ALTURA_DO_CAMPO}px`],
    [ALTURA_DO_CAMPO / 2 + 1, `${ALTURA_DO_CAMPO}px`],
  ])("barraDeFitas_SoltarALinhaCom%ipxAVista_OCampoFicaCom%s", (paraCima, esperado) => {
    // Arrange
    const { container } = render(barraComABusca());

    // Act
    arrastarALinha(screen.getByRole("button", { name: "Mostrar a busca" }), paraCima);

    // Assert: o clique que vem depois de soltar não abre nem fecha de novo
    expect(aVista(container)).toBe(esperado);
  });

  // Valores-limite do toque: até 7 px ainda é um toque e abre o campo; a partir de 8 px é arrasto,
  // e soltar com tão pouco à vista esconde o campo de novo.
  it.each([
    [7, `${ALTURA_DO_CAMPO}px`],
    [8, "0px"],
    [9, "0px"],
  ])("barraDeFitas_MoverODedo%ipxNaLinha_OCampoFicaCom%s", (paraCima, esperado) => {
    // Arrange
    const { container } = render(barraComABusca());

    // Act
    arrastarALinha(screen.getByRole("button", { name: "Mostrar a busca" }), paraCima);

    // Assert
    expect(aVista(container)).toBe(esperado);
  });

  it("barraDeFitas_TocarNoCampo_SobeAntesDaPrimeiraLetraSemPerderOFoco", () => {
    // Arrange
    const { container, rerender } = render(barraComABusca());
    fireEvent.click(screen.getByRole("button", { name: "Mostrar a busca" }));

    // Act
    const campo = screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" });
    act(() => campo.focus());

    // Assert
    expect(navegacao.push).toHaveBeenCalledWith("/busca");
    expect(gaveta(container)).toHaveAttribute("data-no-topo");
    navegacao.caminho = "/busca";
    rerender(barraComABusca());
    expect(campo).toHaveFocus();
    expect(campo).toHaveValue("");
  });

  it("barraDeFitas_DigitarNoCampo_EntregaOTermoABusca", () => {
    // Arrange
    navegacao.caminho = "/busca";
    render(barraComABusca());

    // Act
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" }), { target: { value: "duna" } });

    // Assert
    expect(screen.getByRole("status", { name: "Termo da busca" })).toHaveTextContent("duna");
  });

  it("barraDeFitas_NaBusca_CampoSempreAbertoComoAPaginaAtualENenhumaFitaInserida", () => {
    // Arrange
    navegacao.caminho = "/busca";
    const { container } = render(barraComABusca());

    // Act
    const campo = screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" });

    // Assert: no topo, há uma seta para fechar a Busca no lugar da linha
    expect(campo).toHaveAttribute("aria-current", "page");
    expect(aVista(container)).toBe(`${ALTURA_DO_CAMPO}px`);
    expect(container.querySelector(".linha-da-busca")).toBeNull();
    expect(screen.getByRole("button", { name: "Fechar a Busca" })).toBeInTheDocument();
    expect(screen.getAllByRole("link").filter((link) => link.hasAttribute("aria-current"))).toEqual([]);
  });

  it("barraDeFitas_EscolherUmaFitaComOCampoAberto_OCampoSeEsconde", () => {
    // Arrange
    navegacao.caminho = "/backlog";
    const { container, rerender } = render(barraComABusca());
    fireEvent.click(screen.getByRole("button", { name: "Mostrar a busca" }));

    // Act: a fita de Quests troca a página
    navegacao.caminho = "/quests";
    rerender(barraComABusca());

    // Assert
    expect(aVista(container)).toBe("0px");
  });

  // Bug visto no ponta a ponta em 14/12/2026: o campo lembrava a página em que foi aberto e
  // aparecia de novo na volta a ela.
  it.each([
    ["PelaBusca", "/busca"],
    ["PorOutraFita", "/quests"],
  ])("barraDeFitas_VoltarAPaginaOndeAbriuOCampo%s_OCampoContinuaEscondido", (_, meio) => {
    // Arrange
    navegacao.caminho = "/inicio";
    const { container, rerender } = render(barraComABusca());
    fireEvent.click(screen.getByRole("button", { name: "Mostrar a busca" }));

    // Act
    navegacao.caminho = meio;
    rerender(barraComABusca());
    navegacao.caminho = "/inicio";
    rerender(barraComABusca());

    // Assert
    expect(aVista(container)).toBe("0px");
  });

  it("barraDeFitas_NaPaginaDeUmTituloDaBusca_ComoNaFicha_SemOCampoNoTopo", () => {
    // Arrange
    navegacao.caminho = "/busca/tmdb-filme-438631";

    // Act
    const { container } = render(barraComABusca());

    // Assert: o "Fechar a Busca" do topo sairia da Busca, e a página já tem o "← Busca"
    expect(aVista(container)).toBe("0px");
    expect(screen.queryByRole("button", { name: "Fechar a Busca" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mostrar a busca" })).toBeInTheDocument();
  });

  it("barraDeFitas_SairDaBusca_LimpaOCampo", () => {
    // Arrange
    navegacao.caminho = "/busca";
    const { rerender } = render(barraComABusca());
    const campo = screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" });
    fireEvent.change(campo, { target: { value: "duna" } });

    // Act
    navegacao.caminho = "/inicio";
    rerender(barraComABusca());

    // Assert
    expect(campo).toHaveValue("");
    expect(screen.getByRole("status", { name: "Termo da busca" })).toHaveTextContent("");
  });
});

// O teclado ocupa só o fim da janela. A busca fica no topo visível.
describe("BarraDeFitas, com o teclado aberto", () => {
  /** Uma área visível de mentira, que o teste encolhe como o teclado faz. */
  function areaVisivel(altura: number) {
    const area = Object.assign(new EventTarget(), { height: altura, offsetTop: 0 });
    vi.stubGlobal("visualViewport", area);
    return area;
  }

  beforeEach(() => {
    navegacao.caminho = "/busca";
    vi.stubGlobal("innerHeight", 800);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("barraDeFitas_TecladoAbertoParaOCampo_ReservaSoOTecladoEAcompanhaOTopo", () => {
    // Arrange
    const area = areaVisivel(800);
    const { container } = render(barraComABusca());
    fireEvent.focus(screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" }));

    // Act: o teclado cobre 300 px
    act(() => {
      area.height = 500;
      area.dispatchEvent(new Event("resize"));
    });

    // Assert
    expect(container.querySelector(".aparelho")).toHaveAttribute("data-so-o-campo");
    expect(gaveta(container)).toHaveAttribute("data-no-topo");
    expect(document.documentElement.style.getPropertyValue("--fim-coberto")).toBe("300px");

    act(() => {
      area.offsetTop = 24;
      area.dispatchEvent(new Event("scroll"));
    });
    expect(gaveta(container).style.top).toBe("24px");
    expect(document.documentElement.style.getPropertyValue("--fim-coberto")).toBe("276px");
  });

  it("barraDeFitas_TeclaDeBuscar_BuscaNaHoraEGuardaOTeclado", () => {
    // Arrange
    areaVisivel(500);
    render(barraComABusca());
    const campo = screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" });
    act(() => campo.focus());

    // Act
    fireEvent.keyDown(campo, { key: "Enter" });

    // Assert
    expect(campo).not.toHaveFocus();
    expect(campo.closest(".gaveta-da-busca")).toHaveAttribute("data-no-topo");
    expect(screen.getByRole("status", { name: "Confirmações" })).toHaveTextContent("1");
    expect(document.documentElement.style.getPropertyValue("--fim-coberto")).toBe("");
  });

  it("barraDeFitas_TecladoFecha_AsFitasVoltam", () => {
    // Arrange
    const area = areaVisivel(500);
    const { container } = render(barraComABusca());
    fireEvent.focus(screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" }));

    // Act
    act(() => {
      area.height = 800;
      area.dispatchEvent(new Event("resize"));
    });

    // Assert
    expect(container.querySelector(".aparelho")).not.toHaveAttribute("data-so-o-campo");
  });

  it("barraDeFitas_TecladoAbertoParaOutroCampoDaPagina_ABarraFicaComoEsta", () => {
    // Arrange: a página do livro, por exemplo, tem o campo da página
    navegacao.caminho = "/backlog/duna";
    areaVisivel(500);

    // Act
    const { container } = render(barraComABusca());

    // Assert
    expect(container.querySelector(".aparelho")).not.toHaveAttribute("data-so-o-campo");
  });
});
