import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVATARES } from "./avatar";
import { ITENS_A_GANHAR, itensDaParte, jaGanhouParaOPerfil, lerItem, novoNoPerfil, novosDaParte, parteDoEndereco, type Parte } from "./itens";
import { FUNDOS, MOLDURAS } from "./vestir";

// Regras em docs/regras-do-jogo.md, "Itens do Perfil", e docs/features/ql-13-perfil.feature, fatia 9.

const legendaDe = (parte: Parte, id: string, { ganhos = [] as string[], quests = 0 } = {}) =>
  itensDaParte(parte, ganhos, quests).find((item) => item.id === id)?.legenda;

describe("itensDaParte", () => {
  it.each<[Parte, string, string, string]>([
    ["avatar", "fita", "Chegue ao nível 3", "Nível 3"],
    ["moldura", "carretel", "Chegue ao nível 5", "Nível 5"],
    ["fundo", "locadora", "Chegue ao nível 8", "Nível 8"],
    ["moldura", "neon", "Chegue ao nível 10", "Nível 10"],
    ["avatar", "fantasma", "Chegue ao nível 12", "Nível 12"],
    ["fundo", "farol", "Chegue ao nível 15", "Nível 15"],
    ["fundo", "fora-do-ar", "Chegue ao nível 20", "Nível 20"],
    ["avatar", "foguete", "Chegue ao nível 20", "Nível 20"],
    ["moldura", "ouro", "Chegue ao nível 30", "Nível 30"],
    ["fundo", "sala-escura", "Complete uma meta de 12 filmes ou mais", "Meta de filmes"],
    ["titulo", "primeira-fila", "Complete uma meta de 12 filmes ou mais", "Meta de filmes"],
    ["fundo", "barras-de-cor", "Complete uma meta de 4 séries ou mais", "Meta de séries"],
    ["titulo", "so-mais-um-episodio", "Complete uma meta de 4 séries ou mais", "Meta de séries"],
    ["fundo", "luz-de-leitura", "Complete uma meta de 4 livros ou mais", "Meta de livros"],
    ["titulo", "rato-de-sebo", "Complete uma meta de 4 livros ou mais", "Meta de livros"],
    ["fundo", "fliperama", "Complete uma meta de 3 jogos ou mais", "Meta de jogos"],
    ["titulo", "ultima-ficha", "Complete uma meta de 3 jogos ou mais", "Meta de jogos"],
    ["moldura", "pelicula", "Complete uma quest", "Primeira quest"],
    ["avatar", "projetor", "Complete 10 quests · 4 de 10", "10 quests"],
  ])("itensDaParte_%s %s_DizOQueFaltaEDeOndeVeio", (parte, id, falta, origem) => {
    // Act
    const trancado = legendaDe(parte, id, { quests: 4 });
    const ganho = legendaDe(parte, id, { ganhos: [`${parte}:${id}`], quests: 4 });

    // Assert
    expect(trancado).toBe(falta);
    expect(ganho).toBe(origem);
  });

  it.each([
    [0, "Complete 10 quests · 0 de 10"],
    [9, "Complete 10 quests · 9 de 10"],
  ])("itensDaParte_Com%iQuests_ContaAsQueJaForam", (quests, esperado) => {
    // Act
    const legenda = legendaDe("avatar", "projetor", { quests });

    // Assert
    expect(legenda).toBe(esperado);
  });

  it("itensDaParte_ComUmGanhoNoMeio_OsGanhosVemAntesDosTrancados", () => {
    // Act
    const itens = itensDaParte("fundo", ["fundo:farol", "fundo:fliperama"], 0);

    // Assert
    expect(itens.map(({ id, ganho }) => [id, ganho])).toEqual([
      ["farol", true],
      ["fliperama", true],
      ["locadora", false],
      ["fora-do-ar", false],
      ["sala-escura", false],
      ["barras-de-cor", false],
      ["luz-de-leitura", false],
    ]);
  });

  it("itensDaParte_OMesmoNomeEmOutraParte_NaoConta", () => {
    // Act: "fita" também é um fundo livre.
    const itens = itensDaParte("avatar", ["fundo:fita"], 0);

    // Assert
    expect(itens.find((item) => item.id === "fita")?.ganho).toBe(false);
  });
});

