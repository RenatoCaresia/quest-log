import { describe, expect, it } from "vitest";
import { anosDaConta, mediaDasNotas, numerosDoPerfil, progressoDesdeSempre, type ItemDoPerfil } from "./numeros";

/** n notas de 3,5 estrelas (7) e m de 4 estrelas (8), como o banco guarda. */
const notas = (n: number, m: number) => [...Array<number>(n).fill(7), ...Array<number>(m).fill(8)];

describe("mediaDasNotas", () => {
  // Os exemplos do Gherkin ("Os números de cada mídia") e os valores-limite do arredondamento:
  // com 50 notas, 3,74 fica 3,7, e a metade exata (3,75) e um acima (3,76) sobem para 3,8.
  it.each([
    ["4, 4,5 e 3", 3.8, [8, 9, 6]],
    ["5", 5, [10]],
    ["3,5 e 4", 3.8, [7, 8]],
    ["meia estrela", 0.5, [1]],
    ["média 3,74", 3.7, notas(26, 24)],
    ["média 3,75", 3.8, notas(25, 25)],
    ["média 3,76", 3.8, notas(24, 26)],
  ])("mediaDasNotas_Notas %s_Media%s", (_, esperada, dadas) => {
    // Arrange
    const guardadas = dadas;

    // Act
    const media = mediaDasNotas(guardadas);

    // Assert
    expect(media).toBe(esperada);
  });

  it("mediaDasNotas_NenhumaNota_Null", () => {
    // Arrange
    const guardadas: number[] = [];

    // Act
    const media = mediaDasNotas(guardadas);

    // Assert: a tela mostra "sem nota"
    expect(media).toBeNull();
  });
});

const SP = "America/Sao_Paulo";
/** 14 de dezembro de 2026, no meio da tarde em São Paulo. */
const HOJE = { agora: new Date("2026-12-14T18:00:00Z"), fuso: SP };

/** Um item concluído pela primeira vez no instante dado, com a nota (de 1 a 10). */
const concluido = (midia: ItemDoPerfil["midia"], primeiraConclusao: string, nota: number | null = null): ItemDoPerfil => ({
  midia,
  status: "concluido",
  primeiraConclusao,
  nota,
});
const noStatus = (midia: ItemDoPerfil["midia"], status: ItemDoPerfil["status"]): ItemDoPerfil => ({ midia, status, primeiraConclusao: null, nota: null });
const varios = (quantos: number, item: () => ItemDoPerfil) => Array.from({ length: quantos }, item);

