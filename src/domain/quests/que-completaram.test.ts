import { describe, expect, it } from "vitest";
import { osQueCompletaramAMeta, type MetaAnual } from "./metas";
import { osQueCompletaramAQuest, type ItemParaQuests, type SideQuest } from "./side-quests";

// Os títulos que a comemoração mostra (docs/features/ql-07-quests-e-metas.feature, "completar uma
// quest ou uma meta tem uma comemoração só dela"): os que contaram, na ordem em que caem.
type Filme = ItemParaQuests & { id: string };
const filme = (id: string, primeiraConclusao: string | null, mudanca: Partial<Filme> = {}): Filme => ({ id, midia: "filme", status: "concluido", primeiraConclusao, ...mudanca });
const ids = (itens: Filme[]) => itens.map(({ id }) => id);

const MATRIX = filme("matrix", "2026-12-05T12:00:00Z");
const DUNA = filme("duna", "2026-12-08T12:00:00Z");
const FAROL = filme("farol", "2026-12-12T12:00:00Z");

const QUEST: SideQuest = { midia: "filme", quantidade: 3, criadaEm: "2026-12-01T12:00:00Z", terminaEm: "2026-12-31T03:00:00Z", desistidaEm: null };
const META: MetaAnual = { midia: "filme", quantidade: 3, comecaEm: "2026-01-01T03:00:00Z", terminaEm: "2027-01-01T03:00:00Z" };

describe.each([
  ["osQueCompletaramAQuest", (quantidade: number, itens: Filme[], deAgora?: Filme) => osQueCompletaramAQuest({ ...QUEST, quantidade }, itens, deAgora)],
  ["osQueCompletaramAMeta", (quantidade: number, itens: Filme[], deAgora?: Filme) => osQueCompletaramAMeta({ ...META, quantidade }, itens, deAgora)],
])("%s", (funcao, completaram) => {
  it(`${funcao}_ForaDeOrdem_DoPrimeiroConcluidoAoUltimo`, () => {
    // Act
    const contaram = completaram(3, [FAROL, MATRIX, DUNA], FAROL);

    // Assert
    expect(ids(contaram)).toEqual(["matrix", "duna", "farol"]);
  });

  it(`${funcao}_ODeAgoraJaTinhaContado_CaiPorUltimo`, () => {
    // Act: Matrix foi desmarcado e concluído de novo, e a primeira conclusão dele continua a de antes
    const contaram = completaram(3, [MATRIX, DUNA, FAROL], MATRIX);

    // Assert
    expect(ids(contaram)).toEqual(["duna", "farol", "matrix"]);
  });

  it(`${funcao}_MaisDoQueOPedido_SoOsPedidosEODeAgora`, () => {
    // Act: outra aba concluiu mais um no mesmo instante
    const contaram = completaram(2, [MATRIX, DUNA, FAROL], FAROL);

    // Assert
    expect(ids(contaram)).toEqual(["matrix", "farol"]);
  });

  it.each<[string, Filme | undefined]>([
    ["SemODeAgora", undefined],
    ["ODeAgoraNaoConta", filme("livro", "2026-12-20T12:00:00Z", { midia: "livro" })],
  ])(`${funcao}_%s_OsPrimeirosPedidos`, (_cenario, deAgora) => {
    // Act
    const contaram = completaram(2, [MATRIX, DUNA, FAROL], deAgora);

    // Assert
    expect(ids(contaram)).toEqual(["matrix", "duna"]);
  });

  it(`${funcao}_OutrosItens_SoOsQueContam`, () => {
    // Arrange: em andamento, de outra mídia, de antes do período e nunca concluído
    const outros = [
      filme("vendo", "2026-12-06T12:00:00Z", { status: "em_andamento" }),
      filme("jogo", "2026-12-06T12:00:00Z", { midia: "jogo" }),
      filme("antigo", "2025-12-06T12:00:00Z"),
      filme("nunca", null),
    ];

    // Act
    const contaram = completaram(3, [...outros, MATRIX, DUNA], DUNA);

    // Assert
    expect(ids(contaram)).toEqual(["matrix", "duna"]);
  });
});
