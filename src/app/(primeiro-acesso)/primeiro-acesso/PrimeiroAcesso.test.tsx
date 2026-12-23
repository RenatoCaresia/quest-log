import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { AcoesDoBacklog } from "@/lib/backlog/na-busca";
import type { PedirBusca } from "@/lib/busca/espera";
import type { PedirEmAlta } from "@/lib/busca/useEmAlta";
import { BUSCA_DUNA } from "../../(app)/busca/resultados-de-teste";
import { prepararBalconista, comecarIndicacao, type EstadoDoPular } from "./acoes";
import { PrimeiroAcesso, type ItemDaVaga } from "./PrimeiroAcesso";

// As Server Actions de verdade não rodam aqui: cada teste passa um backlog de mentira.
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("./acoes", () => ({ prepararBalconista: vi.fn(), comecarIndicacao: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ children, ...props }: ComponentProps<"a"> & { prefetch?: boolean }) => {
    delete props.prefetch;
    return <a {...props}>{children}</a>;
  },
}));

const INTERESTELAR: ItemDaVaga = { id: "tmdb-filme-157336", titulo: "Interestelar", midia: "filme" };
const HOLLOW_KNIGHT: ItemDaVaga = { id: "igdb-14593", titulo: "Hollow Knight", midia: "jogo" };

function backlogDeMentira(): AcoesDoBacklog {
  return {
    adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado" }),
    mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue({}),
    tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(true),
  };
}

type Opcoes = { itens?: ItemDaVaga[]; acoes?: AcoesDoBacklog; pular?: (anterior: EstadoDoPular) => Promise<EstadoDoPular> };

function desenhar({ itens = [], acoes = backlogDeMentira(), pular = vi.fn().mockResolvedValue({}) }: Opcoes = {}) {
  const pedir = vi.fn<PedirBusca>().mockResolvedValue(BUSCA_DUNA);
  // O "Em alta" da busca vazia (QL-11): o Duna filme também está em alta.
  const pedirEmAlta = vi.fn<PedirEmAlta>().mockResolvedValue({
    fileiras: [{ midia: "filme", resultados: [BUSCA_DUNA.resultados[0]] }],
    foraDoAr: [],
  });
  render(<PrimeiroAcesso itensIniciais={itens} pular={pular} pedir={pedir} pedirEmAlta={pedirEmAlta} acoes={acoes} />);
  return { pular };
}

/** O que cada vaga mostra, na ordem, como o leitor de tela lê. */
function vagas() {
  const lista = screen.getByRole("list", { name: "Obras na estante" });
  return within(lista)
    .queryAllByRole("listitem")
    .map((vaga) => vaga.textContent);
}

async function adicionarODunaFilme() {
  await userEvent.type(screen.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }), "duna");
  await userEvent.click(await screen.findByRole("button", { name: "Adicionar Duna (filme) ao backlog" }));
}

