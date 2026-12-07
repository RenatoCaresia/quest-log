import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { BacklogFiltrado } from "./BacklogFiltrado";

vi.mock("@/lib/backlog/acoes", () => ({ marcarFavoritoDoItem: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));
// O endereço de verdade do jsdom: o replaceState muda, e o próximo desenho lê de novo.
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

/** Um item do backlog; o resto vem do `extra`. */
function item(id: string, titulo: string, extra: Partial<ItemDoBacklog>): ItemDoBacklog {
  return {
    id,
    midia: "livro",
    titulo,
    tituloOriginal: null,
    ano: 2000,
    autoria: null,
    capa: null,
    status: "quero",
    adicionadoEm: "2026-11-01T15:00:00Z",
    statusDesde: "2026-11-01T15:00:00Z",
    nota: null,
    favorito: false,
    progresso: null,
    ...extra,
  };
}

// Os títulos são únicos, para cada card ser achado pelo nome.
const DUNA = item("ol-1", "Duna", { status: "concluido", statusDesde: "2026-03-10T15:00:00Z", nota: 9, favorito: true });
const HOBBIT = item("ol-2", "O Hobbit", { status: "em_andamento" });
const HADES = item("jogo-1", "Hades", { midia: "jogo", status: "concluido", statusDesde: "2025-08-01T15:00:00Z" });
const ITENS = [DUNA, HOBBIT, HADES];

/** Abre o Backlog no endereço dado, como quem chega por um link. */
function abrirEm(endereco: string, itens: ItemDoBacklog[] = ITENS) {
  window.history.replaceState(null, "", endereco);
  return render(<BacklogFiltrado itens={itens} />);
}

/** Os títulos dos cards na tela, na ordem. */
function titulosNaTela(): string[] {
  const lista = screen.queryByRole("list", { name: "Seu backlog" });
  if (!lista) return [];
  return within(lista)
    .getAllByRole("listitem")
    .map((card) => card.querySelector(".item-do-backlog-titulo")?.textContent ?? "");
}

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

// Critérios em docs/features/ql-04-backlog.feature, regra "os filtros de mídia, status,
// favoritos e ano se combinam".
describe("BacklogFiltrado", () => {
  it("backlogFiltrado_SemFiltros_MostraTodosEOTotal", () => {
    // Act
    abrirEm("/backlog");

    // Assert
    expect(titulosNaTela()).toEqual(["Duna", "O Hobbit", "Hades"]);
    expect(screen.getByText("3 itens")).toHaveAttribute("role", "status");
  });

  it("backlogFiltrado_LivrosEConcluido_MostraSoOsLivrosConcluidos", () => {
    // Act
    abrirEm("/backlog?midia=livro&status=concluido");

    // Assert
    expect(titulosNaTela()).toEqual(["Duna"]);
    expect(screen.getByText("1 de 3 itens")).toBeInTheDocument();
  });

  it("backlogFiltrado_TocarEmLivros_GuardaNoEnderecoEMostraSoOsLivros", () => {
    // Arrange
    const { rerender } = abrirEm("/backlog");

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Livros: 2 itens" }));
    rerender(<BacklogFiltrado itens={ITENS} />);

    // Assert
    expect(window.location.pathname + window.location.search).toBe("/backlog?midia=livro");
    expect(screen.getByRole("button", { name: "Livros: 2 itens" })).toHaveAttribute("aria-pressed", "true");
    expect(titulosNaTela()).toEqual(["Duna", "O Hobbit"]);
  });

  it("backlogFiltrado_TocarDeNovoNaMesmaMidia_VoltaAMostrarTodas", () => {
    // Arrange
    const { rerender } = abrirEm("/backlog?midia=livro");

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Livros: 2 itens" }));
    rerender(<BacklogFiltrado itens={ITENS} />);

    // Assert
    expect(window.location.search).toBe("");
    expect(titulosNaTela()).toEqual(["Duna", "O Hobbit", "Hades"]);
  });

  it("backlogFiltrado_SoFavoritos_MostraSoOsComCoracao", () => {
    // Arrange
    const { rerender } = abrirEm("/backlog");

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Só favoritos" }));
    rerender(<BacklogFiltrado itens={ITENS} />);

    // Assert
    expect(screen.getByRole("button", { name: "Só favoritos" })).toHaveAttribute("aria-pressed", "true");
    expect(titulosNaTela()).toEqual(["Duna"]);
  });

  it("backlogFiltrado_AbaDeStatusNoComputador_FiltraPeloStatus", () => {
    // Arrange
    const { rerender } = abrirEm("/backlog");
    const abas = screen.getByRole("group", { name: "Filtrar por status" });

    // Act
    fireEvent.click(within(abas).getByRole("button", { name: "Em andamento" }));
    rerender(<BacklogFiltrado itens={ITENS} />);

    // Assert
    expect(window.location.search).toBe("?status=em_andamento");
    expect(titulosNaTela()).toEqual(["O Hobbit"]);
  });

  // Bug achado no Playwright contra o build: o segundo toque chegou antes de o endereço novo
  // chegar à tela, e o filtro partiu do endereço antigo, perdendo a mídia.
  it("backlogFiltrado_DoisToquesAntesDeRedesenhar_GuardaOsDoisFiltros", () => {
    // Arrange
    abrirEm("/backlog");
    const abas = screen.getByRole("group", { name: "Filtrar por status" });

    // Act: sem o rerender entre os toques
    fireEvent.click(screen.getByRole("button", { name: "Livros: 2 itens" }));
    fireEvent.click(within(abas).getByRole("button", { name: "Em andamento" }));

    // Assert
    expect(window.location.search).toBe("?midia=livro&status=em_andamento");
  });

  it("backlogFiltrado_FolhaMostrarNoCelular_EscolherConcluidoFiltraEFecha", () => {
    // Arrange
    const { rerender } = abrirEm("/backlog");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar: Todos os itens" }));
    const folha = screen.getByRole("dialog", { name: "Mostrar" });

    // Act: os números já dizem quantos itens cada opção mostra
    fireEvent.click(within(folha).getByRole("button", { name: "Concluído 2 itens" }));
    rerender(<BacklogFiltrado itens={ITENS} />);

    // Assert
    expect(window.location.search).toBe("?status=concluido");
    expect(folha).not.toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Mostrar: Concluído" })).toHaveAttribute("aria-expanded", "false");
    expect(titulosNaTela()).toEqual(["Duna", "Hades"]);
  });

  it("backlogFiltrado_ConcluidosEm_OfereceSoOsAnosComConclusoes", () => {
    // Act
    abrirEm("/backlog");

    // Assert: o mesmo campo está nas abas do computador e na folha do celular
    const [campo] = screen.getAllByRole("combobox", { name: "Concluídos em" });
    expect(within(campo).getAllByRole("option").map((opcao) => opcao.textContent)).toEqual(["Qualquer ano", "2026", "2025"]);
  });

  it("backlogFiltrado_ConcluidosEm2025_MostraSoOQueFoiConcluidoEm2025", () => {
    // Arrange
    const { rerender } = abrirEm("/backlog");
    const [campo] = screen.getAllByRole("combobox", { name: "Concluídos em" });

    // Act
    fireEvent.change(campo, { target: { value: "2025" } });
    rerender(<BacklogFiltrado itens={ITENS} />);

    // Assert
    expect(window.location.search).toBe("?ano=2025");
    expect(titulosNaTela()).toEqual(["Hades"]);
  });

  it("backlogFiltrado_CombinacaoSemNenhumItem_DizQueNaoHaNada", () => {
    // Act: os filtros se somam, e escolher o ano não muda o status (decisão de 06/12/2026)
    abrirEm("/backlog?status=quero&ano=2026");

    // Assert
    expect(screen.getByText("Nada por aqui com esses filtros.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Seu backlog" })).not.toBeInTheDocument();
  });

  it("backlogFiltrado_MidiaEscolhidaSemNenhumItem_DaParaDesmarcar", () => {
    // Act: jogo escolhido, mas só favoritos, e o único jogo não é favorito
    abrirEm("/backlog?midia=jogo&favoritos=1");

    // Assert
    expect(screen.getByRole("button", { name: "Jogos: 0 itens" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Filmes: 0 itens" })).toBeDisabled();
  });

  it("backlogFiltrado_CardComFiltros_LevaOsFiltrosParaAPaginaDoItem", () => {
    // Act
    abrirEm("/backlog?midia=livro&favoritos=1");

    // Assert
    expect(screen.getByRole("link", { name: /^Duna, livro/ })).toHaveAttribute("href", "/backlog/ol-1?midia=livro&favoritos=1");
  });

  it("backlogFiltrado_BacklogVazio_ConvidaABuscarSemMostrarOsFiltros", () => {
    // Act
    abrirEm("/backlog?midia=livro", []);

    // Assert
    expect(screen.getByText("Prateleira vazia")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtrar por mídia" })).not.toBeInTheDocument();
  });
});
