import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Comunidade, Obra, Pessoa } from "./tipos";
import { Social } from "./Social";
import { agir, lerComunidade } from "./acoes";

const { trocar } = vi.hoisted(() => ({ trocar: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), replace: trocar }) }));
vi.mock("./acoes", () => ({ agir: vi.fn(), lerComunidade: vi.fn(), buscarObras: vi.fn(), buscarPessoas: vi.fn() }));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), tirarDoBacklog: vi.fn(), mudarStatusPelaBusca: vi.fn() }));

const amigo: Pessoa = { chave: "ana", nome: "Ana", avatar: "livro", usuario: "anaa", moldura: "simples", titulo: null, fundo: "fita", biografia: null };
const dados: Comunidade = {
  amigos: [amigo], meuUsuario: "bia", pedidos: [], solicitados: [], enviadas: [], bloqueados: [], ocultas: 0, mais: false,
  fotos: "amigos",
  preferencias: { amigos: true, notas: true, obras: true, conquistas: true, quests: true, favoritos: true },
  atividades: [{
    id: "1", acao: "terminou um livro", autor: amigo, quando: "há 1 h", nota: 9, curti: false, curtidas: 0,
    obra: { id: "ol-OL1W", titulo: "O livro", midia: "livro", autoria: null, tituloOriginal: null, capa: null, ano: null, status: null, nota: null },
    total: 1, respostas: [{ id: "2", spoiler: true, texto: "A última página.", autor: amigo, meu: false }],
  }],
};

