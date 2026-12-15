import { describe, expect, it } from "vitest";
import type { AndamentoDaMeta } from "@/domain/quests/metas";
import type { ItemParaQuests } from "@/domain/quests/side-quests";
import type { Midia } from "@/lib/busca/resultado";
import {
  dicaDaNovaMeta,
  fimDaNovaMeta,
  mensagemDoProblemaDaMeta,
  metasNaTela,
  paginasLidas,
  recompensaDaNovaMetaNaTela,
  textoDaMetaCompletada,
  tituloDaMeta,
  type MetaDeQuemEntrou,
} from "./tela-das-metas";

// Critérios em docs/features/ql-07-quests-e-metas.feature. Os relógios são em São Paulo.
const FUSO = "America/Sao_Paulo";
const HOJE = { agora: new Date("2026-12-10T15:00:00Z"), fuso: FUSO };
const EM_NOVEMBRO = { agora: new Date("2026-11-30T15:00:00Z"), fuso: FUSO };
const EM_JANEIRO_DE_2027 = { agora: new Date("2027-01-10T15:00:00Z"), fuso: FUSO };
const SEM_PAGINAS = new Map<number, number>();

// O fim de cada ano em São Paulo: a meia-noite de 1º de janeiro do ano seguinte, em UTC.
const FIM_DO_ANO: Record<number, string> = {
  2025: "2026-01-01T03:00:00.000Z",
  2026: "2027-01-01T03:00:00.000Z",
  2027: "2028-01-01T03:00:00.000Z",
};

function meta(
  id: string,
  midia: Midia,
  quantidade: number,
  ano: number,
  andamento: Partial<AndamentoDaMeta> & Pick<AndamentoDaMeta, "estado">,
): MetaDeQuemEntrou {
  return {
    id,
    midia,
    ano,
    quantidade,
    terminaEm: FIM_DO_ANO[ano],
    andamento: { placar: { atual: 0, meta: quantidade }, completadaEm: null, recompensa: 0, ...andamento },
  };
}

const lugaresDe = (anos: ReturnType<typeof metasNaTela>) => anos.map((ano) => [ano.titulo, ano.lugares.map((lugar) => lugar.meta?.titulo ?? `criar ${lugar.midia}`)]);

describe("tituloDaMeta", () => {
  // O Esquema "O título de cada meta", e uma de cada mídia no singular.
  it.each<[Midia, number, string]>([
    ["filme", 30, "Assistir 30 filmes"],
    ["serie", 5, "Assistir 5 séries"],
    ["livro", 24, "Ler 24 livros"],
    ["jogo", 10, "Jogar 10 jogos"],
    ["filme", 1, "Assistir 1 filme"],
    ["serie", 1, "Assistir 1 série"],
    ["livro", 1, "Ler 1 livro"],
    ["jogo", 1, "Jogar 1 jogo"],
  ])("tituloDaMeta_%s%i_%s", (midia, quantidade, esperado) => {
    // Act
    const titulo = tituloDaMeta({ midia, quantidade });

    // Assert
    expect(titulo).toBe(esperado);
  });
});

describe("recompensaDaNovaMetaNaTela", () => {
  // As recompensas do Esquema "O título de cada meta".
  it.each<[Midia, number, string]>([
    ["filme", 30, "Recompensa: +7.500 XP"],
    ["serie", 5, "Recompensa: +3.750 XP"],
    ["livro", 24, "Recompensa: +18.000 XP"],
    ["jogo", 10, "Recompensa: +10.000 XP"],
  ])("recompensaDaNovaMetaNaTela_%s%i_%s", (midia, quantidade, esperada) => {
    // Act
    const recompensa = recompensaDaNovaMetaNaTela({ midia, quantidade });

    // Assert
    expect(recompensa).toBe(esperada);
  });
});

