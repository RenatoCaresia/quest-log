import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import type { RespostaDaMudanca, RespostaDoProgresso } from "@/lib/backlog/acoes";
import { AvisoDeXpDaPagina } from "./AvisoDeXp";
import { Progresso } from "./Progresso";

vi.mock("@/lib/backlog/acoes", () => ({
  registrarPaginaDoItem: vi.fn(),
  registrarEpisodioDoItem: vi.fn(),
  maisUmEpisodioDoItem: vi.fn(),
  mudarStatusDoItem: vi.fn(),
}));

const ID = "ol-OL893415W";
const livro = (pagina: number | null, totalDePaginas: number | null): ProgressoDoItem => ({ midia: "livro", pagina, totalDePaginas });
const serie = (onde: { temporada: number; episodio: number } | null, episodios = [10, 8]): ProgressoDoItem => ({
  midia: "serie",
  onde,
  episodios,
});

// O React junta as transições assíncronas abertas: uma gravação que nunca termina deixaria os
// próximos testes "gravando". Cada teste solta as suas no fim.
const pendentes: (() => void)[] = [];
afterEach(() => pendentes.splice(0).forEach((terminar) => terminar()));

/** O progresso dentro do aviso de XP da página, como no app, com as ações de mentira. */
function desenhar(
  progresso: ProgressoDoItem | null,
  status: StatusDoItem = "em_andamento",
  respostas: { progresso?: RespostaDoProgresso | "pendente"; concluir?: RespostaDaMudanca } = {},
) {
  // "pendente" segura a gravação, para ver o progresso otimista: no app, quando ela acaba, o
  // revalidatePath traz o progresso do banco; aqui, sem ele, a tela volta ao de antes.
  const gravacao = () =>
    respostas.progresso === "pendente"
      ? new Promise<RespostaDoProgresso>((terminar) => pendentes.push(() => terminar({})))
      : Promise.resolve(respostas.progresso ?? {});
  const acoes = {
    registrarPagina: vi.fn(gravacao),
    registrarEpisodio: vi.fn(gravacao),
    maisUm: vi.fn(gravacao),
    concluir: vi.fn().mockResolvedValue(respostas.concluir ?? {}),
  };
  render(
    <AvisoDeXpDaPagina>
      <Progresso item={{ id: ID, status, progresso }} {...acoes} />
    </AvisoDeXpDaPagina>,
  );
  return acoes;
}

const regiao = () => within(screen.getByRole("region", { name: "Progresso" }));

/** Troca o valor dos campos e envia o formulário. */
async function preencher(campos: Record<string, string>, botao: string) {
  for (const [rotulo, valor] of Object.entries(campos)) {
    const campo = regiao().getByLabelText(rotulo);
    await userEvent.clear(campo);
    if (valor) await userEvent.type(campo, valor);
  }
  await userEvent.click(regiao().getByRole("button", { name: botao }));
}

