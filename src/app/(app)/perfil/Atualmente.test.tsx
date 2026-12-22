import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import type { RespostaDoProgresso } from "@/lib/backlog/acoes";
import { Atualmente, type ObraEmAndamento } from "./Atualmente";

vi.mock("@/lib/backlog/acoes", () => ({}));
vi.mock("../backlog/[id]/Comemoracao", () => ({ Comemoracao: ({ titulo }: { titulo: string }) => <h2>{titulo}</h2> }));

// Critérios em docs/features/ql-13-perfil.feature, fatia 4: "o próximo passo se registra ali mesmo" e
// "terminar uma obra continua na ficha".

const obra = (id: string, titulo: string, midia: ObraEmAndamento["midia"], progresso: ProgressoDoItem | null): ObraEmAndamento => ({
  id,
  titulo,
  midia,
  capa: null,
  progresso,
  desde: "3 de dezembro",
});
const livro = (pagina: number | null, totalDePaginas: number | null = 605) => obra("ol-duna", "Duna", "livro", { midia: "livro", pagina, totalDePaginas });
const serie = (temporada: number, episodio: number, episodios = [10, 8]) =>
  obra("tmdb-serie-1", "Ruptura", "serie", { midia: "serie", onde: { temporada, episodio }, episodios });
const JOGO = obra("igdb-1", "Hollow Knight", "jogo", null);

/** Uma ação que só responde quando o teste manda. A resposta termina quando a tela sai do "Salvando…". */
function acaoQueEspera() {
  let responder: (resposta: RespostaDoProgresso) => void = () => {};
  const acao = vi.fn(() => new Promise<RespostaDoProgresso>((pronto) => (responder = pronto)));
  return {
    acao,
    async responder(resposta: RespostaDoProgresso) {
      await act(async () => responder(resposta));
      await waitFor(() => expect(screen.queryByText("Salvando…")).not.toBeInTheDocument());
    },
  };
}

/** Como a página: a resposta do servidor traz a lista nova. */
function abrir(obras: ObraEmAndamento[]) {
  const usuario = userEvent.setup();
  const maisUm = acaoQueEspera();
  const registrarPagina = acaoQueEspera();
  const voltar = acaoQueEspera();
  const tela = (lista: ObraEmAndamento[]) => (
    <Atualmente obras={lista} maisUm={maisUm.acao} registrarPagina={registrarPagina.acao} voltar={voltar.acao} />
  );
  const { rerender } = render(tela(obras));
  return { usuario, maisUm, registrarPagina, voltar, chegar: (lista: ObraEmAndamento[]) => rerender(tela(lista)) };
}

const cartao = (titulo: string) => within(screen.getByRole("heading", { name: titulo }).closest("article")!);
const titulos = () => screen.getAllByRole("heading", { level: 3 }).map((titulo) => titulo.textContent);

