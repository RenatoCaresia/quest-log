import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity, type ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AcoesDoBacklog } from "@/lib/backlog/na-busca";
import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { PedirBusca } from "@/lib/busca/espera";
import { BuscaDoApp } from "../BuscaDoApp";
import { CampoDaEstante } from "./CampoDaEstante";
import { BUSCA_COM_14, BUSCA_DUNA } from "./resultados-de-teste";
import { PARADA_DO_MOUSE } from "./ResultadosNoComputador";
import { TelaDeBusca } from "./TelaDeBusca";

const navegacao = vi.hoisted(() => ({ caminho: "/busca", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navegacao.caminho,
  useRouter: () => ({ push: navegacao.push }),
}));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("next/link", () => ({
  // O jsdom não troca de página: o clique chega ao onClick do Link, e a navegação para aí.
  default: ({ href, children, onClick, prefetch, ...resto }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) => (
    <a
      href={href}
      data-prefetch={prefetch}
      {...resto}
      onClick={(evento) => {
        onClick?.(evento);
        evento.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

/** "duna" com o livro já no backlog, na página 120 de 605. */
const DUNA_COM_O_LIVRO: RespostaDaBusca = {
  ...BUSCA_DUNA,
  noBacklog: { "ol-OL893415W": "em_andamento" },
  progressos: { "ol-OL893415W": { midia: "livro", pagina: 120, totalDePaginas: 605 } },
};

const FILME = "Duna, filme, 2021, nota 3,9: ver na prévia";
const SERIE = "Duna: A Profecia, série, 2024, sem nota: ver na prévia";
const LIVRO = "Duna, livro, Frank Herbert · 1965, no backlog · Lendo: abrir a ficha";

type Opcoes = { pedir?: PedirBusca; acoes?: Partial<AcoesDoBacklog> };

async function buscar(resposta: RespostaDaBusca = DUNA_COM_O_LIVRO, { pedir = vi.fn<PedirBusca>().mockResolvedValue(resposta), acoes = {} }: Opcoes = {}) {
  const doBacklog: AcoesDoBacklog = {
    adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado" }),
    mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue({}),
    tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(true),
    ...acoes,
  };
  const app = () => (
    <BuscaDoApp>
      <CampoDaEstante atual={navegacao.caminho === "/busca"} />
      <Activity mode={navegacao.caminho === "/busca" ? "visible" : "hidden"}>
        <TelaDeBusca pedir={pedir} pedirEmAlta={async () => ({ fileiras: [], foraDoAr: [] })} acoes={doBacklog} />
      </Activity>
    </BuscaDoApp>
  );
  const { rerender } = render(app());
  const campo = screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" });
  await userEvent.type(campo, "duna");
  await screen.findByRole("list", { name: "Fitas encontradas" });
  return {
    campo,
    pedir,
    acoes: doBacklog,
    navegar: (caminho: string) => {
      navegacao.caminho = caminho;
      act(() => rerender(app()));
    },
  };
}

/** O nome do que está em foco, pelo aria-label ou pela frase escondida. */
const nomeDe = (elemento: Element | null) => elemento?.getAttribute("aria-label") ?? elemento?.querySelector(".sr-only")?.textContent;
const previa = () => screen.getByRole("region", { name: "Prévia" });
const titulo = () => within(previa()).getByRole("heading").textContent;
const pararOMouseEm = (nome: string) => {
  fireEvent.pointerMove(screen.getByRole(nome === LIVRO ? "link" : "button", { name: nome }), { pointerType: "mouse" });
};
const esperar = (ms: number) => act(() => new Promise((pronto) => setTimeout(pronto, ms)));

// Critérios em docs/features/ql-02-busca.feature ("no computador, a Busca é uma página").
describe("ResultadosNoComputador", () => {
  beforeEach(() => {
    navegacao.caminho = "/busca";
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  });

  afterEach(() => {
    Reflect.deleteProperty(window, "matchMedia");
  });

  it("resultados_14Filmes_TodosNumaListaComOPrimeiroNaPrevia", async () => {
    // Arrange e Act
    await buscar(BUSCA_COM_14);

    // Assert
    const linhas = within(screen.getByRole("list", { name: "Fitas encontradas" })).getAllByRole("listitem");
    expect({ linhas: linhas.length, previa: titulo() }).toEqual({ linhas: 14, previa: "Filme 1" });
    expect(screen.getByText("14 resultados")).toBeInTheDocument();
  });

  it("previa_LivroNoBacklog_StatusProgressoEAbrirFicha", async () => {
    // Arrange
    await buscar();

    // Act
    act(() => screen.getByRole("link", { name: LIVRO }).focus());

    // Assert
    expect(within(previa()).getByText("No backlog · Lendo")).toBeInTheDocument();
    expect(within(previa()).getByText("Página 120 de 605")).toBeInTheDocument();
    expect(within(previa()).getByRole("link", { name: "Abrir ficha" })).toHaveAttribute("href", "/backlog/ol-OL893415W?de=busca");
  });

  it("previa_LivroComTituloOriginal_OOriginalNaPreviaENaoNaLista", async () => {
    // Arrange
    const livro = { ...BUSCA_DUNA.resultados.find(({ midia }) => midia === "livro")!, titulo: "O nome do vento", tituloOriginal: "The Name of the Wind" };

    // Act
    await buscar({ ...BUSCA_DUNA, resultados: [livro] });

    // Assert
    expect(titulo()).toBe("O nome do vento");
    expect(within(previa()).getByText("Título original: The Name of the Wind")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Fitas encontradas" })).not.toHaveTextContent("The Name of the Wind");
  });

  it("previa_MouseSoAtravessaALinha_ContinuaNoTitulo", async () => {
    // Arrange
    await buscar();

    // Act: passa pela série e sai antes de parar
    pararOMouseEm(SERIE);
    fireEvent.pointerLeave(screen.getByRole("button", { name: SERIE }).closest("li")!);
    await esperar(PARADA_DO_MOUSE * 2);
    const atravessou = titulo();
    pararOMouseEm(SERIE);
    await esperar(PARADA_DO_MOUSE * 2);

    // Assert
    expect({ atravessou, parou: titulo() }).toEqual({ atravessou: "Duna", parou: "Duna: A Profecia" });
  });

  it("escolher_TituloForaDoBacklog_FicaPresoMesmoComOMouseEmOutro", async () => {
    // Arrange
    await buscar();
    await userEvent.click(screen.getByRole("button", { name: SERIE }));

    // Act
    pararOMouseEm(FILME);
    await esperar(PARADA_DO_MOUSE * 2);

    // Assert
    expect(titulo()).toBe("Duna: A Profecia");
  });

  it("filtrar_Livros_SoOsLivrosEAsQuantidadesDaBuscaInteira", async () => {
    // Arrange
    await buscar();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Livros: 2 resultados" }));

    // Assert
    const filtros = within(screen.getByRole("group", { name: "Filtrar por mídia" })).getAllByRole("button");
    expect(filtros.map(nomeDe)).toEqual([
      "Tudo: 4 resultados",
      "Filmes: 1 resultado",
      "Séries: 1 resultado",
      "Jogos: 0 resultados",
      "Livros: 2 resultados",
    ]);
    expect(within(screen.getByRole("list", { name: "Fitas encontradas" })).getAllByRole("listitem")).toHaveLength(2);
    expect(within(previa()).getByText("Página 120 de 605")).toBeInTheDocument();
  });

  it("teclado_SetasNaLista_AndamEVoltamAoCampo", async () => {
    // Arrange
    const { campo } = await buscar();
    const emFoco = () => nomeDe(document.activeElement);

    // Act
    await userEvent.keyboard("{ArrowDown}");
    const primeiro = emFoco();
    await userEvent.keyboard("{ArrowDown}");
    const segundo = emFoco();
    const naPrevia = titulo();
    await userEvent.keyboard("{Escape}");

    // Assert
    expect({ primeiro, segundo, naPrevia }).toEqual({ primeiro: FILME, segundo: SERIE, naPrevia: "Duna: A Profecia" });
    expect(campo).toHaveFocus();
  });

  it("enterNoCampo_AntesDaResposta_NaoAdicionaNemAbreNada", async () => {
    // Arrange
    const { acoes, campo } = await buscar();

    // Act: troca o termo e confirma sem esperar, com a lista de antes na tela
    await userEvent.type(campo, " 2{Enter}");

    // Assert
    expect(acoes.adicionar).not.toHaveBeenCalled();
    expect(navegacao.push).not.toHaveBeenCalled();
  });

  it("trocarOTermo_AListaEAPreviaSaemNaHora", async () => {
    // Arrange: a segunda busca não responde
    const pedir = vi.fn<PedirBusca>().mockResolvedValueOnce(DUNA_COM_O_LIVRO).mockReturnValue(new Promise(() => {}));
    const { campo } = await buscar(DUNA_COM_O_LIVRO, { pedir });

    // Act
    await userEvent.type(campo, "s");

    // Assert
    expect(screen.queryByRole("list", { name: "Fitas encontradas" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Prévia" })).toBeNull();
    expect(screen.getByText("Rebobinando a fita…")).toBeInTheDocument();
  });

  it("adicionarEDesfazer_OFocoFicaNoTitulo", async () => {
    // Arrange
    const { acoes } = await buscar();
    const adicionar = "Adicionar Duna (filme) ao backlog";

    // Act
    await userEvent.click(screen.getByRole("button", { name: adicionar }));
    const depoisDeAdicionar = nomeDe(document.activeElement);
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));

    // Assert
    expect({ depoisDeAdicionar, depoisDeDesfazer: nomeDe(document.activeElement) }).toEqual({
      depoisDeAdicionar: "Duna, filme, 2021, no backlog · Quero: abrir a ficha",
      depoisDeDesfazer: adicionar,
    });
    expect(acoes.adicionar).toHaveBeenCalledTimes(1);
  });

  // docs/features/ql-03-adicionar.feature, "A seta pelo teclado" e "Trocar o status sem sair da Busca".
  it("setaPeloTeclado_EntraComoAssistindoEOFocoFicaNaLinha", async () => {
    // Arrange
    await buscar();
    screen.getByRole("button", { name: FILME }).focus();

    // Act: da linha, o Tab passa pelo "Adicionar" e chega na seta
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard("{Enter}{Enter}");

    // Assert: a lista e a prévia mudam juntas
    expect(screen.getByRole("link", { name: "Duna, filme, 2021, no backlog · Assistindo: abrir a ficha" })).toHaveFocus();
    expect(within(screen.getByRole("region", { name: "Prévia" })).getByText("No backlog · Assistindo")).toBeInTheDocument();
  });

  it("previa_TrocaDeLendoParaQuero_OProgressoSaiJunto", async () => {
    // Arrange: em Quero, o progresso não aparece
    await buscar();
    await userEvent.click(screen.getByRole("button", { name: "Livros: 2 resultados" }));
    const previa = screen.getByRole("region", { name: "Prévia" });
    const antes = within(previa).queryByText(/120/) !== null;

    // Act
    await userEvent.click(within(previa).getByRole("button", { name: "Mudar o status de Duna (livro)" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Quero" }));

    // Assert
    expect(antes).toBe(true);
    expect(within(previa).getByText("No backlog · Quero")).toBeInTheDocument();
    expect(within(previa).queryByText(/120/)).toBeNull();
  });

  it("voltarDaFicha_MesmaBuscaComOFiltroOFocoEOStatusDeAgora", async () => {
    // Arrange: na ficha, o livro passou a Concluído
    const pedir = vi
      .fn<PedirBusca>()
      .mockResolvedValueOnce(DUNA_COM_O_LIVRO)
      .mockResolvedValue({ ...BUSCA_DUNA, noBacklog: { "ol-OL893415W": "concluido" }, progressos: {} });
    const { campo, navegar } = await buscar(DUNA_COM_O_LIVRO, { pedir });
    await userEvent.click(screen.getByRole("button", { name: "Livros: 2 resultados" }));
    await userEvent.click(screen.getByRole("link", { name: LIVRO }));

    // Act
    navegar("/backlog/ol-OL893415W");
    act(() => (document.activeElement as HTMLElement).blur());
    navegar("/busca");
    const agora = await screen.findByRole("link", { name: /^Duna, livro, .*no backlog · Concluído: abrir a ficha$/ });

    // Assert: o foco volta num efeito, logo depois de a lista aparecer
    await vi.waitFor(() => expect(agora).toHaveFocus());
    expect(campo).toHaveValue("duna");
    expect(screen.getByRole("button", { name: "Livros: 2 resultados" })).toHaveAttribute("aria-pressed", "true");
  });
});
