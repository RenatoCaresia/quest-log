import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { AcoesDoBacklog } from "@/lib/backlog/na-busca";
import type { RespostaDoEmAlta } from "@/lib/busca/emAlta";
import type { PedirBusca } from "@/lib/busca/espera";
import type { PedirEmAlta } from "@/lib/busca/useEmAlta";
import { BuscaDoApp } from "../BuscaDoApp";
import { BUSCA_DUNA, resultado } from "./resultados-de-teste";
import { TelaDeBusca } from "./TelaDeBusca";

// As Server Actions de verdade não rodam aqui: cada teste passa um backlog de mentira.
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/busca", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/link", () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ href, children, prefetch, ...resto }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) => (
    <a href={href} data-prefetch={prefetch} {...resto}>
      {children}
    </a>
  ),
}));

/** O "Em alta" da semana, com um título por mídia. */
const EM_ALTA: RespostaDoEmAlta = {
  fileiras: [
    { midia: "filme", resultados: [resultado("tmdb-filme-1400940", "filme", "Cara-de-Barro", { ano: 2026 })] },
    { midia: "serie", resultados: [resultado("tmdb-serie-64840", "serie", "Signal", { ano: 2016 })] },
    {
      midia: "jogo",
      resultados: [resultado("igdb-52189", "jogo", "Grand Theft Auto VI", { autoria: "Rockstar Games", ano: 2026 })],
    },
    {
      midia: "livro",
      resultados: [resultado("ol-OL17930368W", "livro", "Atomic Habits", { autoria: "James Clear", ano: 2016 })],
    },
  ],
  foraDoAr: [],
};

function backlogDeMentira(): AcoesDoBacklog {
  return {
    adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado" }),
    mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue({}),
    tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(true),
  };
}

type Opcoes = { pedirEmAlta?: PedirEmAlta; pedir?: PedirBusca; acoes?: AcoesDoBacklog };

function desenhar({
  pedirEmAlta = vi.fn<PedirEmAlta>().mockResolvedValue(EM_ALTA),
  pedir = vi.fn<PedirBusca>().mockResolvedValue(BUSCA_DUNA),
  acoes = backlogDeMentira(),
}: Opcoes = {}) {
  render(<TelaDeBusca pedir={pedir} pedirEmAlta={pedirEmAlta} acoes={acoes} />);
  return { campo: screen.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }), pedirEmAlta, acoes };
}

/** Os nomes das listas do "Em alta", na ordem, como o leitor de tela anuncia. */
async function fileiras() {
  await screen.findAllByRole("list", { name: /em alta$/ });
  return screen.getAllByRole("list", { name: /em alta$/ }).map((lista) => lista.getAttribute("aria-label"));
}