describe("Atualmente", () => {
  it("Atualmente_TresObras_MostraOndeParouEOProximoPassoDeCadaUma", () => {
    // Act
    abrir([livro(120), serie(2, 5), JOGO]);

    // Assert
    expect(cartao("Duna").getByText("Página 120 de 605")).toBeInTheDocument();
    expect(cartao("Duna").getByRole("progressbar")).toHaveAttribute("aria-valuenow", "19");
    expect(cartao("Duna").getByRole("textbox", { name: "Página de Duna" })).toHaveValue("120");
    expect(cartao("Ruptura").getByText("Próximo · T2 E6")).toBeInTheDocument();
    expect(cartao("Ruptura").getByRole("progressbar")).toHaveAttribute("aria-valuenow", "83");
    expect(cartao("Ruptura").getByRole("button", { name: "Marcar T2 E6 de Ruptura como visto" })).toBeInTheDocument();
    expect(cartao("Hollow Knight").getByText("Jogando desde 3 de dezembro")).toBeInTheDocument();
    // A capa e o passo levam ao mesmo lugar.
    expect(cartao("Hollow Knight").getAllByRole("link", { name: "Abrir a ficha de Hollow Knight" })).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Ver no Backlog" })).toHaveAttribute("href", "/backlog?status=em_andamento");
  });

  it("Atualmente_NadaEmAndamento_ConvidaParaABuscaSemOVerNoBacklog", () => {
    // Act
    abrir([]);

    // Assert
    expect(screen.getByText("Nada em andamento por enquanto. Comece uma obra, e o próximo passo dela fica aqui.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buscar uma obra" })).toHaveAttribute("href", "/busca");
    expect(screen.queryByRole("link", { name: "Ver no Backlog" })).not.toBeInTheDocument();
  });

  it("Atualmente_MarcarOEpisodio_ApareceNaHoraEDepoisOfereceDesfazer", async () => {
    // Arrange
    const { usuario, maisUm, voltar, chegar } = abrir([serie(2, 5)]);

    // Act
    await usuario.click(screen.getByRole("button", { name: /^Marcar T2 E6/ }));

    // Assert: antes de o servidor responder
    expect(screen.getByText("Próximo · T2 E7")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "88");
    expect(screen.getByRole("status")).toHaveTextContent("Salvando…");
    expect(screen.queryByRole("button", { name: /Desfazer/ })).not.toBeInTheDocument();

    // Act: a resposta chega com a página nova
    chegar([serie(2, 6)]);
    await maisUm.responder({});

    // Assert
    expect(maisUm.acao).toHaveBeenCalledWith("tmdb-serie-1");
    expect(screen.getByRole("status")).toHaveTextContent("Salvo");

    // Act: desfazer
    await usuario.click(screen.getByRole("button", { name: "Desfazer em Ruptura" }));
    chegar([serie(2, 5)]);
    await voltar.responder({});

    // Assert
    expect(voltar.acao).toHaveBeenCalledWith("tmdb-serie-1", serie(2, 5).progresso);
    expect(screen.getByText("Próximo · T2 E6")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Desfeito");
    expect(screen.queryByRole("button", { name: /Desfazer/ })).not.toBeInTheDocument();
  });

  it("Atualmente_DoisToquesSeguidos_GravaUmaVezSo", async () => {
    // Arrange
    const { usuario, maisUm } = abrir([serie(2, 5)]);

    // Act
    await usuario.click(screen.getByRole("button", { name: /^Marcar/ }));
    await usuario.click(screen.getByRole("button", { name: /^Marcar/ }));

    // Assert
    expect(maisUm.acao).toHaveBeenCalledTimes(1);
    // O React junta as gravações pendentes: uma sem resposta prenderia as dos próximos testes.
    await maisUm.responder({});
  });

  it.each([
    ["RespostaComErro", (acao: ReturnType<typeof acaoQueEspera>) => acao.responder({ erro: "Não deu para salvar o episódio agora. Tente de novo." }), "Não deu para salvar o episódio agora. Tente de novo."],
    ["SemConexao", (acao: ReturnType<typeof acaoQueEspera>) => acao.responder(Promise.reject(new Error("sem rede")) as RespostaDoProgresso), "Não deu para salvar agora. Tente de novo."],
  ])("Atualmente_%s_VoltaAoQueEraComOAviso", async (_nome, falhar, aviso) => {
    // Arrange
    const { usuario, maisUm } = abrir([serie(2, 5)]);
    await usuario.click(screen.getByRole("button", { name: /^Marcar T2 E6/ }));

    // Act
    await falhar(maisUm);

    // Assert
    expect(screen.getByRole("alert")).toHaveTextContent(aviso);
    expect(screen.getByRole("button", { name: /^Marcar T2 E6/ })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /Desfazer/ })).not.toBeInTheDocument();
  });

  it("Atualmente_AtalhoDePaginas_SoGravaNoSalvar", async () => {
    // Arrange
    const { usuario, registrarPagina, chegar } = abrir([livro(120)]);

    // Act
    await usuario.click(screen.getByRole("button", { name: "Dez páginas depois" }));

    // Assert: nada gravou ainda
    expect(screen.getByRole("textbox")).toHaveValue("130");
    expect(screen.getByText("Página 120 de 605")).toBeInTheDocument();
    expect(registrarPagina.acao).not.toHaveBeenCalled();

    // Act
    await usuario.click(screen.getByRole("button", { name: "Salvar a página de Duna" }));
    chegar([livro(130)]);
    await registrarPagina.responder({});

    // Assert
    expect(registrarPagina.acao).toHaveBeenCalledWith("ol-duna", 130, 605);
    expect(screen.getByText("Página 130 de 605")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "21");
    expect(screen.getByRole("status")).toHaveTextContent("Salvo");
  });

  it("Atualmente_DigitarEnquantoSalva_NaoPerdeOQueFoiDigitado", async () => {
    // Arrange
    const { usuario, registrarPagina, chegar } = abrir([livro(120)]);
    await usuario.click(screen.getByRole("button", { name: "Dez páginas depois" }));
    await usuario.click(screen.getByRole("button", { name: /^Salvar/ }));

    // Act
    await usuario.click(screen.getByRole("button", { name: "Uma página depois" }));
    chegar([livro(130)]);
    await registrarPagina.responder({});

    // Assert
    expect(screen.getByRole("textbox")).toHaveValue("131");
  });

  it.each([
    ["0", "Escolha de 1 a 605."],
    ["606", "Escolha de 1 a 605."],
  ])("Atualmente_Pagina%s_NaoSalvaEDizOLimite", async (pagina, limite) => {
    // Arrange
    const { usuario, registrarPagina } = abrir([livro(590)]);
    await usuario.clear(screen.getByRole("textbox"));

    // Act
    await usuario.type(screen.getByRole("textbox"), `${pagina}{Enter}`);

    // Assert
    expect(registrarPagina.acao).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(limite);
  });

  it("Atualmente_UltimaPagina_LevaParaAFichaSemSalvar", async () => {
    // Arrange
    const { usuario, registrarPagina } = abrir([livro(590)]);
    await usuario.clear(screen.getByRole("textbox"));

    // Act
    await usuario.type(screen.getByRole("textbox"), "605{Enter}");

    // Assert
    expect(registrarPagina.acao).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /^Salvar/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terminar na ficha de Duna" })).toHaveAttribute("href", "/backlog/ol-duna?de=perfil");
  });

  it("Atualmente_LivroSemOTotal_SalvaSemABarra", () => {
    // Act
    abrir([livro(40, null)]);

    // Assert
    expect(screen.getByText("Página 40")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it.each([
    ["UmAntesDoFim", serie(2, 7), "Terminar na ficha de Ruptura"],
    ["NoFim", serie(2, 8), "Terminar na ficha de Ruptura"],
  ])("Atualmente_Serie%s_TerminaNaFicha", (_nome, item, link) => {
    // Act
    abrir([item]);

    // Assert
    expect(screen.getByRole("link", { name: link })).toHaveAttribute("href", "/backlog/tmdb-serie-1?de=perfil");
    expect(screen.queryByRole("button", { name: /^Marcar/ })).not.toBeInTheDocument();
  });

  it("Atualmente_SerieSemOsEpisodiosDaFonte_MostraOUltimoVistoEAbreAFicha", () => {
    // Act
    abrir([serie(1, 3, [])]);

    // Assert
    expect(screen.getByText("Último visto · T1 E3")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Marcar/ })).not.toBeInTheDocument();
  });

  it("Atualmente_MarcarOPenultimo_OFocoPassaParaOTerminarNaFicha", async () => {
    // Arrange
    const { usuario, maisUm, chegar } = abrir([serie(2, 6)]);

    // Act
    await usuario.click(screen.getByRole("button", { name: /^Marcar T2 E7/ }));
    chegar([serie(2, 7)]);
    await maisUm.responder({});

    // Assert
    expect(screen.getByRole("link", { name: "Terminar na ficha de Ruptura" })).toHaveFocus();
  });

  it("Atualmente_SalvarATerceira_AOrdemNaoMuda", async () => {
    // Arrange
    const { usuario, registrarPagina, chegar } = abrir([JOGO, serie(2, 5), livro(120)]);

    // Act: o banco devolve o que avançou por último em primeiro
    await usuario.click(screen.getByRole("button", { name: "Uma página depois" }));
    await usuario.click(screen.getByRole("button", { name: /^Salvar/ }));
    chegar([livro(121), JOGO, serie(2, 5)]);
    await registrarPagina.responder({});

    // Assert
    expect(titulos()).toEqual(["Hollow Knight", "Ruptura", "Duna"]);
  });

  it("Atualmente_EpisodioComDescoberta_AbreACenaPorCimaEVoltaAoPerfil", async () => {
    // Arrange
    const { usuario, maisUm } = abrir([serie(1, 9)]);
    await usuario.click(screen.getByRole("button", { name: /^Marcar T1 E10/ }));

    // Act
    await maisUm.responder({ xp: { antes: 1000, depois: 2000 } });

    // Assert
    const cena = screen.getByRole("dialog", { name: "Ruptura: Temporada terminada" });
    await usuario.click(within(cena).getByRole("button", { name: "Voltar ao Perfil" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Atualmente_EpisodioSemDescoberta_NaoAbreNada", async () => {
    // Arrange
    const { usuario, maisUm } = abrir([serie(1, 5)]);
    await usuario.click(screen.getByRole("button", { name: /^Marcar/ }));

    // Act
    await maisUm.responder({ xp: { antes: 1000, depois: 1000 } });

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