// Critérios em docs/features/ql-10-progresso.feature.
describe("Progresso, onde aparece e onde muda", () => {
  it.each<[string, ProgressoDoItem | null, StatusDoItem]>([
    ["LivroEmQuero", livro(120, 352), "quero"],
    ["LivroConcluido", livro(352, 352), "concluido"],
    ["FilmeOuJogo", null, "em_andamento"],
  ])("progresso_%s_NaoAparece", (_cenario, progresso, status) => {
    // Arrange
    desenhar(progresso, status);

    // Act
    const regiao = screen.queryByRole("region", { name: "Progresso" });

    // Assert
    expect(regiao).not.toBeInTheDocument();
  });

  it.each<StatusDoItem>(["pausado", "abandonado"])("progresso_Livro_%s_SoMostraOndeParou", (status) => {
    // Arrange
    desenhar(livro(120, 352), status);

    // Act
    const progresso = regiao();

    // Assert
    expect(progresso.getByText("página 120 de 352")).toBeInTheDocument();
    expect(progresso.queryByRole("button")).not.toBeInTheDocument();
    expect(progresso.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it("progresso_LivroLendo_ABarraEOsCamposComOQueEstaGravado", () => {
    // Arrange
    desenhar(livro(120, 352));

    // Act
    const progresso = regiao();

    // Assert: 120 de 352 é 34%, sempre para baixo
    expect(progresso.getByText("página 120 de 352")).toBeInTheDocument();
    expect(progresso.getByRole("progressbar", { name: "Progresso" })).toHaveAttribute("aria-valuenow", "34");
    expect(progresso.getByLabelText("Página")).toHaveValue(120);
    expect(progresso.getByLabelText("Total de páginas")).toHaveValue(352);
  });

  it("progresso_LivroSemOTotal_SemBarra", () => {
    // Arrange
    desenhar(livro(40, null));

    // Act
    const progresso = regiao();

    // Assert
    expect(progresso.getByText("página 40")).toBeInTheDocument();
    expect(progresso.queryByRole("progressbar")).not.toBeInTheDocument();
  });
});

describe("Progresso, a página do livro", () => {
  it("progresso_SalvarAPagina200_MostraNaHoraEnquantoGrava", async () => {
    // Arrange
    const { registrarPagina } = desenhar(livro(120, 352), "em_andamento", { progresso: "pendente" });

    // Act
    await preencher({ Página: "200" }, "Salvar página");

    // Assert
    expect(registrarPagina).toHaveBeenCalledWith(ID, 200, 352);
    expect(regiao().getByText("página 200 de 352")).toBeInTheDocument();
    expect(regiao().getByRole("button", { name: "Salvar página" })).toBeDisabled();
  });

  it("progresso_SalvarAPagina200_AvisaQueSalvou", async () => {
    // Arrange
    desenhar(livro(120, 352));

    // Act
    await preencher({ Página: "200" }, "Salvar página");

    // Assert
    expect(regiao().getByRole("status")).toHaveTextContent("Progresso salvo: página 200 de 352.");
  });

  it("progresso_SoAPaginaSemOTotal_GravaComOTotalNulo", async () => {
    // Arrange
    const { registrarPagina } = desenhar(livro(null, null));

    // Act
    await preencher({ Página: "40" }, "Salvar página");

    // Assert
    expect(registrarPagina).toHaveBeenCalledWith(ID, 40, null);
  });

  // Valores-limite da página e do total, num livro na página 120 de 352.
  it.each<[string, Record<string, string>, string, string]>([
    ["Pagina0", { Página: "0" }, "Página", "A página vai de 1 a 10.000."],
    ["PaginaUmaAcimaDoTotal", { Página: "353" }, "Página", "A página vai de 1 a 352."],
    ["PaginaVazia", { Página: "" }, "Página", "A página vai de 1 a 10.000."],
    ["TotalUmAbaixoDaPagina", { "Total de páginas": "119" }, "Total de páginas", "O total não pode ser menor que a página em que você está."],
    ["Total10001", { "Total de páginas": "10001" }, "Total de páginas", "O total vai de 1 a 10.000 páginas."],
  ])("progresso_%s_RecusaNoCampoSemGravar", async (_cenario, campos, rotulo, aviso) => {
    // Arrange
    const { registrarPagina } = desenhar(livro(120, 352));

    // Act
    await preencher(campos, "Salvar página");

    // Assert
    const campo = regiao().getByLabelText(rotulo);
    expect(registrarPagina).not.toHaveBeenCalled();
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription(aviso);
    expect(campo).toHaveFocus();
  });

  it.each<[string, string, number]>([
    ["Total120", "120", 120],
    ["Total10000", "10000", 10_000],
  ])("progresso_%s_Grava", async (_cenario, total, esperado) => {
    // Arrange
    const { registrarPagina } = desenhar(livro(120, 352));

    // Act
    await preencher({ "Total de páginas": total }, "Salvar página");

    // Assert
    expect(registrarPagina).toHaveBeenCalledWith(ID, 120, esperado);
  });

  it("progresso_OBancoRecusa_OAvisoEAPaginaDeAntes", async () => {
    // Arrange
    desenhar(livro(120, 352), "em_andamento", { progresso: { erro: "Não deu para salvar a página agora. Tente de novo." } });

    // Act
    await preencher({ Página: "200" }, "Salvar página");

    // Assert
    expect(await regiao().findByRole("alert")).toHaveTextContent("Não deu para salvar a página agora. Tente de novo.");
    expect(await regiao().findByText("página 120 de 352")).toBeInTheDocument();
  });
});

describe("Progresso, a sugestão de concluir", () => {
  it.each<[string, ProgressoDoItem, boolean]>([
    ["LivroNaUltimaPagina_Sugere", livro(352, 352), true],
    ["LivroUmaPaginaAntes_NaoSugere", livro(351, 352), false],
    ["LivroSemOTotal_NaoSugere", livro(352, null), false],
    ["SerieNoUltimoEpisodio_Sugere", serie({ temporada: 2, episodio: 8 }), true],
    ["SerieUmEpisodioAntes_NaoSugere", serie({ temporada: 2, episodio: 7 }), false],
  ])("progresso_%s", (_cenario, progresso, sugere) => {
    // Arrange
    desenhar(progresso);

    // Act
    const botao = regiao().queryByRole("button", { name: "Marcar como concluído" });

    // Assert
    expect(botao !== null).toBe(sugere);
  });

  it("progresso_LivroPausadoNaUltimaPagina_NaoSugere", () => {
    // Arrange
    desenhar(livro(352, 352), "pausado");

    // Act
    const sugestao = regiao().queryByText("Terminou?");

    // Assert
    expect(sugestao).not.toBeInTheDocument();
  });

  it("progresso_AceitarASugestao_ConcluiEMostraOXp", async () => {
    // Arrange
    const { concluir } = desenhar(livro(352, 352), "em_andamento", { concluir: { xp: { antes: 0, depois: 1_500 } } });

    // Act
    await userEvent.click(regiao().getByRole("button", { name: "Marcar como concluído" }));

    // Assert
    expect(concluir).toHaveBeenCalledWith(ID, "concluido");
    expect(await screen.findByText("+1.500 XP")).toBeInTheDocument();
  });
});

describe("Progresso, os episódios da série", () => {
  it.each<[string, ProgressoDoItem, string]>([
    ["SemProgresso_T1E1", serie(null), "T1 · E1"],
    ["NoMeioDaTemporada_OSeguinte", serie({ temporada: 1, episodio: 5 }), "T1 · E6"],
    ["NoFimDaTemporada_OPrimeiroDaProxima", serie({ temporada: 1, episodio: 10 }), "T2 · E1"],
  ])("progresso_MaisUmEpisodio%s", async (_cenario, progresso, esperado) => {
    // Arrange
    const { maisUm } = desenhar(progresso, "em_andamento", { progresso: "pendente" });

    // Act
    await userEvent.click(regiao().getByRole("button", { name: "Mais um episódio" }));

    // Assert
    expect(maisUm).toHaveBeenCalledWith(ID);
    expect(regiao().getByText(esperado)).toBeInTheDocument();
  });

  it("progresso_SerieNoUltimoEpisodio_SemMaisUm", () => {
    // Arrange
    desenhar(serie({ temporada: 2, episodio: 8 }));

    // Act
    const botao = regiao().queryByRole("button", { name: "Mais um episódio" });

    // Assert
    expect(botao).not.toBeInTheDocument();
  });

  it("progresso_SerieT2E5_ABarraContaOsEpisodios", () => {
    // Arrange: 15 de 18 episódios vistos
    desenhar(serie({ temporada: 2, episodio: 5 }));

    // Act
    const barra = regiao().getByRole("progressbar", { name: "Progresso" });

    // Assert
    expect(barra).toHaveAttribute("aria-valuenow", "83");
  });

  // Valores-limite do episódio, numa série de 2 temporadas, de 10 e 8 episódios.
  it.each<[string, string, string, string, string]>([
    ["Temporada0", "0", "1", "Temporada", "A temporada vai de 1 a 2."],
    ["Episodio0", "1", "0", "Episódio", "A temporada 1 vai do episódio 1 ao 10."],
    ["Episodio11DaTemporada1", "1", "11", "Episódio", "A temporada 1 vai do episódio 1 ao 10."],
    ["Temporada3", "3", "1", "Temporada", "A temporada vai de 1 a 2."],
  ])("progresso_Escolher%s_RecusaNoCampoSemGravar", async (_cenario, temporada, episodio, rotulo, aviso) => {
    // Arrange
    const { registrarEpisodio } = desenhar(serie(null));

    // Act
    await preencher({ Temporada: temporada, Episódio: episodio }, "Ir para o episódio");

    // Assert
    expect(registrarEpisodio).not.toHaveBeenCalled();
    expect(regiao().getByLabelText(rotulo)).toHaveAccessibleDescription(aviso);
  });

  it.each<[string, string, string, number, number]>([
    ["T1E1", "1", "1", 1, 1],
    ["T1E10", "1", "10", 1, 10],
    ["T2E8", "2", "8", 2, 8],
  ])("progresso_Escolher%s_Grava", async (_cenario, temporada, episodio, t, e) => {
    // Arrange
    const { registrarEpisodio } = desenhar(serie(null), "em_andamento", { progresso: "pendente" });

    // Act
    await preencher({ Temporada: temporada, Episódio: episodio }, "Ir para o episódio");

    // Assert
    expect(registrarEpisodio).toHaveBeenCalledWith(ID, t, e);
    expect(regiao().getByText(`T${t} · E${e}`)).toBeInTheDocument();
  });

  it("progresso_SerieSemOsEpisodiosDoTmdb_QuemConfereEOServidor", async () => {
    // Arrange: o TMDB estava fora do ar quando a série começou
    const { maisUm, registrarEpisodio } = desenhar(serie(null, []));

    // Act
    await userEvent.click(regiao().getByRole("button", { name: "Mais um episódio" }));
    await waitFor(() => expect(regiao().getByRole("button", { name: "Ir para o episódio" })).toBeEnabled());
    await preencher({ Temporada: "3", Episódio: "4" }, "Ir para o episódio");

    // Assert: a tela não sabe se o episódio existe, nem mostra um progresso que não conhece
    expect(maisUm).toHaveBeenCalledWith(ID);
    expect(registrarEpisodio).toHaveBeenCalledWith(ID, 3, 4);
    expect(regiao().getByText("Nenhum episódio marcado")).toBeInTheDocument();
    expect(regiao().getByRole("status")).toHaveTextContent("Progresso salvo.");
  });
});

// Bug achado no ponta a ponta: quando o progresso gravado chegava do servidor, os formulários
// eram recriados e apagavam o que a pessoa já tinha começado a digitar.
describe("Progresso, o progresso novo chega do servidor", () => {
  it.each<[string, ProgressoDoItem, Record<string, string>, ProgressoDoItem]>([
    ["Livro", livro(null, null), { "Total de páginas": "39" }, livro(40, null)],
    ["Serie", serie({ temporada: 1, episodio: 1 }), { Temporada: "1", Episódio: "6" }, serie({ temporada: 1, episodio: 2 })],
  ])("progresso_%s_NaoApagaOQueAPessoaDigitou", async (_cenario, antes, campos, depois) => {
    // Arrange
    const { rerender } = render(<Progresso item={{ id: ID, status: "em_andamento", progresso: antes }} />);
    for (const [rotulo, valor] of Object.entries(campos)) {
      await userEvent.clear(regiao().getByLabelText(rotulo));
      await userEvent.type(regiao().getByLabelText(rotulo), valor);
    }

    // Act: o revalidatePath da gravação anterior traz o progresso do banco
    rerender(<Progresso item={{ id: ID, status: "em_andamento", progresso: depois }} />);

    // Assert
    for (const [rotulo, valor] of Object.entries(campos)) expect(regiao().getByLabelText(rotulo)).toHaveValue(Number(valor));
  });
});
