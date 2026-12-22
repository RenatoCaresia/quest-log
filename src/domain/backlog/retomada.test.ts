import { describe, expect, it } from "vitest";
import { naOrdemDeAntes, ordemDaRetomada } from "./retomada";

// "O Início mostra primeiro o que foi começado, retomado ou avançado por último"
// (docs/features/ql-08-inicio-e-perfil.feature, o Início em lista, decidido em 14/12/2026).
const item = (id: string, statusDesde: string) => ({ id, statusDesde });

describe("ordemDaRetomada", () => {
  it("ordemDaRetomada_SemProgressoSalvo_DoComecadoMaisRecentementeAoMaisAntigo", () => {
    // Arrange
    const itens = [item("hollow", "2026-10-03T15:00:00Z"), item("ruptura", "2026-11-12T15:00:00Z"), item("duna", "2026-11-20T15:00:00Z")];

    // Act
    const ordem = ordemDaRetomada(itens, {});

    // Assert
    expect(ordem.map((um) => um.id)).toEqual(["duna", "ruptura", "hollow"]);
  });

  it("ordemDaRetomada_ProgressoSalvoDepoisDoInicio_OAvancoMaisRecenteVemPrimeiro", () => {
    // Arrange: a Ruptura começou antes da Duna, mas teve um episódio salvo ontem
    const itens = [item("duna", "2026-11-20T15:00:00Z"), item("ruptura", "2026-11-12T15:00:00Z"), item("hollow", "2026-10-03T15:00:00Z")];
    const avancos = { ruptura: "2026-12-13T22:00:00Z" };

    // Act
    const ordem = ordemDaRetomada(itens, avancos);

    // Assert
    expect(ordem.map((um) => um.id)).toEqual(["ruptura", "duna", "hollow"]);
  });

  // Valores-limite do avanço da Ruptura em relação à data da Duna (20/11, 15:00): um milissegundo
  // antes, o mesmo instante e um depois.
  it.each([
    ["2026-11-20T14:59:59.999Z", ["duna", "ruptura"]],
    ["2026-11-20T15:00:00.001Z", ["ruptura", "duna"]],
  ])("ordemDaRetomada_AvancoDaRupturaEm%s_ODaDataMaisRecenteVemPrimeiro", (avanco, esperado) => {
    // Arrange
    const itens = [item("ruptura", "2026-11-12T15:00:00Z"), item("duna", "2026-11-20T15:00:00Z")];

    // Act
    const ordem = ordemDaRetomada(itens, { ruptura: avanco });

    // Assert
    expect(ordem.map((um) => um.id)).toEqual(esperado);
  });

  it("ordemDaRetomada_AvancoAntesDaRetomada_ValeARetomada", () => {
    // Arrange: a Duna foi pausada e retomada hoje; a página salva antes da pausa não conta
    const itens = [item("ruptura", "2026-12-10T15:00:00Z"), item("duna", "2026-12-14T15:00:00Z")];

    // Act
    const ordem = ordemDaRetomada(itens, { duna: "2026-11-01T15:00:00Z", ruptura: "2026-12-12T15:00:00Z" });

    // Assert
    expect(ordem.map((um) => um.id)).toEqual(["duna", "ruptura"]);
  });

  it("ordemDaRetomada_MesmoInstante_DesempataPeloIdEmQualquerOrdemDeChegada", () => {
    // Arrange: a Ruptura avançou no mesmo instante em que a Duna começou
    const itens = [item("ruptura", "2026-11-12T15:00:00Z"), item("duna", "2026-11-20T15:00:00Z")];
    const avancos = { ruptura: "2026-11-20T15:00:00Z" };

    // Act
    const umaOrdem = ordemDaRetomada(itens, avancos);
    const outraOrdem = ordemDaRetomada([...itens].reverse(), avancos);

    // Assert
    expect(umaOrdem.map((um) => um.id)).toEqual(["duna", "ruptura"]);
    expect(outraOrdem.map((um) => um.id)).toEqual(["duna", "ruptura"]);
  });

  // Os mutantes que sobreviveram ao desempate (14/12/2026): com só dois itens, o sort compara
  // num sentido só. Com três, chegando em cada uma das seis ordens, todos os sentidos contam.
  it.each([
    [["duna", "hades", "ruptura"]],
    [["duna", "ruptura", "hades"]],
    [["hades", "duna", "ruptura"]],
    [["hades", "ruptura", "duna"]],
    [["ruptura", "duna", "hades"]],
    [["ruptura", "hades", "duna"]],
  ])("ordemDaRetomada_TresNoMesmoInstanteChegandoEm%j_DesempataPeloId", (chegada) => {
    // Arrange
    const itens = chegada.map((id) => item(id, "2026-11-20T15:00:00Z"));

    // Act
    const ordem = ordemDaRetomada(itens, {});

    // Assert
    expect(ordem.map((um) => um.id)).toEqual(["duna", "hades", "ruptura"]);
  });
});

// "A ordem não muda enquanto mexo" (docs/features/ql-13-perfil.feature, fatia 4).
describe("naOrdemDeAntes", () => {
  it.each([
    ["AntesDeMexer_ADoBanco", null, ["duna", "ruptura", "hollow"]],
    ["DepoisDeSalvarATerceira_NinguemSaiDoLugar", ["ruptura", "hollow", "duna"], ["ruptura", "hollow", "duna"]],
    ["UmaQueSaiu_AsOutrasFicam", ["ruptura", "matrix", "hollow", "duna"], ["ruptura", "hollow", "duna"]],
    ["UmaQueChegou_VaiParaOFim", ["ruptura", "hollow"], ["ruptura", "hollow", "duna"]],
    ["DuasQueChegaram_NoFimNaOrdemDoBanco", ["hollow"], ["hollow", "duna", "ruptura"]],
  ])("naOrdemDeAntes_%s", (_nome, antes, esperado) => {
    // Arrange: a ordem que o banco manda depois de gravar
    const itens = [{ id: "duna" }, { id: "ruptura" }, { id: "hollow" }];
    // Act
    const ordem = naOrdemDeAntes(itens, antes);
    // Assert
    expect(ordem.map((um) => um.id)).toEqual(esperado);
  });
});
