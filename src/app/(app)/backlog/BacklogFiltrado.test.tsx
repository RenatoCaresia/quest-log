import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { voltaDaFicha } from "@/lib/backlog/volta-da-ficha";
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
    statusDesde: "2026-11-01T15:00:00Z", dataDoStatus: null,
    nota: null,
    favorito: false,
    progresso: null,
    ...extra,
  };
}

// Os títulos são únicos, para cada card ser achado pelo nome.
const DUNA = item("ol-1", "Duna", { status: "concluido", statusDesde: "2026-03-10T15:00:00Z", dataDoStatus: null, nota: 9, favorito: true });
const HOBBIT = item("ol-2", "O Hobbit", { status: "em_andamento" });
const HADES = item("jogo-1", "Hades", { midia: "jogo", status: "concluido", statusDesde: "2025-08-01T15:00:00Z", dataDoStatus: null });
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
  vi.restoreAllMocks();
  voltaDaFicha.chegar();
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

    // Assert: os mesmos anos no menu do computador e na folha do celular
    const anos = ["Qualquer ano", "2026", "2025"];
    fireEvent.click(screen.getByRole("button", { name: "Concluídos em Qualquer ano" }));
    expect(screen.getAllByRole("option").map((opcao) => opcao.textContent)).toEqual(anos);
    fireEvent.click(screen.getByRole("button", { name: "Mostrar: Todos os itens" }));
    const naFolha = within(screen.getByRole("dialog", { name: "Mostrar" })).getByRole("group", { name: "Concluídos em" });
    expect(within(naFolha).getAllByRole("button").map((opcao) => opcao.textContent)).toEqual(anos);
  });

  it("backlogFiltrado_ConcluidosEm2025_MostraSoOQueFoiConcluidoEm2025", () => {
    // Arrange
    const { rerender } = abrirEm("/backlog");
    fireEvent.click(screen.getByRole("button", { name: "Concluídos em Qualquer ano" }));

    // Act
    fireEvent.click(screen.getByRole("option", { name: "2025" }));
    rerender(<BacklogFiltrado itens={ITENS} />);

    // Assert: o menu fecha, e os dois botões, o do computador e o do celular, dizem o ano
    expect(window.location.search).toBe("?ano=2025");
    expect(titulosNaTela()).toEqual(["Hades"]);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Concluídos em 2025" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Mostrar: Todos os itens · 2025" })).toBeInTheDocument();
  });

  it("backlogFiltrado_MenuDoAnoPeloTeclado_AndaEscolheEFechaComEsc", () => {
    // Arrange: ao abrir, o foco vai para o escolhido
    abrirEm("/backlog");
    const botao = screen.getByRole("button", { name: "Concluídos em Qualquer ano" });
    fireEvent.keyDown(botao, { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: "Qualquer ano" })).toHaveFocus();

    // Act, Assert: as setas andam, sem passar do fim
    const lista = screen.getByRole("listbox", { name: "Concluídos em" });
    for (const esperado of ["2026", "2025", "2025"]) {
      fireEvent.keyDown(lista, { key: "ArrowDown" });
      expect(screen.getByRole("option", { name: esperado })).toHaveFocus();
    }

    // Esc fecha sem escolher, e o foco volta ao botão
    fireEvent.keyDown(lista, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(botao).toHaveFocus();
    expect(window.location.search).toBe("");

    // Enter escolhe o que tem o foco
    fireEvent.click(botao);
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "End" });
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Enter" });
    expect(window.location.search).toBe("?ano=2025");
  });

  it("backlogFiltrado_ApertarForaDoMenuDoAno_Fecha", () => {
    // Arrange
    abrirEm("/backlog");
    fireEvent.click(screen.getByRole("button", { name: "Concluídos em Qualquer ano" }));

    // Act
    fireEvent.pointerDown(document.body);

    // Assert
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("backlogFiltrado_AnoNaFolhaDoCelular_FiltraSemFecharAFolha", () => {
    // Arrange
    abrirEm("/backlog");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar: Todos os itens" }));
    const folha = screen.getByRole("dialog", { name: "Mostrar" });

    // Act
    fireEvent.click(within(folha).getByRole("button", { name: "2026" }));

    // Assert: dá para escolher também o status
    expect(window.location.search).toBe("?ano=2026");
    expect(folha).toHaveAttribute("open");
  });

  it("backlogFiltrado_Tudo_TiraSoOFiltroDeMidia", () => {
    // Arrange
    abrirEm("/backlog?midia=livro&status=concluido");

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Tudo: 2 itens" }));

    // Assert
    expect(window.location.search).toBe("?status=concluido");
  });

  it("backlogFiltrado_LimparFiltros_MostraTudoELevaOFocoAoPrimeiroFiltro", () => {
    // Arrange
    const { rerender } = abrirEm("/backlog?midia=livro&status=quero&ano=2026&favoritos=1");

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    rerender(<BacklogFiltrado itens={ITENS} />);

    // Assert
    expect(window.location.search).toBe("");
    expect(titulosNaTela()).toEqual(["Duna", "O Hobbit", "Hades"]);
    expect(screen.getByRole("button", { name: "Tudo: 3 itens" })).toHaveFocus();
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

  it("backlogFiltrado_VoltaDaFicha_DevolveARolagemEOFocoDoCard", () => {
    // Arrange: a 240 px do alto, a pessoa abre O Hobbit e volta
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    vi.spyOn(window, "scrollY", "get").mockReturnValue(240);
    const { unmount } = abrirEm("/backlog");
    fireEvent.click(screen.getByRole("link", { name: /^O Hobbit/ }));
    unmount();
    voltaDaFicha.voltar();

    // Act
    abrirEm("/backlog");

    // Assert: no jsdom, todo card fica a 0 px do alto da página
    expect(window.scrollTo).toHaveBeenCalledWith(0, 240);
    expect(screen.getByRole("link", { name: /^O Hobbit/ })).toHaveFocus();
  });

  it("backlogFiltrado_VoltarDoNavegador_TambemDevolveOPonto", () => {
    // Arrange: a mesma entrada do histórico, com a marca de onde a pessoa saiu
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    vi.spyOn(window, "scrollY", "get").mockReturnValue(240);
    const { unmount } = abrirEm("/backlog");
    fireEvent.click(screen.getByRole("link", { name: /^O Hobbit/ }));
    unmount();

    // Act
    render(<BacklogFiltrado itens={ITENS} />);

    // Assert
    expect(window.scrollTo).toHaveBeenCalledWith(0, 240);
    expect(screen.getByRole("link", { name: /^O Hobbit/ })).toHaveFocus();
  });

  it("backlogFiltrado_VoltaComAObraForaDoFiltro_FocoNaQueFicouNoLugar", () => {
    // Arrange
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    const { unmount } = abrirEm("/backlog?midia=livro");
    fireEvent.click(screen.getByRole("link", { name: /^O Hobbit/ }));
    unmount();
    voltaDaFicha.voltar();

    // Act: O Hobbit era o segundo e o último, e saiu da lista
    abrirEm("/backlog?midia=livro", [DUNA, HADES]);

    // Assert
    expect(screen.getByRole("link", { name: /^Duna/ })).toHaveFocus();
  });

  it("backlogFiltrado_ChegarPelaBarraDoApp_ComecaDoAlto", () => {
    // Arrange: saiu para a ficha, e de lá foi embora por outro caminho
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    const { unmount } = abrirEm("/backlog");
    fireEvent.click(screen.getByRole("link", { name: /^O Hobbit/ }));
    unmount();

    // Act
    abrirEm("/backlog");

    // Assert
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(document.body).toHaveFocus();
  });

  it("backlogFiltrado_BacklogVazio_ConvidaABuscarSemMostrarOsFiltros", () => {
    // Act
    abrirEm("/backlog?midia=livro", []);

    // Assert
    expect(screen.getByText("Prateleira vazia")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtrar por mídia" })).not.toBeInTheDocument();
  });
});