describe("dicaDaNovaMeta", () => {
  it.each<[Midia, number, string]>([
    ["filme", 0, "De 1 a 100 filmes."],
    ["livro", 0, "De 1 a 100 livros."],
    ["filme", 5, "Você já assistiu 5 filmes em 2026. A meta vai de 6 a 100."],
    ["serie", 2, "Você já assistiu 2 séries em 2026. A meta vai de 3 a 100."],
    ["livro", 1, "Você já leu 1 livro em 2026. A meta vai de 2 a 100."],
    ["jogo", 98, "Você já jogou 98 jogos em 2026. A meta vai de 99 a 100."],
    ["jogo", 99, "Você já jogou 99 jogos em 2026. A meta precisa ser de 100."],
    ["jogo", 100, "Você já jogou 100 jogos em 2026, e a meta vai até 100: não cabe meta de jogos nesse ano."],
    ["jogo", 101, "Você já jogou 101 jogos em 2026, e a meta vai até 100: não cabe meta de jogos nesse ano."],
  ])("dicaDaNovaMeta_%s%iConcluidos_%s", (midia, concluidos, esperada) => {
    // Act
    const dica = dicaDaNovaMeta(midia, 2026, concluidos);

    // Assert
    expect(dica).toBe(esperada);
  });
});

describe("mensagemDoProblemaDaMeta", () => {
  // As mensagens do Esquema "A meta precisa pedir mais do que já concluí no ano".
  it.each<[Parameters<typeof mensagemDoProblemaDaMeta>[0], Midia, number, string]>([
    ["quantidade", "filme", 0, "A meta vai de 1 a 100."],
    ["pedir-mais", "filme", 5, "Você já assistiu 5 filmes em 2026: a meta precisa pedir mais."],
    ["pedir-mais", "livro", 1, "Você já leu 1 livro em 2026: a meta precisa pedir mais."],
    ["pedir-mais", "jogo", 3, "Você já jogou 3 jogos em 2026: a meta precisa pedir mais."],
    ["ja-existe", "livro", 0, "Você já tem a meta de livros de 2026."],
    ["ano", "livro", 0, "Dá para criar a meta do ano de hoje e, em dezembro, a do ano seguinte."],
  ])("mensagemDoProblemaDaMeta_%s%s_%s", (problema, midia, concluidos, esperada) => {
    // Act
    const mensagem = mensagemDoProblemaDaMeta(problema, { midia, quantidade: 4, ano: 2026 }, concluidos);

    // Assert
    expect(mensagem).toBe(esperada);
  });
});

describe("fimDaNovaMeta", () => {
  it.each([
    [2026, "Vai até 31 de dezembro, às 23:59"],
    // Em dezembro, a do ano seguinte diz o ano.
    [2027, "Vai até 31 de dezembro de 2027, às 23:59"],
  ])("fimDaNovaMeta_%i_%s", (ano, esperado) => {
    // Act
    const fim = fimDaNovaMeta(ano, HOJE);

    // Assert
    expect(fim).toBe(esperado);
  });
});

