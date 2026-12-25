import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity, type ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AcoesDoBacklog } from "@/lib/backlog/na-busca";
import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { PedirBusca } from "@/lib/busca/espera";
import { BarraDeFitas } from "../BarraDeFitas";
import { BuscaDoApp } from "../BuscaDoApp";
import { BUSCA_DUNA } from "./resultados-de-teste";
import { TelaDeBusca } from "./TelaDeBusca";

const navegacao = vi.hoisted(() => ({ caminho: "/busca", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navegacao.caminho,
  useRouter: () => ({ push: navegacao.push }),
}));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("next/link", () => ({
  useLinkStatus: () => ({ pending: false }),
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

const COM_O_LIVRO: RespostaDaBusca = { ...BUSCA_DUNA, noBacklog: { "ol-OL893415W": "em_andamento" } };
const LIVRO = "Duna, livro, Frank Herbert · 1965, no backlog · Lendo: abrir a ficha";
const ADICIONAR_O_FILME = "Adicionar Duna (filme) ao backlog";

async function buscar(pedir = vi.fn<PedirBusca>().mockResolvedValue(COM_O_LIVRO)) {
  const acoes: AcoesDoBacklog = {
    adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado" }),
    mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue({}),
    tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(true),
  };
  // A largura é a do celular (vitest.setup.ts).
  const app = () => (
    <BuscaDoApp>
      <Activity mode={navegacao.caminho === "/busca" ? "visible" : "hidden"}>
        <TelaDeBusca pedir={pedir} pedirEmAlta={async () => ({ fileiras: [], foraDoAr: [] })} acoes={acoes} />
      </Activity>
      <BarraDeFitas />
    </BuscaDoApp>
  );
  const { rerender } = render(app());
  await userEvent.type(screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" }), "duna");
  await screen.findByRole("list", { name: "Fitas encontradas" });
  return {
    navegar: (caminho: string) => {
      navegacao.caminho = caminho;
      act(() => rerender(app()));
    },
  };
}

const linhas = () => within(screen.getByRole("list", { name: "Fitas encontradas" })).getAllByRole("listitem");

// Critérios em docs/features/ql-02-busca.feature ("no celular, a lista rola e o campo fica parado").
describe("ResultadosNoCelular", () => {
  beforeEach(() => {
    navegacao.caminho = "/busca";
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  });

  it("linhas_LivroDoGoogle_CreditoSeparadoDaFicha", async () => {
    // Arrange
    const livro = { ...BUSCA_DUNA.resultados[2], volumeGoogle: "edicao_1" };
    const pedir = vi.fn<PedirBusca>().mockResolvedValue({ ...COM_O_LIVRO, resultados: [livro] });

    // Act
    await buscar(pedir);
    const linha = within(linhas()[0]);

    // Assert
    expect(linha.getByRole("link", { name: /Google Books: Duna/ })).toHaveAttribute("href", "https://books.google.com/books?id=edicao_1");
    expect(linha.getByRole("link", { name: LIVRO })).toHaveAttribute("href", "/backlog/ol-OL893415W?de=busca");
  });

  it("linhas_SalvoAbreAFichaEForaDoBacklogAbreAPaginaDaMidiaOuAdiciona", async () => {
    // Arrange e Act
    await buscar();
    const [filme, , livro] = linhas();

    // Assert
    expect(within(livro).getByRole("link", { name: LIVRO })).toHaveAttribute("href", "/backlog/ol-OL893415W?de=busca");
    expect(within(filme).getByRole("link", { name: /Duna.*Ver ficha e avaliações/ })).toHaveAttribute("href", "/busca/tmdb-filme-438631");
    expect(within(filme).getAllByRole("button").map((botao) => botao.getAttribute("aria-label"))).toEqual([
      ADICIONAR_O_FILME,
      "Adicionar Duna (filme) com outro status",
    ]);
    expect(within(filme).getByText("Filme")).toBeInTheDocument();
  });

  it("filtros_LivrosEDepoisTudo_MostraOsLivrosEVoltaTodos", async () => {
    // Arrange
    await buscar();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Livros: 2 resultados" }));
    const soLivros = linhas().length;
    await userEvent.click(screen.getByRole("button", { name: "Tudo: 4 resultados" }));

    // Assert
    expect({ soLivros, todos: linhas().length }).toEqual({ soLivros: 2, todos: 4 });
  });

  it("adicionarEDesfazer_OFocoFicaNoTitulo", async () => {
    // Arrange
    await buscar();

    // Act
    await userEvent.click(screen.getByRole("button", { name: ADICIONAR_O_FILME }));
    const depoisDeAdicionar = document.activeElement?.querySelector(".sr-only")?.textContent;
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));

    // Assert
    expect(depoisDeAdicionar).toBe("Duna, filme, 2021, no backlog · Quero: abrir a ficha");
    expect(screen.getByRole("button", { name: ADICIONAR_O_FILME })).toHaveFocus();
  });

  it("voltarDaFicha_MesmoFiltroMesmaPosicaoEMesmoFoco", async () => {
    // Arrange
    const { navegar } = await buscar();
    await userEvent.click(screen.getByRole("button", { name: "Livros: 2 resultados" }));
    vi.stubGlobal("scrollY", 240);
    await userEvent.click(screen.getByRole("link", { name: LIVRO }));
    vi.unstubAllGlobals();

    // Act
    navegar("/backlog/ol-OL893415W");
    act(() => (document.activeElement as HTMLElement).blur());
    navegar("/busca");

    // Assert
    const link = await screen.findByRole("link", { name: LIVRO });
    // O foco e a rolagem voltam num efeito, logo depois de a lista aparecer.
    await vi.waitFor(() => expect(link).toHaveFocus());
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 240);
    expect(screen.getByRole("button", { name: "Livros: 2 resultados" })).toHaveAttribute("aria-pressed", "true");
  });

  // O título que não está no backlog abre a página da mídia, que pode levar à ficha (24/12/2026).
  it.each<[string, string[]]>([
    ["SoOlhou", ["/busca/tmdb-filme-438631"]],
    ["Adicionou", ["/busca/tmdb-filme-438631", "/backlog/tmdb-filme-438631"]],
  ])("voltarDaPaginaDaMidia_%s_MesmaBuscaEMesmoFoco", async (_, passos) => {
    // Arrange
    const { navegar } = await buscar();
    await userEvent.click(screen.getByRole("button", { name: "Filmes: 1 resultado" }));
    await userEvent.click(screen.getByRole("link", { name: /Duna.*Ver ficha e avaliações/ }));

    // Act
    passos.forEach(navegar);
    act(() => (document.activeElement as HTMLElement).blur());
    navegar("/busca");

    // Assert
    const link = await screen.findByRole("link", { name: /Duna.*Ver ficha e avaliações/ });
    await vi.waitFor(() => expect(link).toHaveFocus());
    expect(screen.getByRole("button", { name: "Filmes: 1 resultado" })).toHaveAttribute("aria-pressed", "true");
  });

  it("sairDaPaginaDaMidia_ParaOutraTela_ABuscaRecomeca", async () => {
    // Arrange
    const { navegar } = await buscar();
    await userEvent.click(within(linhas()[0]).getByRole("link", { name: /Ver ficha e avaliações/ }));
    navegar("/busca/tmdb-filme-438631");

    // Act
    navegar("/quests");
    navegar("/busca");

    // Assert
    expect(screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" })).toHaveValue("");
  });

  it("fechar_AbertaPeloEndereco_VaiParaOInicio", async () => {
    // Arrange
    await buscar();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Fechar a Busca" }));

    // Assert
    expect(navegacao.push).toHaveBeenLastCalledWith("/inicio");
  });
});
