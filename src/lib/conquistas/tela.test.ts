import { describe, expect, it } from "vitest";
import type { Raridade } from "@/domain/conquistas/descobertas";
import type { Descoberta } from "./servidor";
import { colecaoNaTela, enderecoDaColecao, raridadeDoEndereco, resumoDaColecao, textoDaQuantidade, textoDoAno, tituloDaObra } from "./tela";

// Critérios em docs/features/ql-06-conquistas.feature, regra "o Perfil guarda só o que eu descobri".
// As conquistas e as obras são inventadas.
const DOIS_FAROIS: Descoberta = {
  id: "d-1",
  nome: "Dois Faróis",
  frase: "Um de zinco, um de sal.",
  raridade: "incomum",
  xp: 1000,
  em: "2026-03-04T02:00:00+00:00",
  obras: [
    { midia: "filme", titulo: "Farol de Zinco" },
    { midia: "filme", titulo: "Farol de Sal" },
  ],
};
const RELOGIO = { agora: new Date("2026-12-16T15:00:00Z"), fuso: "America/Sao_Paulo" };

describe("colecaoNaTela", () => {
  it("colecaoNaTela_Descoberta_ADataNoFusoDaContaEOXpEscrito", () => {
    // Act: 02h de 4 de março em UTC ainda é dia 3 em São Paulo
    const [conquista] = colecaoNaTela([DOIS_FAROIS], RELOGIO);

    // Assert
    expect(conquista).toEqual({
      id: "d-1",
      nome: "Dois Faróis",
      frase: "Um de zinco, um de sal.",
      raridade: "incomum",
      xp: "+1.000 XP",
      data: "3 de março",
      obras: DOIS_FAROIS.obras,
    });
  });

  it("colecaoNaTela_DeOutroAno_ComOAno", () => {
    // Act
    const [conquista] = colecaoNaTela([{ ...DOIS_FAROIS, em: "2025-11-02T15:00:00+00:00" }], RELOGIO);

    // Assert
    expect(conquista.data).toBe("2 de novembro de 2025");
  });

  it("colecaoNaTela_ForaDeOrdem_AMaisRecentePrimeiro", () => {
    // Act
    const colecao = colecaoNaTela([DOIS_FAROIS, { ...DOIS_FAROIS, id: "d-2", nome: "Luz Acesa", em: "2026-08-12T15:00:00+00:00" }], RELOGIO);

    // Assert
    expect(colecao.map(({ nome }) => nome)).toEqual(["Luz Acesa", "Dois Faróis"]);
  });
});

describe("textoDaQuantidade", () => {
  it.each([
    [1, "1 descoberta"],
    [2, "2 descobertas"],
  ])("textoDaQuantidade_%i_%s", (quantas, esperado) => {
    // Act
    const texto = textoDaQuantidade(quantas);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("resumoDaColecao", () => {
  it.each<[number, Raridade | null, string]>([
    [4, null, "4 descobertas"],
    [1, "incomum", "1 Incomum"],
    [2, "incomum", "2 Incomuns"],
    [3, "rara", "3 Raras"],
    [0, "rara", "Nenhuma Rara descoberta até agora"],
    [0, "epica", "Nenhuma Épica descoberta até agora"],
    [2, "epica", "2 Épicas"],
    [1, "lendaria", "1 Lendária"],
    [2, "lendaria", "2 Lendárias"],
  ])("resumoDaColecao_%iDe%s_%s", (quantas, raridade, esperado) => {
    // Act
    const resumo = resumoDaColecao(quantas, raridade);

    // Assert
    expect(resumo).toBe(esperado);
  });
});

describe("a raridade no endereço", () => {
  it.each<[string, Raridade | null]>([
    ["raridade=incomum", "incomum"],
    ["raridade=lendaria", "lendaria"],
    ["raridade=secreta", null],
    ["", null],
  ])("raridadeDoEndereco_%s_%s", (consulta, esperada) => {
    // Act
    const raridade = raridadeDoEndereco(new URLSearchParams(consulta));

    // Assert
    expect(raridade).toBe(esperada);
  });

  it.each<[Raridade | null, string]>([
    ["epica", "/perfil/conquistas?raridade=epica"],
    [null, "/perfil/conquistas"],
  ])("enderecoDaColecao_%s_%s", (raridade, esperado) => {
    // Act
    const endereco = enderecoDaColecao(raridade);

    // Assert
    expect(endereco).toBe(esperado);
  });
});

// O cenário "O detalhe diz qual temporada" de docs/features/ql-06-conquistas.feature.
describe("tituloDaObra", () => {
  it.each([
    ["ASerieInteira", { titulo: "Ilha de Vidro" }, "Ilha de Vidro"],
    ["UmaTemporada", { titulo: "Ilha de Vidro", temporada: 2 }, "Ilha de Vidro · Temporada 2"],
  ])("tituloDaObra_%s_%s", (_cenario, obra, esperado) => {
    // Act e Assert
    expect(tituloDaObra(obra)).toBe(esperado);
  });
});

// docs/features/ql-13-perfil.feature, fatia 7: "O resumo" e "Nenhuma deste ano".
describe("textoDoAno", () => {
  const deste = { em: "2026-06-10T15:00:00+00:00" };
  const doPassado = { em: "2025-06-10T15:00:00+00:00" };
  it.each([
    ["três de quatro", [deste, deste, deste, doPassado], "3 delas em 2026"],
    ["uma de duas", [deste, doPassado], "1 delas em 2026"],
    ["a única", [deste], "em 2026"],
    ["nenhuma", [doPassado, doPassado], null],
    // 02h de 1º de janeiro em UTC ainda é 31 de dezembro em São Paulo, e 03h já é o ano novo.
    ["a última hora do ano passado", [{ em: "2026-01-01T02:59:59+00:00" }, doPassado], null],
    ["a primeira hora deste ano", [{ em: "2026-01-01T03:00:00+00:00" }, doPassado], "1 delas em 2026"],
  ])("textoDoAno_%s", (_, descobertas, esperado) => {
    // Act + Assert
    expect(textoDoAno(descobertas, RELOGIO)).toBe(esperado);
  });
});
