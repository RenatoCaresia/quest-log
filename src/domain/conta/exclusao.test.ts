import { describe, expect, it } from "vitest";
import { confirmouAExclusao, oQueSePerde } from "./exclusao";

// Regras em docs/features/ql-12-minha-conta.feature.

describe("confirmouAExclusao", () => {
  it.each([
    ["vazio", "", false],
    ["faltando uma letra", "EXCLUI", false],
    ["a palavra", "EXCLUIR", true],
    ["em minúsculas", "excluir", true],
    ["com espaço nas pontas, que o teclado do celular põe sozinho", " Excluir ", true],
    ["com algo a mais", "EXCLUIR !", false],
  ])("confirmouAExclusao_%s", (_caso, texto, esperado) => {
    // Act
    const resultado = confirmouAExclusao(texto);

    // Assert
    expect(resultado).toBe(esperado);
  });
});

describe("oQueSePerde", () => {
  const tudo = { titulos: 48, xp: 71_500, conquistas: 2 };
  const DO_BACKLOG = "com o status, a nota e o progresso de cada um";
  const ACESSO = "o seu e-mail e a sua senha";

  it("oQueSePerde_ContaCheia_DizUmaLinhaParaCadaCoisa", () => {
    // Act
    const linhas = oQueSePerde(tudo);

    // Assert
    expect(linhas).toEqual([
      `48 títulos do seu backlog, ${DO_BACKLOG}`,
      "as suas side quests e metas",
      "as suas conquistas",
      "71.500 XP e o seu nível",
      ACESSO,
    ]);
  });

  it.each<[string, Partial<typeof tudo>, string]>([
    ["UmTitulo", { titulos: 1 }, "1 título do seu backlog, com o status, a nota e o progresso"],
    ["MilTitulos", { titulos: 1_234 }, `1.234 títulos do seu backlog, ${DO_BACKLOG}`],
  ])("oQueSePerde_%s_ContaOsTitulos", (_caso, muda, linha) => {
    // Act
    const [primeira] = oQueSePerde({ ...tudo, ...muda });

    // Assert
    expect(primeira).toBe(linha);
  });

  it("oQueSePerde_ContaNova_SoFalaDoQueExiste", () => {
    // Act
    const linhas = oQueSePerde({ titulos: 0, xp: 0, conquistas: 0 });

    // Assert: quem não descobriu nenhuma conquista não fica sabendo delas por aqui.
    expect(linhas).toEqual(["as suas side quests e metas", ACESSO]);
  });

  it("oQueSePerde_SemRespostaDoBanco_AvisaSemOsNumeros", () => {
    // Act
    const linhas = oQueSePerde({ titulos: null, xp: null, conquistas: null });

    // Assert: sem saber se há conquistas, o aviso também não fala nelas.
    expect(linhas).toEqual([`os títulos do seu backlog, ${DO_BACKLOG}`, "as suas side quests e metas", "o seu XP e o seu nível", ACESSO]);
  });
});
