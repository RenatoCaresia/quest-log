import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { compararPorMidia, naOrdemDoGosto } from "@/domain/social/compatibilidade";
import type { Midia } from "@/lib/busca/resultado";
import type { Compatibilidade, TituloEmComum } from "@/lib/social/compatibilidade";
import type { Comunidade, Pessoa } from "./tipos";
import { Social } from "./Social";
import { agir, compararCom, lerComunidade } from "./acoes";

// docs/features/ql-14-compatibilidade.feature (23/12/2026).
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }) }));
vi.mock("./acoes", () => ({ agir: vi.fn(), compararCom: vi.fn(), lerComunidade: vi.fn(), buscarObras: vi.fn(), buscarPessoas: vi.fn() }));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), tirarDoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn() }));

const bruno: Pessoa = { chave: "bruno", nome: "Bruno", avatar: "livro", usuario: "brunoo", moldura: "simples", titulo: null, fundo: "fita", biografia: null, xp: 0 };
const dados: Comunidade = {
  amigos: [bruno], meuUsuario: "ana", pedidos: [], solicitados: [], enviadas: [], bloqueados: [], ocultas: 0, mais: false, fotos: "amigos",
  preferencias: { amigos: true, notas: true, obras: true, conquistas: true, quests: true, favoritos: true }, atividades: [],
};

type Notas = [minha: number, dele: number];
const titulos = (midia: Midia, notas: Notas[], nome: string = midia): TituloEmComum[] => notas.map(([minha, dele], i) => ({
  id: `${midia}-${i + 1}`, titulo: `${nome} ${i + 1}`, midia, minha, dele, status: "concluido", autoria: null, tituloOriginal: null, capa: null, ano: null, nota: null,
}));
const comparacao = (lista: TituloEmComum[]): Compatibilidade => ({ situacao: "comparacao", ...compararPorMidia(lista), titulos: naOrdemDoGosto(lista) });

/** As dez notas do cenário "Um amigo mais exigente ainda combina comigo". */
const EXIGENTE: Notas[] = [[10, 6], [10, 6], [9, 5], [9, 5], [8, 4], [8, 4], [7, 3], [7, 3], [6, 2], [5, 1]];
const OPOSTO: Notas[] = [[10, 4], [10, 4], [8, 6], [8, 6], [7, 7], [7, 7], [6, 8], [6, 8], [4, 10], [4, 10]];

async function abrirACompatibilidade(resposta: Compatibilidade | null) {
  vi.mocked(compararCom).mockResolvedValue(resposta);
  const usuario = userEvent.setup();
  render(<Social inicial={dados} />);
  await usuario.click(screen.getByRole("button", { name: /Bruno/ }));
  const janela = within(screen.getByRole("dialog", { name: "Bruno" }));
  await usuario.click(janela.getByRole("button", { name: "Compatibilidade" }));
  return { usuario, janela };
}
type Janela = Awaited<ReturnType<typeof abrirACompatibilidade>>["janela"];
const nomesDosTitulos = (janela: Janela) => janela.queryAllByRole("link", { name: /^(?!Abrir )/ }).map((link) => link.textContent);
const linhas = (janela: Janela) =>
  within(janela.getByRole("list", { name: "Em cada mídia" })).getAllByRole("listitem").map((linha) => linha.textContent?.replace(/\s+/g, " ").trim());

// Com as chaves: devolver a simulação faria o Vitest chamá-la como limpeza, depois do teste.
beforeEach(() => { vi.mocked(compararCom).mockReset(); });

