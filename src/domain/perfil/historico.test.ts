import { describe, expect, it } from "vitest";
import { xpParaAlcancarNivel } from "../progressao/nivel";
import { marcosDasObras, niveisAlcancados, type ItemDoHistorico } from "./historico";

// docs/features/ql-13-perfil.feature, fatia 8: "O que entra", "O que o app deu fica no dia em que deu" e "Desfazer".
const dia = (n: number) => `2026-12-${String(n).padStart(2, "0")}T15:00:00+00:00`;
const N2 = xpParaAlcancarNivel(2);
const N3 = xpParaAlcancarNivel(3);

describe("niveisAlcancados", () => {
  it.each([
    ["sem XP, o nível 1 não é um marco", [], []],
    ["um XP abaixo do nível 2", [{ xp: N2 - 1, em: dia(1) }], []],
    ["o XP exato do nível 2", [{ xp: N2, em: dia(1) }], [{ nivel: 2, em: dia(1) }]],
    ["um nível em cada dia", [{ xp: N2, em: dia(1) }, { xp: N3 - N2, em: dia(4) }], [{ nivel: 2, em: dia(1) }, { nivel: 3, em: dia(4) }]],
    ["duas parcelas da mesma ação, dois níveis: só o mais alto", [{ xp: N2, em: dia(1) }, { xp: N3 - N2, em: dia(1) }], [{ nivel: 3, em: dia(1) }]],
    ["uma parcela que pula um nível", [{ xp: N3, em: dia(1) }], [{ nivel: 3, em: dia(1) }]],
    ["desfazer tira o nível", [{ xp: N2, em: dia(1) }, { xp: -1, em: dia(2) }], []],
    ["desfazer o de cima mostra o de baixo, no dia dele", [{ xp: N3, em: dia(1) }, { xp: -(N3 - N2), em: dia(2) }], [{ nivel: 2, em: dia(1) }]],
    ["voltar ao nível conta o dia da volta", [{ xp: N2, em: dia(1) }, { xp: -1, em: dia(2) }, { xp: 1, em: dia(5) }], [{ nivel: 2, em: dia(5) }]],
    ["o estorno e o ganho na mesma ação não mudam o dia", [{ xp: N2, em: dia(1) }, { xp: -1, em: dia(3) }, { xp: 1, em: dia(3) }], [{ nivel: 2, em: dia(1) }]],
    ["fora de ordem", [{ xp: N3 - N2, em: dia(4) }, { xp: N2, em: dia(1) }], [{ nivel: 2, em: dia(1) }, { nivel: 3, em: dia(4) }]],
  ])("niveisAlcancados_%s", (_, parcelas, esperados) => {
    // Act + Assert
    expect(niveisAlcancados(parcelas)).toEqual(esperados);
  });
});

describe("marcosDasObras", () => {
  const FUSO = "America/Sao_Paulo";
  const filme = (mudancas: Partial<ItemDoHistorico> = {}): ItemDoHistorico => ({
    id: "tmdb-1", status: "concluido", statusDesde: "2026-12-22T15:00:00Z", dataDoStatus: null, nota: null, avaliadoEm: null, ...mudancas,
  });
  const obra = { tipo: "obra", id: "tmdb-1", dia: "2026-12-22", em: "2026-12-22T15:00:00Z", nota: null };

  it.each<[string, ItemDoHistorico, object[]]>([
    ["sem mudar a data, a conclusão fica no dia do registro", filme(), [obra]],
    ["às 23h em São Paulo ainda é o mesmo dia", filme({ statusDesde: "2026-12-23T02:00:00Z" }), [{ ...obra, em: "2026-12-23T02:00:00Z" }]],
    ["com a data mudada, ela vai para o dia que a pessoa disse, sem hora", filme({ dataDoStatus: "2019-03-10" }), [{ ...obra, dia: "2019-03-10", em: null }]],
    ["com a data escolhida igual à do registro, a hora continua", filme({ dataDoStatus: "2026-12-22" }), [obra]],
    ["a nota do mesmo dia entra na conclusão", filme({ nota: 9, avaliadoEm: "2026-12-22T20:00:00Z" }), [{ ...obra, nota: 9 }]],
    ["a nota de outro dia é outra linha", filme({ nota: 9, avaliadoEm: "2026-12-23T20:00:00Z" }), [obra, { tipo: "nota", id: "tmdb-1", dia: "2026-12-23", em: "2026-12-23T20:00:00Z", nota: 9 }]],
    ["o dia da nota também é o do fuso", filme({ nota: 9, avaliadoEm: "2026-12-23T02:00:00Z" }), [{ ...obra, nota: 9 }]],
    ["com a data mudada, a nota de hoje fica em hoje", filme({ dataDoStatus: "2019-03-10", nota: 9, avaliadoEm: "2026-12-22T20:00:00Z" }), [{ ...obra, dia: "2019-03-10", em: null }, { tipo: "nota", id: "tmdb-1", dia: "2026-12-22", em: "2026-12-22T20:00:00Z", nota: 9 }]],
    ["na lista não é um marco", filme({ status: "quero" }), []],
    ["em andamento não é um marco", filme({ status: "em_andamento" }), []],
    ["pausada não é um marco", filme({ status: "pausado" }), []],
    ["abandonada não é um marco", filme({ status: "abandonado" }), []],
  ])("marcosDasObras_%s", (_, item, esperados) => {
    // Act + Assert
    expect(marcosDasObras([item], FUSO)).toEqual(esperados);
  });
});