describe("numerosDoPerfil", () => {
  it("numerosDoPerfil_ExemploDoGherkin_TotaisConcluidosNoAnoEMedias", () => {
    // Arrange: os filmes, as séries, os jogos e os livros do cenário "Os números de cada mídia"
    const em2025 = "2025-06-10T15:00:00Z";
    const em2026 = "2026-03-10T15:00:00Z";
    const itens = [
      ...varios(5, () => noStatus("filme", "quero")),
      concluido("filme", em2026, 8),
      concluido("filme", em2026, 9),
      concluido("filme", em2025, 6),
      ...varios(4, () => concluido("filme", em2026)),
      ...varios(8, () => concluido("filme", em2025)),
      ...varios(5, () => noStatus("serie", "em_andamento")),
      concluido("serie", em2026),
      ...varios(2, () => concluido("serie", em2025)),
      ...varios(4, () => noStatus("jogo", "pausado")),
      concluido("jogo", em2026, 10),
      concluido("jogo", em2026),
      ...varios(4, () => noStatus("livro", "abandonado")),
      concluido("livro", em2026, 7),
      concluido("livro", em2026, 8),
      concluido("livro", em2026),
      concluido("livro", em2025),
    ];

    // Act
    const numeros = numerosDoPerfil(itens, HOJE);

    // Assert
    expect(numeros.ano).toBe(2026);
    expect(numeros.midias).toEqual({
      filme: { noBacklog: 20, concluidos: 15, concluidosNoAno: 6, media: 3.8 },
      serie: { noBacklog: 8, concluidos: 3, concluidosNoAno: 1, media: null },
      jogo: { noBacklog: 6, concluidos: 2, concluidosNoAno: 2, media: 5 },
      livro: { noBacklog: 8, concluidos: 4, concluidosNoAno: 3, media: 3.8 },
    });
  });

  it("numerosDoPerfil_UmPorStatus_ContaCadaStatus", () => {
    // Arrange: o cenário "Os números de cada status"
    const itens = [
      ...varios(8, () => noStatus("filme", "quero")),
      ...varios(7, () => noStatus("serie", "em_andamento")),
      noStatus("jogo", "pausado"),
      ...varios(2, () => noStatus("livro", "abandonado")),
      ...varios(24, () => concluido("filme", "2026-01-05T12:00:00Z")),
    ];

    // Act
    const numeros = numerosDoPerfil(itens, HOJE);

    // Assert
    expect(numeros.status).toEqual({ quero: 8, em_andamento: 7, pausado: 1, concluido: 24, abandonado: 2 });
  });

  it("numerosDoPerfil_ContaVazia_TudoZeroESemNota", () => {
    // Arrange
    const itens: ItemDoPerfil[] = [];

    // Act
    const numeros = numerosDoPerfil(itens, HOJE);

    // Assert
    const zerada = { noBacklog: 0, concluidos: 0, concluidosNoAno: 0, media: null };
    expect(numeros.midias).toEqual({ filme: zerada, serie: zerada, jogo: zerada, livro: zerada });
    expect(numeros.status).toEqual({ quero: 0, em_andamento: 0, pausado: 0, concluido: 0, abandonado: 0 });
  });

  // Valores-limite da virada do ano em São Paulo (UTC−3): 23:59:59 de 31/12/2025 ainda é 2025,
  // e meia-noite de 1º/1/2026 já conta em 2026.
  it.each([
    ["2026-01-01T02:59:59Z", 0],
    ["2026-01-01T03:00:00Z", 1],
    ["2026-01-01T03:00:01Z", 1],
  ])("numerosDoPerfil_PrimeiraConclusaoEm%s_ConcluidosNoAno%i", (primeiraConclusao, esperado) => {
    // Arrange
    const itens = [concluido("filme", primeiraConclusao)];

    // Act
    const numeros = numerosDoPerfil(itens, HOJE);

    // Assert
    expect(numeros.midias.filme.concluidosNoAno).toBe(esperado);
  });

  it("numerosDoPerfil_ConcluidoEm2025EDeNovoEm2026_NaoContaEm2026", () => {
    // Arrange: a primeira conclusão é a que vale, como nas metas
    const itens = [concluido("filme", "2025-11-20T15:00:00Z")];

    // Act
    const numeros = numerosDoPerfil(itens, HOJE);

    // Assert
    expect(numeros.midias.filme).toEqual({ noBacklog: 1, concluidos: 1, concluidosNoAno: 0, media: null });
  });

  it("numerosDoPerfil_ConcluidoEDesmarcadoEm2026_NaoContaComoConcluido", () => {
    // Arrange: concluído em março e de volta a "em andamento" depois
    const itens: ItemDoPerfil[] = [{ midia: "livro", status: "em_andamento", primeiraConclusao: "2026-03-10T15:00:00Z", nota: null }];

    // Act
    const numeros = numerosDoPerfil(itens, HOJE);

    // Assert
    expect(numeros.midias.livro).toEqual({ noBacklog: 1, concluidos: 0, concluidosNoAno: 0, media: null });
  });
});

describe("anosDaConta", () => {
  // Valores-limite da virada do ano em São Paulo (UTC−3), e uma conta de dois anos atrás.
  it.each([
    ["2026-01-01T02:59:59Z", [2025, 2026]],
    ["2026-01-01T03:00:00Z", [2026]],
    ["2026-01-01T03:00:01Z", [2026]],
    ["2024-07-01T12:00:00Z", [2024, 2025, 2026]],
    ["2026-12-14T17:59:59Z", [2026]],
    // O relógio do servidor uns segundos atrás do Supabase na virada do ano: o ano de hoje fica.
    ["2027-01-01T03:00:05Z", [2026]],
  ])("anosDaConta_CriadaEm%s_Anos%j", (criadaEm, esperados) => {
    // Arrange
    const criada = new Date(criadaEm);

    // Act
    const anos = anosDaConta(criada, HOJE);

    // Assert
    expect(anos).toEqual(esperados);
  });
});

describe("progressoDesdeSempre", () => {
  it("progressoDesdeSempre_DoisAnos_SomaOsAnos", () => {
    // Arrange: o cenário "As páginas lidas e os episódios vistos"
    const porAno = [
      { paginas: 570, episodios: 56 },
      { paginas: 1830, episodios: 64 },
    ];

    // Act
    const desdeSempre = progressoDesdeSempre(porAno);

    // Assert
    expect(desdeSempre).toEqual({ paginas: 2400, episodios: 120 });
  });

  it("progressoDesdeSempre_NenhumAno_Zero", () => {
    // Arrange
    const porAno: { paginas: number; episodios: number }[] = [];

    // Act
    const desdeSempre = progressoDesdeSempre(porAno);

    // Assert
    expect(desdeSempre).toEqual({ paginas: 0, episodios: 0 });
  });
});
