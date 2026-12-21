import { render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { ListaDoBacklog } from "./ListaDoBacklog";

vi.mock("@/lib/backlog/acoes", () => ({ marcarFavoritoDoItem: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

const ITENS: ItemDoBacklog[] = [
  { id: "ol-OL893415W", midia: "livro", titulo: "Duna", tituloOriginal: "Dune", ano: 1965, autoria: "Frank Herbert", capa: null, status: "em_andamento", adicionadoEm: "2026-12-04T02:00:00Z", statusDesde: "2026-12-04T15:00:00Z", dataDoStatus: null, nota: null, favorito: false, progresso: { midia: "livro", pagina: 120, totalDePaginas: 352 } },
  { id: "tmdb-filme-438631", midia: "filme", titulo: "Duna", tituloOriginal: "Dune", ano: 2021, autoria: null, capa: null, status: "quero", adicionadoEm: "2026-12-04T01:00:00Z", statusDesde: "2026-12-04T15:00:00Z", dataDoStatus: null, nota: null, favorito: false, progresso: null },
];

// Critérios em docs/features/ql-03-adicionar.feature ("o que eu adicionei aparece na minha lista").
describe("ListaDoBacklog", () => {
  it("listaDoBacklog_DoisItens_CadaUmComMidiaEStatusNaOrdemQueChegaram", () => {
    // Act
    render(<ListaDoBacklog itens={ITENS} />);

    // Assert: a ordem vem do banco, do mais recente para o mais antigo
    const itens = within(screen.getByRole("list", { name: "Seu backlog" })).getAllByRole("listitem");
    // O ano só aparece se não for o de agora, então a data é conferida até o mês.
    const rotulos = itens.map((item) => item.querySelector(".sr-only")?.textContent);
    expect(rotulos[0]).toMatch(/^Duna, livro, Frank Herbert · 1965, Lendo · desde 4 de dezembro/);
    expect(rotulos[1]).toMatch(/^Duna, filme, 2021, Na lista · desde 4 de dezembro/);
  });

  it("listaDoBacklog_Card_AbreAPaginaDoItem", () => {
    // Act
    render(<ListaDoBacklog itens={ITENS} />);

    // Assert: o link tem o nome do item e leva à página dele (QL-04)
    const link = screen.getByRole("link", { name: /^Duna, livro, Frank Herbert · 1965, Lendo/ });
    expect(link).toHaveAttribute("href", "/backlog/ol-OL893415W");
  });

  it("listaDoBacklog_Vazia_ConvidaABuscar", () => {
    // Act
    render(<ListaDoBacklog itens={[]} />);

    // Assert
    expect(screen.getByText("Prateleira vazia")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a Busca" })).toHaveAttribute("href", "/busca");
  });

  // "A ordem do card" (docs/features/ql-04-backlog.feature): o que importa agora antes da data.
  it.each<[string, ItemDoBacklog, RegExp[]]>([
    ["LivroLendo", ITENS[0], [/^Lendo$/, /^Duna$/, /^Página 120 de 352$/, /^Livro · desde 4 de dezembro/]],
    ["FilmeConcluidoComNota", { ...ITENS[1], status: "concluido", nota: 9 }, [/^Concluído$/, /^Duna$/, /^4,5$/, /^Filme · em 4 de dezembro/]],
    ["FilmeEmQuero", ITENS[1], [/^Na lista$/, /^Duna$/, /^Filme · desde 4 de dezembro/]],
  ])("listaDoBacklog_%s_OStatusOTituloOQueImportaEADataNessaOrdem", (_cenario, item, ordem) => {
    // Act
    render(<ListaDoBacklog itens={[item]} />);

    // Assert
    const partes = [...document.querySelectorAll(".item-do-backlog-texto > *")].map((parte) =>
      parte.matches(".item-do-backlog-topo") ? parte.querySelector(".item-do-backlog-status")!.textContent : parte.textContent,
    );
    expect(partes).toHaveLength(ordem.length);
    ordem.forEach((texto, posicao) => expect(partes[posicao]).toMatch(texto));
  });

  it("listaDoBacklog_Card_OLeitorDeTelaSoOuveOLinkEOCoracao", () => {
    // Act
    render(<ListaDoBacklog itens={[{ ...ITENS[1], status: "concluido", nota: 9 }]} />);

    // Assert: o resto é desenho, porque o nome do link já diz tudo
    const texto = document.querySelector(".item-do-backlog-texto")!;
    const ouvidos = [...texto.querySelectorAll("*")].filter((parte) => parte.children.length === 0 && !parte.closest('[aria-hidden="true"], [role="status"]'));
    expect(ouvidos).toEqual([]);
    expect(within(texto as HTMLElement).getByRole("button", { name: "Favorito: Duna" })).toBeInTheDocument();
  });

  it("listaDoBacklog_Capa_SoAArteSemLombadaNemSelo", () => {
    // Act
    render(<ListaDoBacklog itens={ITENS} />);

    // Assert: desde 15/12/2026, a capa é só a arte (aqui, o símbolo, porque falta a imagem)
    const capas = [...document.querySelectorAll(".capa-vhs")];
    expect(capas).toHaveLength(2);
    expect(capas.map((capa) => [...capa.children].map((parte) => parte.tagName))).toEqual([["svg"], ["svg"]]);
  });

  it("listaDoBacklog_ConcluidoComNotaEFavorito_EstrelasECoracaoAceso", () => {
    // Arrange
    const hades: ItemDoBacklog = { ...ITENS[1], id: "igdb-1", midia: "jogo", titulo: "Hades", status: "concluido", nota: 9, favorito: true };

    // Act
    render(<ListaDoBacklog itens={[hades]} />);

    // Assert: 4 estrelas cheias e uma meia, e o coração por fora do link do card
    expect(Array.from(document.querySelectorAll(".estrela")).map((estrela) => estrela.getAttribute("data-estrela"))).toEqual([
      "cheia",
      "cheia",
      "cheia",
      "cheia",
      "meia",
    ]);
    expect(screen.getByRole("button", { name: "Favorito: Hades" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Favorito: Hades" }).closest("a")).toBeNull();
    expect(screen.getByRole("link", { name: /nota 4 estrelas e meia, favorito$/ })).toBeInTheDocument();
  });
});

// Critérios em docs/features/ql-10-progresso.feature ("o card da lista do Backlog mostra o progresso").
describe("ListaDoBacklog, o progresso no card", () => {
  const comProgresso = (status: ItemDoBacklog["status"], progresso: ItemDoBacklog["progresso"]): ItemDoBacklog => ({
    ...ITENS[0],
    midia: progresso?.midia ?? "livro",
    status,
    progresso,
  });
  const card = () => within(screen.getByRole("list", { name: "Seu backlog" })).getByRole("listitem");

  it.each<[string, ItemDoBacklog, string, string | null]>([
    ["LivroLendo_TextoEBarraEm34", comProgresso("em_andamento", { midia: "livro", pagina: 120, totalDePaginas: 352 }), "Página 120 de 352", "34%"],
    ["LivroSemOTotal_SoOTexto", comProgresso("em_andamento", { midia: "livro", pagina: 40, totalDePaginas: null }), "Página 40", null],
    [
      "SerieAssistindo_OProximoEABarraEm83",
      comProgresso("em_andamento", { midia: "serie", onde: { temporada: 2, episodio: 5 }, episodios: [10, 8] }),
      "Próximo · T2 E6",
      "83%",
    ],
    [
      "SerieNoUltimoEpisodio_ViuOUltimoEABarraEm100",
      comProgresso("em_andamento", { midia: "serie", onde: { temporada: 2, episodio: 8 }, episodios: [10, 8] }),
      "Você viu o último episódio",
      "100%",
    ],
    [
      "SerieSemOsEpisodiosDaFonte_OUltimoVistoSemABarra",
      comProgresso("em_andamento", { midia: "serie", onde: { temporada: 2, episodio: 5 }, episodios: [] }),
      "Último visto · T2 E5",
      null,
    ],
    ["LivroPausado_TextoEBarra", comProgresso("pausado", { midia: "livro", pagina: 120, totalDePaginas: 352 }), "Página 120 de 352", "34%"],
  ])("listaDoBacklog_%s", (_cenario, item, texto, barra) => {
    // Act
    render(<ListaDoBacklog itens={[item]} />);

    // Assert
    expect(within(card()).getByText(texto, { exact: true })).toBeInTheDocument();
    const cheia = card().querySelector<HTMLElement>(".progresso-barra-cheia");
    expect(cheia?.style.width ?? null).toBe(barra);
  });

  it.each<[string, ItemDoBacklog]>([
    ["LivroEmQuero", comProgresso("quero", { midia: "livro", pagina: 120, totalDePaginas: 352 })],
    ["LivroConcluido", comProgresso("concluido", { midia: "livro", pagina: 352, totalDePaginas: 352 })],
    ["LivroSemNenhumaPagina", comProgresso("em_andamento", { midia: "livro", pagina: null, totalDePaginas: 352 })],
  ])("listaDoBacklog_%s_SemOProgresso", (_cenario, item) => {
    // Act
    render(<ListaDoBacklog itens={[item]} />);

    // Assert
    expect(card().querySelector(".item-do-backlog-progresso")).toBeNull();
    expect(screen.getByRole("link").textContent).not.toMatch(/página/i);
  });

  it("listaDoBacklog_LivroLendo_OLeitorDeTelaOuveOProgressoDepoisDoStatus", () => {
    // Act
    render(<ListaDoBacklog itens={[ITENS[0]]} />);

    // Assert: o desenho do progresso é escondido, e o nome do link diz o mesmo
    expect(screen.getByRole("link")).toHaveAccessibleName(/, Lendo · desde 4 de dezembro.*, Página 120 de 352$/);
    expect(card().querySelector(".item-do-backlog-progresso")).toHaveAttribute("aria-hidden", "true");
  });
});
