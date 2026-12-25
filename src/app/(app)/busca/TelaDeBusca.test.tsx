import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Activity, type ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { AcoesDoBacklog } from "@/lib/backlog/na-busca";
import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import type { PedirBusca } from "@/lib/busca/espera";
import type { PedirEmAlta } from "@/lib/busca/useEmAlta";
import { premioDeTeste } from "@/lib/quests/premio-de-teste";
import { BuscaDoApp, useBuscaDoApp } from "../BuscaDoApp";
import { BUSCA_COM_14, BUSCA_DUNA } from "./resultados-de-teste";
import { BuscarOTermoDoEndereco, TelaDeBusca } from "./TelaDeBusca";

// As Server Actions de verdade não rodam aqui: cada teste passa um backlog de mentira.
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn(), tirarDoBacklog: vi.fn() }));
const navegacao = vi.hoisted(() => ({ caminho: "/busca", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navegacao.caminho,
  useRouter: () => ({ push: navegacao.push }),
}));
vi.mock("next/link", () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ href, children, prefetch, ...resto }: ComponentProps<"a"> & { href: string; prefetch?: boolean }) => (
    <a href={href} data-prefetch={prefetch} {...resto}>
      {children}
    </a>
  ),
}));

function backlogDeMentira(acoes: Partial<AcoesDoBacklog> = {}): AcoesDoBacklog {
  return {
    adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado" }),
    mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue({}),
    tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(true),
    ...acoes,
  };
}

/** Um "Em alta" sem nenhuma fileira: os testes da busca não dependem da rota /api/em-alta. */
const semEmAlta: PedirEmAlta = async () => ({ fileiras: [], foraDoAr: [] });

function desenhar(pedir: PedirBusca, termoInicial?: string, acoes: AcoesDoBacklog = backlogDeMentira()) {
  render(<TelaDeBusca pedir={pedir} pedirEmAlta={semEmAlta} termoInicial={termoInicial} acoes={acoes} />);
  return screen.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });
}

const responde = (resposta: RespostaDaBusca) => vi.fn<PedirBusca>().mockResolvedValue(resposta);

/** Cada linha da lista, na ordem: o título e as partes da linha de baixo, como o leitor de tela lê. */
async function fitasNaLista() {
  const lista = await screen.findByRole("list", { name: "Fitas encontradas" });
  return within(lista)
    .getAllByRole("listitem")
    .map((linha) => {
      const titulo = linha.querySelector(".linha-da-fita-titulo")?.textContent ?? "";
      const partes = Array.from(linha.querySelectorAll(".linha-da-fita-meta > span"), (parte) => parte.textContent);
      return [titulo, ...partes].join(" | ");
    });
}