describe("ITENS_A_GANHAR", () => {
  it("ITENS_A_GANHAR_Sao19SemRepetir", () => {
    // Act
    const chaves = new Set(ITENS_A_GANHAR.map(({ parte, id }) => `${parte}:${id}`));

    // Assert
    expect(ITENS_A_GANHAR).toHaveLength(19);
    expect(chaves.size).toBe(19);
  });

  const migration = readFileSync("supabase/migrations/20261223150000_itens_do_perfil.sql", "utf8");

  it("ITENS_A_GANHAR_TemAsMesmasCondicoesDoBanco", () => {
    // Arrange
    const condicoes = migration.slice(migration.indexOf("function public.condicoes_dos_itens()"), migration.indexOf("function public.quests_completadas_de"));

    // Act
    const doBanco = [...condicoes.matchAll(/\('(\w+):([\w-]+)', ([^)]*)\)/g)].map(([, parte, id, resto]) => {
      const [nivel, midia, minimo, quests] = resto.split(",").map((valor) => valor.replace(/::\w+/, "").trim().replaceAll("'", ""));
      return { parte, id, condicao: nivel !== "null" ? { como: "nivel", nivel: Number(nivel) } : midia !== "null" ? { como: "meta", midia, minimo: Number(minimo) } : { como: "quests", quantas: Number(quests) } };
    });

    // Assert
    expect(doBanco).toEqual(ITENS_A_GANHAR.map(({ parte, id, condicao }) => ({ parte, id, condicao })));
  });

  it.each<[Parte, readonly string[]]>([
    ["avatar", [...AVATARES, "imagem"]],
    ["fundo", [...FUNDOS, "imagem"]],
    ["moldura", MOLDURAS],
    ["titulo", []],
  ])("ITENS_A_GANHAR_%s_OBancoAceitaOsLivresEOsQueSeGanham", (parte, livres) => {
    // Act
    const doBanco = new RegExp(`check \\(${parte} in \\(([^)]*)\\)`).exec(migration)![1].split(",").map((item) => item.trim().replaceAll("'", ""));

    // Assert
    const aGanhar = ITENS_A_GANHAR.filter((item) => item.parte === parte).map((item) => item.id);
    expect(doBanco.sort()).toEqual([...livres, ...aGanhar].sort());
  });
});

describe("lerItem", () => {
  it.each([
    ["um fundo", "fundo:locadora", { parte: "fundo", nome: "Locadora" }],
    ["um título", "titulo:rato-de-sebo", { parte: "titulo", nome: "Rato de Sebo" }],
    ["um que não existe", "fundo:castelo", null],
  ])("lerItem_%s", (_caso, chave, esperado) => {
    // Act
    const item = lerItem(chave);

    // Assert
    expect(item).toEqual(esperado);
  });
});

describe("os avisos dos itens (fatia 10)", () => {
  it.each([
    ["umFundo", ["fundo:locadora"], "fundo Locadora", "fundo"],
    ["umAvatar", ["avatar:fita"], "avatar Fita", "avatar"],
    ["umaMoldura", ["moldura:pelicula"], "moldura Película", "moldura"],
    ["umTitulo", ["titulo:rato-de-sebo"], 'título "Rato de Sebo"', "titulo"],
    ["dois_NaOrdemDaLista", ["titulo:primeira-fila", "fundo:sala-escura"], 'fundo Sala escura e título "Primeira Fila"', "fundo"],
    ["tres", ["moldura:pelicula", "fundo:fora-do-ar", "avatar:foguete"], "fundo Fora do ar, avatar Foguete e moldura Película", "fundo"],
    ["umQueNaoExisteMais_FicaDeFora", ["fundo:antigo", "avatar:fita"], "avatar Fita", "avatar"],
  ])("novoNoPerfil_%s_DizOsNomesEAbreNaParteDoPrimeiro", (_caso, chaves, nomes, parte) => {
    // Act
    const aviso = novoNoPerfil(chaves);
    // Assert
    expect(aviso).toEqual({ texto: `Novo no seu perfil: ${nomes}`, href: `/perfil?editar=${parte}` });
  });

  it.each([["nenhum", []], ["soUmQueNaoExiste", ["fundo:antigo"]]])("novoNoPerfil_%s_SemAviso", (_caso, chaves) => {
    // Act + Assert
    expect(novoNoPerfil(chaves)).toBeNull();
  });

  it.each([
    [["avatar:fita"], "Você já ganhou 1 item para o seu perfil", "avatar"],
    [["moldura:pelicula", "fundo:locadora", "avatar:fita", "moldura:carretel"], "Você já ganhou 4 itens para o seu perfil", "avatar"],
  ])("jaGanhouParaOPerfil_%j_DizQuantos", (chaves, texto, parte) => {
    // Act + Assert
    expect(jaGanhouParaOPerfil(chaves)).toEqual({ texto, href: `/perfil?editar=${parte}` });
  });

  it("jaGanhouParaOPerfil_Nenhum_SemAviso", () => {
    // Act + Assert
    expect(jaGanhouParaOPerfil([])).toBeNull();
  });

  it.each([
    ["fundo", "fundo"], ["avatar", "avatar"], ["moldura", "moldura"], ["titulo", "titulo"],
    ["", null], ["sobre", null], [null, null], [undefined, null], ["fundo:locadora", null],
  ])("parteDoEndereco_%s_%s", (valor, parte) => {
    // Act + Assert
    expect(parteDoEndereco(valor)).toBe(parte);
  });

  it("novosDaParte_VariasPartes_SoOsDela", () => {
    // Act + Assert
    expect(novosDaParte("fundo", ["avatar:fita", "fundo:locadora", "titulo:rato-de-sebo", "fundo:farol"])).toEqual(["fundo:locadora", "fundo:farol"]);
  });
});
