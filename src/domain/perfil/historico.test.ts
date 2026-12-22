import { describe, expect, it } from "vitest";
import { xpParaAlcancarNivel } from "../progressao/nivel";
import { niveisAlcancados } from "./historico";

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