describe("paginasLidas", () => {
  it.each([
    [0, "0 páginas lidas"],
    [1, "1 página lida"],
    [2, "2 páginas lidas"],
    [1830, "1.830 páginas lidas"],
  ])("paginasLidas_%i_%s", (paginas, esperado) => {
    // Act
    const texto = paginasLidas(paginas);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("textoDaMetaCompletada", () => {
  it("textoDaMetaCompletada_Assistir30Filmes_OTextoDoAviso", () => {
    // Act
    const texto = textoDaMetaCompletada("Assistir 30 filmes");

    // Assert
    expect(texto).toBe("Meta completada: Assistir 30 filmes");
  });
});

// O Esquema "Em dezembro, dá para criar a meta do ano seguinte" e o cenário "As metas dos anos
// passados ficam embaixo".
describe("metasNaTela, os anos", () => {
  it("metasNaTela_30DeNovembroSemMetas_So2026ComOsQuatroLugares", () => {
    // Act
    const anos = metasNaTela([], [], SEM_PAGINAS, EM_NOVEMBRO);

    // Assert
    expect(lugaresDe(anos)).toEqual([["Metas anuais · 2026", ["criar filme", "criar serie", "criar livro", "criar jogo"]]]);
  });

  it("metasNaTela_10DeDezembro_2026E2027", () => {
    // Arrange: a meta de livros de 2026
    const metas = [meta("livros", "livro", 24, 2026, { estado: "ativa", recompensa: 18000 })];

    // Act
    const anos = metasNaTela(metas, [], SEM_PAGINAS, HOJE);

    // Assert
    expect(lugaresDe(anos)).toEqual([
      ["Metas anuais · 2026", ["criar filme", "criar serie", "Ler 24 livros", "criar jogo"]],
      ["Metas anuais · 2027", ["criar filme", "criar serie", "criar livro", "criar jogo"]],
    ]);
  });

  it("metasNaTela_10DeJaneiroDe2027_OsAnosPassadosEmbaixoSoComAsMetas", () => {
    // Arrange
    const metas = [
      meta("jogos-2025", "jogo", 5, 2025, { estado: "completada", completadaEm: "2025-10-01T12:00:00Z", recompensa: 5000 }),
      meta("livros-2026", "livro", 24, 2026, { estado: "falhou", placar: { atual: 20, meta: 24 }, recompensa: 18000 }),
      meta("filmes-2026", "filme", 30, 2026, { estado: "completada", placar: { atual: 31, meta: 30 }, recompensa: 7500 }),
    ];

    // Act
    const anos = metasNaTela(metas, [], SEM_PAGINAS, EM_JANEIRO_DE_2027);

    // Assert
    expect(lugaresDe(anos)).toEqual([
      ["Metas anuais · 2027", ["criar filme", "criar serie", "criar livro", "criar jogo"]],
      ["Metas anuais · 2026", ["Assistir 30 filmes", "Ler 24 livros"]],
      ["Metas anuais · 2025", ["Jogar 5 jogos"]],
    ]);
  });

  it("metasNaTela_MetaDe2027EmDezembro_FicaNoLugarDe2027", () => {
    // Arrange
    const metas = [meta("livros-2027", "livro", 12, 2027, { estado: "ativa", recompensa: 9000 })];

    // Act
    const anos = metasNaTela(metas, [], SEM_PAGINAS, HOJE);

    // Assert
    expect(lugaresDe(anos)[1]).toEqual(["Metas anuais · 2027", ["criar filme", "criar serie", "Ler 12 livros", "criar jogo"]]);
  });
});

describe("metasNaTela, o lugar sem meta", () => {
  it("metasNaTela_CincoFilmesDe2026_ADicaDizQueAMetaVaiDe6", () => {
    // Arrange: 5 filmes concluídos em 2026, 1 em 2025, e 1 desmarcado
    const filme = (primeiraConclusao: string, status: ItemParaQuests["status"] = "concluido"): ItemParaQuests => ({ midia: "filme", status, primeiraConclusao });
    const itens = [
      filme("2026-02-01T12:00:00Z"),
      filme("2026-03-01T12:00:00Z"),
      filme("2026-04-01T12:00:00Z"),
      filme("2026-05-01T12:00:00Z"),
      filme("2026-06-01T12:00:00Z"),
      filme("2025-06-01T12:00:00Z"),
      filme("2026-07-01T12:00:00Z", "em_andamento"),
    ];

    // Act
    const [deste, doSeguinte] = metasNaTela([], itens, SEM_PAGINAS, HOJE);

    // Assert: a de 2027 começa do zero
    expect(deste.lugares[0]).toEqual({ midia: "filme", meta: null, concluidos: 5, dica: "Você já assistiu 5 filmes em 2026. A meta vai de 6 a 100." });
    expect(doSeguinte.lugares[0]).toEqual({ midia: "filme", meta: null, concluidos: 0, dica: "De 1 a 100 filmes." });
  });
});

describe("metasNaTela, o cartão", () => {
  const cartaoDe = (umaMeta: MetaDeQuemEntrou, relogio = HOJE, paginas: ReadonlyMap<number, number> = SEM_PAGINAS) =>
    metasNaTela([umaMeta], [], paginas, relogio)
      .flatMap((ano) => ano.lugares)
      .find((lugar) => lugar.meta?.id === umaMeta.id)?.meta;

  it("metasNaTela_LivrosAtivaCom1830Paginas_OCartaoComAsPaginas", () => {
    // Arrange: o cenário "Criar uma meta conta o que já concluí no ano"
    const livros = meta("livros", "livro", 24, 2026, { estado: "ativa", placar: { atual: 5, meta: 24 }, recompensa: 18000 });

    // Act
    const cartao = cartaoDe(livros, HOJE, new Map([[2026, 1830]]));

    // Assert
    expect(cartao).toEqual({
      id: "livros",
      midia: "livro",
      titulo: "Ler 24 livros",
      estado: "ativa",
      selo: "Ativa",
      placar: "5 / 24",
      fracao: 5 / 24,
      prazo: "Faltam 21 dias",
      ate: "até 31 de dezembro",
      recompensa: "+18.000 XP",
      paginas: "1.830 páginas lidas",
      andamentoFalado: "ativa, 5 de 24, faltam 21 dias, até 31 de dezembro, recompensa de 18.000 XP, 1.830 páginas lidas",
    });
  });

  it("metasNaTela_MetaDeFilmesAtiva_SemPaginas", () => {
    // Arrange
    const filmes = meta("filmes", "filme", 30, 2026, { estado: "ativa", placar: { atual: 22, meta: 30 }, recompensa: 7500 });

    // Act
    const cartao = cartaoDe(filmes, HOJE, new Map([[2026, 1830]]));

    // Assert
    expect(cartao).toMatchObject({ paginas: null, andamentoFalado: "ativa, 22 de 30, faltam 21 dias, até 31 de dezembro, recompensa de 7.500 XP" });
  });

  it("metasNaTela_Em31DeDezembro_TerminaHoje", () => {
    // Arrange: 31 de dezembro, às 22h em São Paulo
    const filmes = meta("filmes", "filme", 30, 2026, { estado: "ativa", recompensa: 7500 });

    // Act
    const cartao = cartaoDe(filmes, { agora: new Date("2027-01-01T01:00:00Z"), fuso: FUSO });

    // Assert
    expect(cartao).toMatchObject({ prazo: "Termina hoje", ate: "às 23:59" });
  });

  it("metasNaTela_MetaDe2027EmDezembro_ODiaComOAno", () => {
    // Arrange
    const livros = meta("livros", "livro", 12, 2027, { estado: "ativa", recompensa: 9000 });

    // Act
    const cartao = cartaoDe(livros);

    // Assert
    expect(cartao).toMatchObject({ prazo: "Faltam 386 dias", ate: "até 31 de dezembro de 2027", paginas: "0 páginas lidas" });
  });

  it("metasNaTela_CompletadaEm31De30_ABarraCheiaEOXpRecebido", () => {
    // Arrange: o cenário "A meta completada segue contando"
    const filmes = meta("filmes", "filme", 30, 2026, {
      estado: "completada",
      placar: { atual: 31, meta: 30 },
      completadaEm: "2026-12-10T20:00:00Z",
      recompensa: 7500,
    });

    // Act
    const cartao = cartaoDe(filmes);

    // Assert
    expect(cartao).toMatchObject({
      selo: "Completada",
      placar: "31 / 30",
      fracao: 1,
      prazo: "Completada em 10 de dezembro",
      recompensa: "+7.500 XP recebidos",
      andamentoFalado: "completada, 31 de 30, em 10 de dezembro, 7.500 XP recebidos",
    });
  });

  it("metasNaTela_FalhouVistaEmJaneiro_SemPerderXp", () => {
    // Arrange: o cenário "Uma meta falha quando o ano acaba"
    const livros = meta("livros", "livro", 24, 2026, { estado: "falhou", placar: { atual: 20, meta: 24 }, recompensa: 18000 });

    // Act
    const cartao = cartaoDe(livros, EM_JANEIRO_DE_2027, new Map([[2026, 4912]]));

    // Assert
    expect(cartao).toMatchObject({
      selo: "Falhou",
      placar: "20 / 24",
      prazo: "Terminou em 31 de dezembro de 2026 · você não perdeu XP",
      recompensa: "Sem recompensa",
      paginas: "4.912 páginas lidas",
      andamentoFalado: "falhou, 20 de 24, terminou em 31 de dezembro de 2026, você não perdeu XP, sem recompensa, 4.912 páginas lidas",
    });
  });
});