// Critérios em docs/features/ql-01-conta.feature, regra do primeiro acesso (S2-01).
describe("PrimeiroAcesso", () => {
  it("primeiroAcesso_SemItens_ContagemZeradaEAgoraNao", () => {
    // Arrange
    desenhar();

    // Act
    const contador = screen.getByText("0 na estante");

    // Assert: o contador é anunciado a cada mudança
    expect(vagas()).toEqual([]);
    expect(contador).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: "Agora não" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ir para o Início" })).not.toBeInTheDocument();
  });

  it("primeiroAcesso_VoltouCom2Itens_MostraAsDuasObras", () => {
    // Arrange: saiu no meio e voltou depois (cenário "Sair no meio e voltar depois")
    desenhar({ itens: [INTERESTELAR, HOLLOW_KNIGHT] });

    // Act
    const ocupadas = vagas();

    // Assert
    expect(ocupadas).toEqual(["InterestelarFilme", "Hollow KnightJogo"]);
    expect(screen.getByText("2 na estante")).toBeInTheDocument();
  });

  it("primeiroAcesso_AdicionaOTerceiro_PodeContinuarAteOBalconista", async () => {
    // Arrange
    desenhar({ itens: [INTERESTELAR, HOLLOW_KNIGHT] });

    // Act
    await adicionarODunaFilme();

    // Assert: a pessoa não é levada sozinha; o botão aparece no lugar do "Agora não"
    expect(await screen.findByText("3 na estante")).toBeInTheDocument();
    expect(vagas()).toEqual(["InterestelarFilme", "Hollow KnightJogo", "DunaFilme"]);
    expect(screen.getByRole("button", { name: "Continuar" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Agora não" })).not.toBeInTheDocument();
  });

  it("primeiroAcesso_FiltraEscolheETentaNovamente_SoSaiDepoisDeGravar", async () => {
    // Arrange
    const filme = { ...INTERESTELAR, ano: 2014, capa: null, autoria: null, minutos: 169, generos: "Ficção científica" };
    vi.mocked(prepararBalconista).mockResolvedValueOnce({ obras: [filme] });
    vi.mocked(comecarIndicacao).mockResolvedValueOnce({ erro: "Tente de novo." }).mockResolvedValueOnce({});
    const { pular } = desenhar({ itens: [{ ...INTERESTELAR, status: "quero" }] });
    const clicar = async (name: string) => userEvent.click(await screen.findByRole("button", { name }));
    // Act
    await clicar("Continuar");
    await clicar("Até 1 h");
    expect(screen.getByRole("status")).toHaveTextContent("Nenhuma obra");
    await clicar("Limpar filtros");
    await clicar("Reflexão");
    await clicar("Escolher pra mim");
    expect(screen.queryByRole("button", { name: "Outra fita" })).not.toBeInTheDocument();
    await clicar("Começar");
    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Tente de novo.");
    expect(pular).not.toHaveBeenCalled();
    await clicar("Começar");
    expect(comecarIndicacao).toHaveBeenCalledWith(filme.id);
    expect(pular).toHaveBeenCalledTimes(1);
  });

  it("primeiroAcesso_OutraFitaEPular_NaoIniciaNenhumaObra", async () => {
    // Arrange
    const obras = [INTERESTELAR, HOLLOW_KNIGHT].map(item => ({ ...item, capa: null, autoria: null, ano: null }));
    vi.mocked(prepararBalconista).mockResolvedValueOnce({ obras });
    vi.mocked(comecarIndicacao).mockClear();
    const { pular } = desenhar({ itens: obras.map(o => ({ ...o, status: "quero" })) });
    const clicar = async (name: string) => userEvent.click(await screen.findByRole("button", { name }));
    // Act
    await clicar("Continuar");
    await clicar("Escolher pra mim");
    const primeira = screen.getByRole("heading").textContent;
    await clicar("Outra fita");
    expect(screen.getByRole("heading").textContent).not.toBe(primeira);
    await clicar("Ajustar preferências");
    await clicar("Pular");
    // Assert
    expect(comecarIndicacao).not.toHaveBeenCalled();
    expect(pular).toHaveBeenCalledTimes(1);
  });

  // docs/features/ql-03-adicionar.feature, "No primeiro acesso, um concluído libera o Início".
  it("primeiroAcesso_AdicionaUmConcluido_ApareceIrParaOInicio", async () => {
    // Arrange
    desenhar();
    await userEvent.type(screen.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }), "duna");

    // Act
    await userEvent.click(await screen.findByRole("button", { name: "Adicionar Duna (filme) com outro status" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Concluído" }));

    // Assert
    expect(await screen.findByRole("link", { name: "Ir para o Início" })).toBeInTheDocument();
    expect(screen.getByText("1 na estante")).toBeInTheDocument();
  });

  it("primeiroAcesso_MudaOAdicionadoParaConcluido_ApareceIrParaOInicio", async () => {
    // Arrange
    desenhar();
    await adicionarODunaFilme();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Mudar o status de Duna (filme)" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Concluído" }));

    // Assert
    expect(await screen.findByRole("link", { name: "Ir para o Início" })).toBeInTheDocument();
  });

  it("primeiroAcesso_DesfazOQueAdicionou_AVagaVoltaAFicarLivre", async () => {
    // Arrange
    const acoes = backlogDeMentira();
    desenhar({ acoes });
    await adicionarODunaFilme();
    await screen.findByText("1 na estante");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));

    // Assert
    expect(await screen.findByText("0 na estante")).toBeInTheDocument();
    expect(vagas()).toEqual([]);
    expect(acoes.tirar).toHaveBeenCalledWith("tmdb-filme-438631");
  });

  it("primeiroAcesso_JaEstavaNoBacklog_NaoContaDeNovo", async () => {
    // Arrange: um toque em outra aba já tinha adicionado o filme
    const acoes = backlogDeMentira();
    vi.mocked(acoes.adicionar).mockResolvedValue({ resultado: "ja_estava", status: "quero" });
    desenhar({ acoes });

    // Act
    await adicionarODunaFilme();

    // Assert
    expect(screen.getByText("0 na estante")).toBeInTheDocument();
  });

  it("primeiroAcesso_AgoraNao_PulaOPrimeiroAcesso", async () => {
    // Arrange
    const { pular } = desenhar();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Agora não" }));

    // Assert
    expect(pular).toHaveBeenCalledTimes(1);
  });

  it("primeiroAcesso_NaoDeuParaPular_AvisaEContinuaNaTela", async () => {
    // Arrange
    desenhar({ pular: vi.fn().mockResolvedValue({ erro: "Não deu para pular agora. Tente de novo em alguns minutos." }) });

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Agora não" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para pular agora. Tente de novo em alguns minutos.");
    expect(screen.getByRole("button", { name: "Agora não" })).toBeInTheDocument();
  });

  it("primeiroAcesso_ABuscaDentroDaTela_UmTituloSoEOCampoAVista", () => {
    // Arrange
    desenhar();

    // Act
    const titulos = screen.getAllByRole("heading", { level: 1 });

    // Assert: sem o "Buscar" da tela de busca, e com o campo também no computador
    expect(titulos.map((titulo) => titulo.textContent)).toEqual(["O que vai na sua estante?"]);
    expect(screen.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).closest(".md\\:hidden")).toBeNull();
  });

  // docs/features/ql-11-em-alta.feature, "o primeiro acesso também mostra o Em alta".
  it("primeiroAcesso_AdicionaUmTituloEmAlta_OcupaAVagaEOContadorAvanca", async () => {
    // Arrange
    desenhar();
    const filmes = await screen.findByRole("list", { name: "Em alta" });

    // Act
    await userEvent.click(within(filmes).getByRole("button", { name: "Adicionar Duna (filme) ao backlog" }));

    // Assert
    expect(await screen.findByText("1 na estante")).toBeInTheDocument();
    expect(vagas()).toEqual(["DunaFilme"]);
  });
});

it("filtra as capas por mídia e conserva a seleção ao limpar a busca", async () => {
  desenhar();
  await adicionarODunaFilme();
  await userEvent.click(screen.getByRole("button", { name: "Livros" }));
  expect(screen.queryByRole("button", { name: "Mudar o status de Duna (filme)" })).not.toBeInTheDocument();
  await userEvent.clear(screen.getByRole("searchbox"));
  await userEvent.click(screen.getByRole("button", { name: "Tudo" }));
  expect(await screen.findByRole("button", { name: "Mudar o status de Duna (filme)" })).toBeInTheDocument();
});