describe("Compatibilidade", () => {
  it("cartao_AoAbrir_TemAsDuasAbasComOPerfilAberto", async () => {
    // Arrange
    const usuario = userEvent.setup();
    render(<Social inicial={dados} />);
    // Act
    await usuario.click(screen.getByRole("button", { name: /Bruno/ }));
    // Assert
    const janela = within(screen.getByRole("dialog", { name: "Bruno" }));
    expect(janela.getByRole("button", { name: "Perfil" })).toHaveAttribute("aria-pressed", "true");
    expect(janela.getByRole("button", { name: "Compatibilidade" })).toHaveAttribute("aria-pressed", "false");
    expect(janela.getByRole("region", { name: "Prévia do cartão" })).toBeVisible();
    // Abrir o cartão não pede a comparação.
    expect(compararCom).not.toHaveBeenCalled();
  });

  it("cartao_QuemNaoEAmigo_NaoTemAsAbas", async () => {
    // Arrange
    const usuario = userEvent.setup();
    render(<Social inicial={{ ...dados, amigos: [], pedidos: [bruno] }} />);
    // Act
    await usuario.click(screen.getAllByRole("button", { name: /^(?!Aceitar|Recusar).*Bruno/ })[0]);
    // Assert
    expect(within(screen.getByRole("dialog", { name: "Perfil" })).queryByRole("button", { name: "Compatibilidade" })).not.toBeInTheDocument();
  });

  const mesmaNota: Notas[] = Array.from({ length: 12 }, (_, i) => [i < 8 ? 9 : 5, 10]);
  it.each([
    ["dez títulos", titulos("filme", EXIGENTE), ["Vocês combinam 100%", "10 títulos em comum", "Notas parecidas em 0 de 10"]],
    ["gostos opostos", titulos("filme", OPOSTO), ["Gostos opostos", "10 títulos em comum", "Notas parecidas em 2 de 10"]],
    ["a mesma nota a tudo", titulos("filme", mesmaNota), ["Ainda sem porcentagem", "Um de vocês deu a mesma nota a todos os títulos.", "12 títulos em comum", "Notas parecidas em 8 de 12"]],
    ["nenhum título", [], ["Nenhum título em comum ainda", "Contam as obras que vocês dois concluíram e avaliaram."]],
    ["um título", titulos("filme", EXIGENTE.slice(0, 1)), ["Faltam 9 títulos em comum para calcular", "Notas parecidas em 0 de 1"]],
    ["nove títulos", titulos("filme", EXIGENTE.slice(0, 9)), ["Falta 1 título em comum para calcular", "Notas parecidas em 0 de 9"]],
  ])("geral_%s_MostraOTexto", async (_caso, lista, textos) => {
    // Act
    const { janela } = await abrirACompatibilidade(comparacao(lista));
    // Assert
    const geral = await janela.findByText(textos.at(-1)!);
    expect([...geral.parentElement!.children].map((linha) => linha.textContent)).toEqual(textos);
    expect(compararCom).toHaveBeenCalledWith("bruno");
  });

  it("midias_CadaSituacao_FicamNaMesmaOrdemComOQueFalta", async () => {
    // Act
    const { janela } = await abrirACompatibilidade(comparacao([
      ...titulos("jogo", EXIGENTE.slice(0, 9)), ...titulos("serie", OPOSTO), ...titulos("filme", EXIGENTE),
    ]));
    await janela.findByRole("list", { name: "Em cada mídia" });
    // Assert
    expect(linhas(janela)).toEqual(["Filmes 10 em comum 100%", "Séries 10 em comum Gostos opostos", "Jogos 9 de 10 para calcular", "Livros Nenhum em comum ainda"]);
    // Sem nenhum em comum, não há o que escolher.
    expect(janela.queryByRole("button", { name: /^Livros/ })).not.toBeInTheDocument();
  });

  it("midia_TodasComAMesmaNota_DizQueEstaSemPorcentagem", async () => {
    // Act
    const { janela } = await abrirACompatibilidade(comparacao(titulos("livro", mesmaNota)));
    // Assert
    expect(await janela.findByRole("button", { name: "Livros 12 em comum Sem porcentagem" })).toBeVisible();
  });

  it("midia_AoEscolher_FiltraAListaMarcaEVoltaATodas", async () => {
    // Arrange
    const { usuario, janela } = await abrirACompatibilidade(comparacao([...titulos("filme", [[10, 10], [2, 2]], "filme"), ...titulos("jogo", [[8, 8]])]));
    const jogos = await janela.findByRole("button", { name: /^Jogos/ });
    expect(nomesDosTitulos(janela)).toEqual(["filme 1", "jogo 1", "filme 2"]);
    // Act
    await usuario.click(jogos);
    // Assert
    expect(jogos).toHaveAttribute("aria-pressed", "true");
    expect(janela.getByRole("heading", { name: "Jogos em comum · 1" })).toBeVisible();
    expect(nomesDosTitulos(janela)).toEqual(["jogo 1"]);
    // Act
    await usuario.click(janela.getByRole("button", { name: "Ver todos" }));
    // Assert
    expect(jogos).toHaveAttribute("aria-pressed", "false");
    expect(nomesDosTitulos(janela)).toHaveLength(3);
    // Tocar de novo na mídia escolhida também volta.
    await usuario.click(jogos);
    await usuario.click(jogos);
    expect(janela.getByRole("heading", { name: "Títulos em comum · 3" })).toBeVisible();
  });

  it("titulo_NaLista_TemAsDuasNotasPorEscritoEAbreAMinhaFicha", async () => {
    // Act
    const { janela } = await abrirACompatibilidade(comparacao(titulos("filme", [[9, 1]], "Matrix")));
    // Assert
    const link = await janela.findByRole("link", { name: "Matrix 1" });
    expect(link).toHaveAttribute("href", "/backlog/filme-1?de=amigos");
    const item = within(link.closest("li")!);
    expect(item.getByText("Filme")).toBeVisible();
    expect(item.getAllByRole("term").map((quem) => quem.textContent)).toEqual(["Você", "Bruno"]);
    expect(item.getAllByRole("definition").map((nota) => nota.textContent)).toEqual(["4,54 estrelas e meia", "0,5meia estrela"]);
  });

  it.each([[20, false], [21, true]])("lista_%iTitulos_VerMais%s", async (quantos, temMais) => {
    // Arrange
    const { usuario, janela } = await abrirACompatibilidade(comparacao(titulos("filme", Array.from({ length: quantos }, () => [8, 8]))));
    await janela.findByRole("heading", { name: `Títulos em comum · ${quantos}` });
    expect(nomesDosTitulos(janela)).toHaveLength(20);
    const mais = janela.queryByRole("button", { name: "Ver mais" });
    expect(!!mais).toBe(temMais);
    if (!mais) return;
    // Act
    await usuario.click(mais);
    // Assert: o botão some, e o foco vai para o primeiro que chegou.
    expect(nomesDosTitulos(janela)).toHaveLength(21);
    expect(mais).not.toBeInTheDocument();
    expect(document.activeElement?.closest("li")).toBe(janela.getAllByRole("link").at(-1)!.closest("li"));
  });

  it("privacidade_EuEscondo_LevaAPrivacidadeEVoltaJaComparando", async () => {
    // Arrange
    const semNotas = { ...dados, preferencias: { ...dados.preferencias, notas: false } };
    vi.mocked(compararCom).mockResolvedValueOnce({ situacao: "eu" }).mockResolvedValueOnce(comparacao([]));
    vi.mocked(agir).mockResolvedValueOnce(true);
    vi.mocked(lerComunidade).mockResolvedValueOnce(dados);
    const usuario = userEvent.setup();
    render(<Social inicial={semNotas} />);
    await usuario.click(screen.getByRole("button", { name: /Bruno/ }));
    await usuario.click(screen.getByRole("button", { name: "Compatibilidade" }));
    expect(await screen.findByText("Para comparar, você precisa mostrar as obras e as notas aos seus amigos.")).toBeVisible();
    // Act
    await usuario.click(screen.getByRole("button", { name: "Abrir Privacidade" }));
    const privacidade = within(screen.getByRole("dialog", { name: "Privacidade" }));
    const notas = privacidade.getByRole("checkbox", { name: "Notas" });
    expect(notas).toHaveAccessibleDescription("Também entram na Compatibilidade.");
    await usuario.click(notas);
    await vi.waitFor(() => expect(notas).toBeChecked());
    await usuario.click(privacidade.getByRole("button", { name: "Voltar" }));
    // Assert
    expect(screen.getByRole("button", { name: "Compatibilidade" })).toHaveAttribute("aria-pressed", "true");
    expect(await screen.findByText("Nenhum título em comum ainda")).toBeVisible();
  });

  it("privacidade_OAmigoEsconde_NaoDizOMotivo", async () => {
    // Act
    const { janela } = await abrirACompatibilidade({ situacao: "amigo" });
    // Assert
    expect(await janela.findByText("Não dá para comparar com Bruno agora")).toBeVisible();
    expect(janela.queryByText(/privacidade|escond|notas/i)).not.toBeInTheDocument();
  });

  it("espera_AntesDaResposta_MostraOEsqueletoPadrao", async () => {
    // Arrange
    let responder!: (valor: Compatibilidade) => void;
    const { janela } = await abrirACompatibilidade(null).then(async (tela) => {
      await tela.janela.findByRole("alert");
      vi.mocked(compararCom).mockReturnValueOnce(new Promise((pronto) => { responder = pronto; }));
      // Act
      await tela.usuario.click(tela.janela.getByRole("button", { name: "Tentar de novo" }));
      return tela;
    });
    // Assert
    expect(janela.getByText("Rebobinando a fita…")).toBeInTheDocument();
    responder(comparacao([]));
    expect(await janela.findByText("Nenhum título em comum ainda")).toBeVisible();
    expect(janela.queryByText("Rebobinando a fita…")).not.toBeInTheDocument();
  });

  it.each([["o servidor recusa", () => Promise.resolve(null)], ["a rede cai", () => Promise.reject(new Error("rede"))]])("erro_%s_DeixaTentarDeNovoEOPerfilFunciona", async (_caso, falha) => {
    // Arrange
    vi.mocked(compararCom).mockImplementation(falha);
    const usuario = userEvent.setup();
    render(<Social inicial={dados} />);
    await usuario.click(screen.getByRole("button", { name: /Bruno/ }));
    // Act
    await usuario.click(screen.getByRole("button", { name: "Compatibilidade" }));
    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para comparar agora.");
    await usuario.click(screen.getByRole("button", { name: "Perfil" }));
    expect(screen.getByRole("region", { name: "Prévia do cartão" })).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