// Critérios em docs/features/ql-11-em-alta.feature.
describe("EmAlta", () => {
  it("emAlta_CampoVazio_UmaFileiraPorMidiaNaOrdem", async () => {
    // Arrange e Act
    desenhar();

    // Assert
    expect(await fileiras()).toEqual(["Filmes em alta", "Séries em alta", "Jogos em alta", "Livros em alta"]);
  });

  it("emAlta_UmTitulo_LeOTituloAMidiaAAutoriaEOAno", async () => {
    // Arrange e Act
    desenhar();
    const livros = await screen.findByRole("list", { name: "Livros em alta" });

    // Assert: o mesmo que o leitor de tela lê, e o botão com o nome da busca
    const [livro] = within(livros).getAllByRole("listitem");
    expect(livro).toHaveTextContent("Atomic Habitslivro");
    expect(livro).toHaveTextContent("James Clear · 2016");
    expect(within(livro).getByRole("button", { name: "Adicionar Atomic Habits (livro) ao backlog" })).toBeInTheDocument();
  });

  it("emAlta_TituloJaNoBacklog_SeloNoLugarDoAdicionar", async () => {
    // Arrange: o livro em alta já está no backlog como "Lendo"
    const pedirEmAlta = vi.fn<PedirEmAlta>().mockResolvedValue({ ...EM_ALTA, noBacklog: { "ol-OL17930368W": "em_andamento" } });

    // Act
    desenhar({ pedirEmAlta });
    const livros = await screen.findByRole("list", { name: "Livros em alta" });

    // Assert
    expect(within(livros).getByRole("link", { name: "Atomic Habits (livro), no backlog · Lendo: ver o backlog" })).toBeInTheDocument();
    expect(within(livros).queryByRole("button", { name: /^Adicionar/ })).not.toBeInTheDocument();
  });

  it("emAlta_AdicionaUmJogo_EntraComoQueroEMostraOSelo", async () => {
    // Arrange
    const { acoes } = desenhar();
    const jogos = await screen.findByRole("list", { name: "Jogos em alta" });

    // Act
    await userEvent.click(within(jogos).getByRole("button", { name: "Adicionar Grand Theft Auto VI (jogo) ao backlog" }));

    // Assert: o mesmo aviso da busca, com o "Desfazer"
    expect(acoes.adicionar).toHaveBeenCalledWith(expect.objectContaining({ id: "igdb-52189" }), "quero");
    expect(await screen.findByText("Grand Theft Auto VI entrou no backlog como Quero.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
    expect(
      within(jogos).getByRole("link", { name: "Grand Theft Auto VI (jogo), no backlog · Quero: ver o backlog" }),
    ).toBeInTheDocument();
  });

  it("emAlta_ASetaDeUmJogo_EntraJaComoJogando", async () => {
    // Arrange
    const { acoes } = desenhar();
    const jogos = await screen.findByRole("list", { name: "Jogos em alta" });

    // Act
    await userEvent.click(within(jogos).getByRole("button", { name: "Adicionar Grand Theft Auto VI (jogo) com outro status" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Jogando" }));

    // Assert: o foco fica no selo, que tomou o lugar do "Adicionar"
    expect(acoes.adicionar).toHaveBeenCalledWith(expect.objectContaining({ id: "igdb-52189" }), "em_andamento");
    expect(within(jogos).getByRole("link", { name: "Grand Theft Auto VI (jogo), no backlog · Jogando: ver o backlog" })).toHaveFocus();
  });

  it("emAlta_TmdbForaDoAr_AvisoSemTentarDeNovoNoLugarDeFilmesESeries", async () => {
    // Arrange
    const pedirEmAlta = vi.fn<PedirEmAlta>().mockResolvedValue({ fileiras: EM_ALTA.fileiras.slice(2), foraDoAr: ["filme", "serie"] });

    // Act
    desenhar({ pedirEmAlta });

    // Assert
    expect(await screen.findByText("Não deu para ver o que está em alta em filmes e séries agora.")).toBeInTheDocument();
    expect(await fileiras()).toEqual(["Jogos em alta", "Livros em alta"]);
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).not.toBeInTheDocument();
  });

  it("emAlta_ARotaNaoResponde_AvisoGeralEOCampoFunciona", async () => {
    // Arrange: sem internet, nem a nossa rota responde
    const pedirEmAlta = vi.fn<PedirEmAlta>().mockRejectedValue(new TypeError("Failed to fetch"));
    const pedir = vi.fn<PedirBusca>().mockResolvedValue(BUSCA_DUNA);
    const { campo } = desenhar({ pedirEmAlta, pedir });

    // Act
    expect(await screen.findByText("Não deu para ver o que está em alta agora.")).toBeInTheDocument();
    await userEvent.type(campo, "duna");

    // Assert
    expect(await screen.findByRole("list", { name: "Fitas encontradas" })).toBeInTheDocument();
  });

  it("emAlta_DigitaDuasLetrasEApaga_OsResultadosNoLugarEOEmAltaDeVolta", async () => {
    // Arrange
    const { campo, pedirEmAlta } = desenhar();
    await fileiras();

    // Act: "du" busca; apagar volta ao "Em alta"
    await userEvent.type(campo, "du");
    await screen.findByRole("list", { name: "Fitas encontradas" });
    const comResultados = screen.queryByRole("heading", { name: "Em alta" });
    await userEvent.clear(campo);

    // Assert: o "Em alta" volta sem pedir de novo
    expect(comResultados).not.toBeInTheDocument();
    expect(await fileiras()).toHaveLength(4);
    expect(pedirEmAlta).toHaveBeenCalledTimes(1);
  });

  it("emAlta_FocoNumCardEscondidoEmParte_ARolagemMostraOCardInteiro", async () => {
    // Arrange
    const rolar = vi.spyOn(Element.prototype, "scrollIntoView");
    desenhar();
    const livros = await screen.findByRole("list", { name: "Livros em alta" });
    const [card] = within(livros).getAllByRole("listitem");

    // Act: o Tab chega ao botão do card
    within(card).getByRole("button", { name: "Adicionar Atomic Habits (livro) ao backlog" }).focus();

    // Assert: rola o card inteiro, e não só o botão, sem pular a página
    expect(rolar).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    expect(rolar.mock.contexts.at(-1)).toBe(card);
  });

  it("emAlta_CliqueNoAdicionar_NaoRolaATelaDebaixoDoMouse", async () => {
    // Arrange: rolar entre apertar e soltar o botão faz o navegador perder o clique
    const rolar = vi.spyOn(Element.prototype, "scrollIntoView");
    desenhar();
    const livros = await screen.findByRole("list", { name: "Livros em alta" });
    const botao = within(livros).getByRole("button", { name: "Adicionar Atomic Habits (livro) ao backlog" });
    // O jsdom trata todo foco como o do teclado; o navegador, não. O clique de verdade está em e2e/em-alta.spec.ts.
    vi.spyOn(botao, "matches").mockImplementation((seletor) => seletor !== ":focus-visible");
    rolar.mockClear();

    // Act
    await userEvent.setup().pointer({ target: botao, keys: "[MouseLeft>]" });

    // Assert
    expect(botao).toHaveFocus();
    expect(rolar).not.toHaveBeenCalled();
    rolar.mockRestore();
    rolar.mockRestore();
  });
});

// Pedido do Renato em 24/12/2026: tocar num título leva à página dele, e não só o botão responde.
describe("EmAlta, o card inteiro abre a página do título", () => {
  const DO_BACKLOG: RespostaDoEmAlta = { ...EM_ALTA, noBacklog: { "igdb-52189": "concluido" } };

  it("emAlta_NoApp_LevaAPaginaDaMidiaOuAFicha", async () => {
    // Act
    render(
      <BuscaDoApp>
        <TelaDeBusca pedirEmAlta={async () => DO_BACKLOG} acoes={backlogDeMentira()} />
      </BuscaDoApp>,
    );

    // Assert
    expect(await screen.findByRole("link", { name: "Cara-de-Barro" })).toHaveAttribute("href", "/busca/tmdb-filme-1400940");
    expect(screen.getByRole("link", { name: "Grand Theft Auto VI" })).toHaveAttribute("href", "/backlog/igdb-52189?de=busca");
  });

  it("emAlta_NoPrimeiroAcesso_SoOBotaoResponde", async () => {
    // Act
    desenhar({ pedirEmAlta: async () => DO_BACKLOG });

    // Assert: uma ficha tiraria a pessoa do passo a passo
    expect(await screen.findByText("Cara-de-Barro")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Cara-de-Barro" })).not.toBeInTheDocument();
  });
});