// Critérios em docs/features/ql-02-busca.feature.
describe("TelaDeBusca", () => {
  it("telaDeBusca_DigitaDuna_MostraAsLinhasEAnunciaQuantas", async () => {
    // Arrange
    const campo = desenhar(responde(BUSCA_DUNA));

    // Act
    await userEvent.type(campo, "duna");
    const linhas = await fitasNaLista();

    // Assert: o título, a mídia, a autoria e o ano, e a nota (a autoria voltou em 09/12/2026)
    expect(linhas).toEqual([
      "Duna | filme | 2021 | nota 3,9",
      "Duna: A Profecia | série | 2024 | sem nota",
      "Duna | livro | Frank Herbert · 1965 | nota 4,3",
      "O Messias de Duna | livro | Frank Herbert · 1969 | nota 3,9",
    ]);
    expect(screen.getByText("4 fitas encontradas")).toBeInTheDocument();
  });

  it("telaDeBusca_UmaLetra_ADicaEOEmAltaSemBuscar", async () => {
    // Arrange
    const pedir = responde(BUSCA_DUNA);
    const campo = desenhar(pedir);

    // Act
    await userEvent.type(campo, "d");
    await new Promise((pronto) => setTimeout(pronto, 400));

    // Assert: com 1 letra, a dica das 2 letras e o "Em alta" (QL-11)
    expect(screen.getByText("A busca começa a partir de 2 letras.")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Em alta" })).toBeInTheDocument();
    expect(pedir).not.toHaveBeenCalled();
  });

  it("telaDeBusca_FiltroDeLivros_SoLivrosEDeNovoVoltaTudo", async () => {
    // Arrange
    const campo = desenhar(responde(BUSCA_DUNA));
    await userEvent.type(campo, "duna");
    await fitasNaLista();
    const livros = screen.getByRole("button", { name: "Livros: 2 resultados" });

    // Act
    await userEvent.click(livros);
    const soLivros = await fitasNaLista();
    await userEvent.click(livros);
    const tudo = await fitasNaLista();

    // Assert
    expect({ soLivros: soLivros.length, tudo: tudo.length }).toEqual({ soLivros: 2, tudo: 4 });
  });

  it("telaDeBusca_JogosForaDoAr_AvisoFiltroTracejadoETentarDeNovo", async () => {
    // Arrange
    const pedir = responde({ ...BUSCA_DUNA, foraDoAr: ["jogo"] });
    const campo = desenhar(pedir);
    await userEvent.type(campo, "duna");
    await fitasNaLista();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    // Assert
    expect(screen.getByText("Não conseguimos buscar jogos agora. Mostrando o resto.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jogos: fora do ar agora" })).toBeDisabled();
    expect(pedir).toHaveBeenCalledTimes(2);
  });

  it("telaDeBusca_NenhumResultado_NenhumaFitaNessaPrateleira", async () => {
    // Arrange
    const campo = desenhar(responde({ resultados: [], foraDoAr: [] }));

    // Act
    await userEvent.type(campo, "xyzxyz");

    // Assert
    expect(await screen.findByText("Nenhuma fita nessa prateleira")).toBeInTheDocument();
    expect(screen.getByText("Tente outro nome, ou confira a grafia.")).toBeInTheDocument();
  });

  it("telaDeBusca_ABuscaFalha_AvisoComTentarDeNovo", async () => {
    // Arrange: sem internet, nem a nossa rota responde
    const campo = desenhar(vi.fn<PedirBusca>().mockRejectedValue(new TypeError("Failed to fetch")));

    // Act
    await userEvent.type(campo, "duna");

    // Assert
    expect(await screen.findByText("Não deu para buscar agora. Confira a sua conexão.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("telaDeBusca_ChegaPeloVerTodas_BuscaOTermoDoEndereco", async () => {
    // Arrange
    const pedir = responde(BUSCA_DUNA);

    // Act
    const campo = desenhar(pedir, "duna");
    const capas = await fitasNaLista();

    // Assert
    expect({ campo: (campo as HTMLInputElement).value, capas: capas.length, termo: pedir.mock.calls[0][0] }).toEqual({
      campo: "duna",
      capas: 4,
      termo: "duna",
    });
  });

  it("telaDeBusca_TermoDoEnderecoChegaDepoisDaTela_PreencheOCampoEBusca", async () => {
    // Arrange: a página manda a tela pronta e o termo do endereço chega depois, no Suspense
    const pedir = responde(BUSCA_DUNA);

    // Act
    render(
      <TelaDeBusca pedir={pedir} pedirEmAlta={semEmAlta} acoes={backlogDeMentira()}>
        <BuscarOTermoDoEndereco termo="duna" />
      </TelaDeBusca>,
    );
    const capas = await fitasNaLista();

    // Assert
    const campo = screen.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }) as HTMLInputElement;
    expect({ campo: campo.value, capas: capas.length, pedidos: pedir.mock.calls.map(([termo]) => termo) }).toEqual({
      campo: "duna",
      capas: 4,
      pedidos: ["duna"],
    });
  });

  it("telaDeBusca_EnderecoSemTermo_MostraOEmAltaSemBuscar", async () => {
    // Arrange
    const pedir = responde(BUSCA_DUNA);

    // Act
    render(
      <TelaDeBusca pedir={pedir} pedirEmAlta={semEmAlta} acoes={backlogDeMentira()}>
        <BuscarOTermoDoEndereco termo="" />
      </TelaDeBusca>,
    );

    // Assert
    expect(await screen.findByRole("heading", { name: "Em alta" })).toBeInTheDocument();
    expect(pedir).not.toHaveBeenCalled();
  });

  it("telaDeBusca_DigitouAntesDeAPaginaCarregar_BuscaQuandoCarrega", async () => {
    // Arrange: a tela chega pronta do servidor, mas o JavaScript ainda não carregou
    const pedir = responde(BUSCA_DUNA);
    const pagina = document.createElement("div");
    const acoes = backlogDeMentira();
    pagina.innerHTML = renderToString(<TelaDeBusca pedir={pedir} pedirEmAlta={semEmAlta} acoes={acoes} />);
    document.body.append(pagina);
    // A pessoa já digitou, e o React ainda não estava ouvindo o campo.
    pagina.querySelector("input")!.value = "duna";

    // Act: o JavaScript carrega
    const raiz = await act(async () => hydrateRoot(pagina, <TelaDeBusca pedir={pedir} pedirEmAlta={semEmAlta} acoes={acoes} />));

    // Assert: a busca sai com o que já estava no campo
    expect(await fitasNaLista()).toHaveLength(4);
    act(() => raiz.unmount());
    pagina.remove();
  });

  // QL-03: adicionar pela lista (docs/features/ql-03-adicionar.feature).
  it("telaDeBusca_AdicionaODuna_SeloNoBacklogEAvisoComDesfazer", async () => {
    // Arrange
    const acoes = backlogDeMentira();
    const campo = desenhar(responde(BUSCA_DUNA), undefined, acoes);
    await userEvent.type(campo, "duna");
    await fitasNaLista();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Adicionar Duna (filme) ao backlog" }));

    // Assert
    expect(screen.getByRole("link", { name: "Duna (filme), no backlog · Quero: ver o backlog" })).toBeInTheDocument();
    expect(screen.getByText("Duna entrou no backlog como Quero.")).toBeInTheDocument();
    expect(acoes.adicionar).toHaveBeenCalledWith(BUSCA_DUNA.resultados[0], "quero");
  });

  /** Busca "duna" e adiciona o filme como Concluído, com o XP que o servidor mandar. */
  async function concluirODuna(xp: MudancaDeXp, acoes: Partial<AcoesDoBacklog> = {}) {
    const todas = backlogDeMentira({ adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado", xp }), ...acoes });
    await userEvent.type(desenhar(responde(BUSCA_DUNA), undefined, todas), "duna");
    await fitasNaLista();
    await userEvent.click(screen.getByRole("button", { name: "Adicionar Duna (filme) com outro status" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Concluído" }));
    return todas;
  }

  // docs/features/ql-03-adicionar.feature, "Adicionar como concluído vale como concluir".
  it("telaDeBusca_AdicionaConcluido_OAvisoMostraOXpEODarNota", async () => {
    // Act
    const acoes = await concluirODuna({ antes: 1000, depois: 1500 });

    // Assert
    expect(acoes.adicionar).toHaveBeenCalledWith(BUSCA_DUNA.resultados[0], "concluido");
    expect(await screen.findByText("+500 XP")).toBeInTheDocument();
    expect(screen.getByText(/Duna entrou no backlog como Concluído\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dar nota" })).toHaveAttribute("href", "/backlog/tmdb-filme-438631");
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("telaDeBusca_ConcluidoQueCompletaUmaQuest_ComemoraPorCimaEFechaNaBusca", async () => {
    // Arrange
    await concluirODuna({ antes: 1000, depois: 1750, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 250 })] });
    const comemoracao = await screen.findByRole("dialog", { name: "Duna: Filme concluído" });

    // Act: fecha a telinha da quest, que abre por cima da caixa, e depois a caixa
    await userEvent.click(await screen.findByRole("button", { name: "Continuar" }));
    const [daQuest] = comemoracao.querySelectorAll(".comemoracao-premio");
    const textoDaQuest = daQuest.textContent;
    await userEvent.click(within(comemoracao).getByRole("button", { name: "Voltar à Busca" }));

    // Assert: a lista continua, com o aviso, que ainda deixa desfazer
    expect(textoDaQuest).toBe("Quest completadaConcluir 1 filme em 7 dias+250 XP");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("link", { name: "Duna (filme), no backlog · Concluído: ver o backlog" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
  });

  it("telaDeBusca_TrocaPeloSelo_OSeloMudaNaHoraEVoltaSeFalhar", async () => {
    // Arrange: o livro já está no backlog, e o servidor demora e recusa
    let recusar = () => {};
    const acoes = backlogDeMentira({
      mudar: vi.fn<AcoesDoBacklog["mudar"]>(() => new Promise((pronto) => (recusar = () => pronto({ erro: "Não deu" })))),
    });
    const campo = desenhar(responde({ ...BUSCA_DUNA, noBacklog: { "tmdb-filme-438631": "quero" } }), undefined, acoes);
    await userEvent.type(campo, "duna");
    await fitasNaLista();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Mudar o status de Duna (filme)" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Assistindo" }));
    const naHora = screen.getByRole("link", { name: "Duna (filme), no backlog · Assistindo: ver o backlog" });
    const aviso = screen.getByText("Duna mudou para Assistindo.");
    await act(async () => recusar());

    // Assert
    expect([naHora, aviso]).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Duna (filme), no backlog · Quero: ver o backlog" })).toBeInTheDocument();
    expect(screen.getByText("Não deu para mudar o status de Duna agora.")).toBeInTheDocument();
  });

  it("telaDeBusca_DesfazLogoDepois_ALinhaVoltaAoAdicionar", async () => {
    // Arrange
    const acoes = backlogDeMentira();
    const campo = desenhar(responde(BUSCA_DUNA), undefined, acoes);
    await userEvent.type(campo, "duna");
    await fitasNaLista();
    await userEvent.click(screen.getByRole("button", { name: "Adicionar Duna (filme) ao backlog" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));

    // Assert
    expect(await screen.findByRole("button", { name: "Adicionar Duna (filme) ao backlog" })).toBeInTheDocument();
    expect(acoes.tirar).toHaveBeenCalledWith("tmdb-filme-438631");
  });

  it("telaDeBusca_JaEstaNoBacklog_OSeloMostraOStatusAtual", async () => {
    // Arrange: o livro "Duna" já está sendo lido
    const campo = desenhar(responde({ ...BUSCA_DUNA, noBacklog: { "ol-OL893415W": "em_andamento" } }));

    // Act
    await userEvent.type(campo, "duna");
    await fitasNaLista();

    // Assert
    expect(screen.getByRole("link", { name: "Duna (livro), no backlog · Lendo: ver o backlog" })).toHaveAttribute("href", "/backlog");
    expect(screen.queryByRole("button", { name: "Adicionar Duna (livro) ao backlog" })).not.toBeInTheDocument();
  });

  it("telaDeBusca_SemConexaoAoAdicionar_AvisoETentarDeNovo", async () => {
    // Arrange
    const acoes = backlogDeMentira({ adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "falhou" }) });
    const campo = desenhar(responde(BUSCA_DUNA), undefined, acoes);
    await userEvent.type(campo, "duna");
    await fitasNaLista();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Adicionar Duna (filme) ao backlog" }));

    // Assert: a linha volta ao "Adicionar", e o aviso oferece tentar de novo
    expect(await screen.findByText("Não deu para adicionar agora.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar Duna (filme) ao backlog" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  // A dica dos livros (docs/features/ql-02-busca.feature, "Quando aparece a dica dos livros").
  it("telaDeBusca_SoFilmesENenhumLivro_DicaNoFimDaLista", async () => {
    // Arrange: como "uma memória chamada império", que a Open Library não tem em português
    const campo = desenhar(responde(BUSCA_COM_14));

    // Act
    await userEvent.type(campo, "uma memória chamada império");
    const lista = await screen.findByRole("list", { name: "Fitas encontradas" });

    // Assert: a dica vem depois da lista
    const dica = screen.getByText("Não achou o livro? Busque pelo título original ou pelo nome do autor.");
    expect(lista.compareDocumentPosition(dica) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("telaDeBusca_NenhumResultado_DicaAbaixoDaPrateleira", async () => {
    // Arrange
    const campo = desenhar(responde({ resultados: [], foraDoAr: [] }));

    // Act
    await userEvent.type(campo, "xyzxyz");
    const prateleira = await screen.findByText("Nenhuma fita nessa prateleira");

    // Assert
    const dica = screen.getByText("Não achou o livro? Busque pelo título original ou pelo nome do autor.");
    expect(prateleira.compareDocumentPosition(dica) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("telaDeBusca_ComLivros_SemADica", async () => {
    // Arrange
    const campo = desenhar(responde(BUSCA_DUNA));

    // Act
    await userEvent.type(campo, "duna");
    await fitasNaLista();

    // Assert
    expect(screen.queryByText("Não achou o livro? Busque pelo título original ou pelo nome do autor.")).not.toBeInTheDocument();
  });

  it("telaDeBusca_OpenLibraryForaDoAr_SoOAvisoSemADica", async () => {
    // Arrange
    const campo = desenhar(responde({ resultados: BUSCA_DUNA.resultados.slice(0, 2), foraDoAr: ["livro"] }));

    // Act
    await userEvent.type(campo, "duna");
    await fitasNaLista();

    // Assert
    expect(screen.getByText("Não conseguimos buscar livros agora. Mostrando o resto.")).toBeInTheDocument();
    expect(screen.queryByText("Não achou o livro? Busque pelo título original ou pelo nome do autor.")).not.toBeInTheDocument();
  });
});

/** Um pedaço da barra de fitas de mentira: digita no campo da barra, como a pessoa faria. */
function DigitarNaBarra({ termo }: { termo: string }) {
  const busca = useBuscaDoApp();
  return (
    <button type="button" onClick={() => busca?.digitar(termo)}>
      {termo ? `Digitar ${termo} na barra` : "Digitar na barra"}
    </button>
  );
}

// Gherkin S2-02: no celular, quem busca é o campo da barra de fitas (14/12/2026).
describe("TelaDeBusca, com o campo da barra do celular", () => {
  it("telaDeBusca_ComABarraDoApp_SemCampoNaPagina", () => {
    // Arrange
    render(
      <BuscaDoApp>
        <TelaDeBusca pedir={responde(BUSCA_DUNA)} pedirEmAlta={semEmAlta} acoes={backlogDeMentira()} />
      </BuscaDoApp>,
    );

    // Act
    const campo = screen.queryByRole("searchbox");

    // Assert: quem busca é a barra
    expect(campo).toBeNull();
  });

  // Bug visto no ponta a ponta em 14/12/2026: com o campo da página escondido, a dica sumia junto.
  it("telaDeBusca_ComABarraDoCelular_ADicaDas2LetrasFicaAVista", () => {
    // Arrange
    render(
      <BuscaDoApp>
        <TelaDeBusca pedir={responde(BUSCA_DUNA)} pedirEmAlta={semEmAlta} acoes={backlogDeMentira()} />
      </BuscaDoApp>,
    );

    // Act
    const aVista = screen
      .getAllByText("A busca começa a partir de 2 letras.")
      .filter((dica) => !dica.classList.contains("sr-only"));

    // Assert
    expect(aVista).toHaveLength(1);
  });

  it("telaDeBusca_DigitouNaBarra_BuscaEMostraAsLinhas", async () => {
    // Arrange
    const pedir = responde(BUSCA_DUNA);
    render(
      <BuscaDoApp>
        <DigitarNaBarra termo="duna" />
        <TelaDeBusca pedir={pedir} pedirEmAlta={semEmAlta} acoes={backlogDeMentira()} />
      </BuscaDoApp>,
    );

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Digitar duna na barra" }));
    const linhas = await fitasNaLista();

    // Assert
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(linhas).toHaveLength(4);
  });

  // Bug visto no ponta a ponta em 14/12/2026: o Next guarda a Busca escondida quando a pessoa sai
  // dela, e na volta a tela buscava de novo o termo antigo, que ficou no campo escondido da página.
  it("telaDeBusca_SaiuEVoltouComABarraLimpa_MostraOEmAltaSemBuscarDeNovo", async () => {
    // Arrange
    const pedir = responde(BUSCA_DUNA);
    function App({ naBusca }: { naBusca: boolean }) {
      return (
        <BuscaDoApp>
          <DigitarNaBarra termo="duna" />
          <DigitarNaBarra termo="" />
          <Activity mode={naBusca ? "visible" : "hidden"}>
            <TelaDeBusca pedir={pedir} pedirEmAlta={semEmAlta} acoes={backlogDeMentira()} />
          </Activity>
        </BuscaDoApp>
      );
    }
    const { rerender } = render(<App naBusca />);
    await userEvent.click(screen.getByRole("button", { name: "Digitar duna na barra" }));
    await fitasNaLista();

    // Act: sai da Busca, a barra limpa o campo, e a pessoa volta
    rerender(<App naBusca={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Digitar na barra" }));
    rerender(<App naBusca />);

    // Assert
    await act(async () => {});
    expect(screen.queryByRole("list", { name: "Fitas encontradas" })).toBeNull();
    expect(pedir).toHaveBeenCalledTimes(1);
  });

  it("telaDeBusca_DentroDeOutraTela_ContinuaComOProprioCampo", () => {
    // Arrange: o primeiro acesso não tem a barra de fitas
    render(
      <BuscaDoApp>
        <TelaDeBusca pedir={responde(BUSCA_DUNA)} pedirEmAlta={semEmAlta} acoes={backlogDeMentira()} dentroDeOutraTela />
      </BuscaDoApp>,
    );

    // Act
    const campo = screen.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });

    // Assert
    expect(campo).toBeInTheDocument();
  });
});