describe("Início e Amigos", () => {
  it("inicio_SemIndicacoes_NaoReservaEspaco", () => {
    // Act
    render(<Social indicacoes={[]} />);
    // Assert
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByText("Buscar pessoas")).not.toBeInTheDocument();
  });

  it("feed_ComentarioComSpoiler_SoRevelaAoPedir", async () => {
    // Arrange
    const usuario = userEvent.setup();
    render(<Social inicial={dados} />);
    // Act
    await usuario.click(screen.getByRole("button", { name: "1 comentário" }));
    // Assert
    expect(screen.queryByText("A última página.")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Mostrar spoiler" }));
    expect(screen.getByText("A última página.")).toBeVisible();
    await usuario.click(screen.getByRole("button", { name: "Ocultar spoiler" }));
    expect(screen.queryByText("A última página.")).not.toBeInTheDocument();
  });

  // docs/features/ql-13-perfil.feature, "As fotos que os outros veem" (23/12/2026).
  const foto = { versao: "v1", x: 40, y: 30, zoom: 1.5 };
  const comFotos: Pessoa = { ...amigo, avatar: "imagem", fundo: "imagem", imagemDoAvatar: foto, imagemDoFundo: foto };
  async function abrirComFotos() {
    const usuario = userEvent.setup();
    const inicial = { ...dados, amigos: [comFotos], atividades: [{ ...dados.atividades[0], autor: comFotos }] };
    render(<Social inicial={inicial} />);
    await usuario.click(screen.getAllByRole("button", { name: /Ana/ })[0]);
    return { usuario, inicial, cartao: within(screen.getByRole("dialog")).getByRole("region", { name: "Prévia do cartão" }) };
  }

  it("perfil_AmigoComFotos_MostraAsDuasComOEnquadramentoSemOIdDaConta", async () => {
    // Act
    const { cartao } = await abrirComFotos();
    // Assert
    const [avatar, fundo] = [cartao.querySelector("[data-avatar] img"), cartao.querySelector("[data-fundo] img")];
    expect(avatar).toHaveAttribute("src", "/api/fotos/ana/avatar?v=v1");
    expect(avatar).toHaveStyle({ objectPosition: "40% 30%", transform: "scale(1.5)" });
    expect(fundo).toHaveAttribute("src", "/api/fotos/ana/fundo?v=v1");
    // Na atividade, a foto aparece no lugar da inicial.
    expect(document.querySelector("article [data-avatar], [aria-label='Atividade recente'] [data-avatar]")).toHaveAttribute("data-avatar", "imagem");
  });

  it("perfil_AFotoNaoAbre_MostraAInicialEAFitaVirgem", async () => {
    // Arrange
    const { cartao } = await abrirComFotos();
    // Act
    fireEvent.error(cartao.querySelector("[data-avatar] img")!);
    fireEvent.error(cartao.querySelector("[data-fundo] img")!);
    // Assert
    expect(cartao.querySelector("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
    expect(cartao.querySelector("[data-avatar]")).toHaveTextContent("A");
    expect(cartao.querySelector("[data-fundo] img")).toHaveAttribute("src", "/cartao/fita.webp");
  });

  it("perfil_DenunciarFoto_ConfirmaEAsFotosSomem", async () => {
    // Arrange
    const { usuario, inicial } = await abrirComFotos();
    vi.mocked(agir).mockResolvedValueOnce(true);
    vi.mocked(lerComunidade).mockResolvedValueOnce({ ...inicial, amigos: [amigo], atividades: [{ ...dados.atividades[0], autor: { ...amigo, avatar: null } }] });
    // Act
    await usuario.click(screen.getByRole("button", { name: "Denunciar foto" }));
    const confirmar = within(screen.getByRole("dialog", { name: "Denunciar foto?" }));
    await usuario.click(confirmar.getByRole("button", { name: "Denunciar e esconder" }));
    // Assert
    expect(agir).toHaveBeenLastCalledWith({ tipo: "denunciar_foto", alvo: "ana" });
    expect(await screen.findByText("Denúncia registrada")).toBeVisible();
    expect(document.querySelector("img[src^='/api/fotos']")).not.toBeInTheDocument();
  });

  it("perfil_AmigoSemFoto_NaoTemODenunciar", async () => {
    // Act
    const { cartao } = await abrirOCartao(null);
    // Assert
    expect(cartao.queryByRole("button", { name: "Denunciar foto" })).not.toBeInTheDocument();
  });

  it.each([
    ["amigos", "amigos"],
    ["quem ainda não escolheu", null],
  ] as const)("privacidade_QuemVeMinhasFotos_%s_GravaAEscolha", async (_caso, fotos) => {
    // Arrange
    const usuario = userEvent.setup();
    vi.mocked(agir).mockResolvedValueOnce(true);
    vi.mocked(lerComunidade).mockResolvedValueOnce({ ...dados, fotos: "todos" });
    render(<Social inicial={{ ...dados, fotos }} privacidade />);
    const quem = within(screen.getByRole("dialog", { name: "Privacidade" })).getByRole("combobox", { name: "Quem vê minhas fotos?" });
    expect(quem).toHaveDisplayValue(fotos ? "Só amigos" : "Só eu, até você escolher");
    // Act
    await usuario.selectOptions(quem, "Todo mundo");
    // Assert
    expect(agir).toHaveBeenLastCalledWith({ tipo: "quem_ve_fotos", quem: "todos" });
    await vi.waitFor(() => expect(quem).toHaveDisplayValue("Todo mundo"));
  });

  // docs/features/ql-13-perfil.feature, "o amigo vê os seis que eu escolhi, na minha ordem" (23/12/2026).
  const favorito = (id: string, titulo: string, status: Obra["status"] = null): Obra =>
    ({ id, titulo, midia: "filme", autoria: null, tituloOriginal: null, capa: null, ano: null, status, nota: null });
  async function abrirOCartao(favoritos: Obra[] | null) {
    const usuario = userEvent.setup();
    render(<Social inicial={{ ...dados, amigos: [{ ...amigo, favoritos }] }} />);
    await usuario.click(screen.getAllByRole("button", { name: /Ana/ })[0]);
    return { usuario, cartao: within(screen.getByRole("dialog")) };
  }

  it("perfil_AmigoComFavoritos_MostraNaOrdemComAMidiaEOQueEuTambemTenho", async () => {
    // Act
    const { cartao } = await abrirOCartao([favorito("tmdb-filme-1", "Matrix"), favorito("tmdb-filme-2", "Duna", "quero")]);
    // Assert
    const lista = within(cartao.getByRole("list", { name: "Favoritos" }));
    expect(lista.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Filme: Matrix", "Filme: Duna"]);
    expect(lista.getByRole("button", { name: "Abrir Matrix" })).toBeVisible();
    expect(lista.getByRole("link", { name: "Abrir Duna" })).toHaveAttribute("href", "/backlog/tmdb-filme-2?de=amigos");
    expect(cartao.getByText("No seu backlog também · Duna")).toBeVisible();
  });

  it.each([["nenhum escolhido", []], ["a pessoa escondeu", null]])("perfil_%s_NaoTemASecaoFavoritos", async (_, favoritos) => {
    // Act
    const { cartao } = await abrirOCartao(favoritos);
    // Assert
    expect(cartao.queryByText("Favoritos")).not.toBeInTheDocument();
    expect(cartao.queryByText(/No seu backlog também/)).not.toBeInTheDocument();
  });

  it("privacidade_VindoDoPerfil_AbreAJanelaEDesmarcaOsFavoritos", async () => {
    // Arrange
    const usuario = userEvent.setup();
    vi.mocked(agir).mockResolvedValueOnce(true);
    vi.mocked(lerComunidade).mockResolvedValueOnce({ ...dados, preferencias: { ...dados.preferencias, favoritos: false } });
    render(<Social inicial={dados} privacidade />);
    const janela = within(screen.getByRole("dialog", { name: "Privacidade" }));
    const opcao = janela.getByRole("checkbox", { name: "Favoritos do Perfil" });
    expect(opcao).toBeChecked();
    // Act
    await usuario.click(opcao);
    // Assert
    expect(agir).toHaveBeenLastCalledWith({ tipo: "privacidade", preferencias: { ...dados.preferencias, favoritos: false } });
    await vi.waitFor(() => expect(opcao).not.toBeChecked());
    await usuario.click(janela.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trocar).toHaveBeenCalledWith("/inicio/amigos", { scroll: false });
  });

  it("feed_FalhaAoCurtir_DesfazACurtida", async () => {
    // Arrange
    const usuario = userEvent.setup();
    vi.mocked(agir).mockResolvedValueOnce(false);
    render(<Social inicial={dados} />);
    // Act
    await usuario.click(screen.getByRole("button", { name: "Curtir, 0 curtidas" }));
    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Tente de novo");
    expect(screen.getByRole("button", { name: "Curtir, 0 curtidas" })).toHaveAttribute("aria-pressed", "false");
  });

  it("feed_Quest_FiltraSemMisturarObras", async () => {
    // Arrange
    const usuario = userEvent.setup();
    vi.mocked(lerComunidade).mockResolvedValueOnce({ ...dados, atividades: [] });
    render(<Social inicial={dados} />);
    const filtro = within(screen.getByRole("group", { name: "Filtrar atividades" }));
    // Act
    await usuario.click(filtro.getByRole("button", { name: "Quests" }));
    // Assert
    expect(lerComunidade).toHaveBeenCalledWith({ filtro: "Quests", limite: 12, comentarios: 12 });
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});
