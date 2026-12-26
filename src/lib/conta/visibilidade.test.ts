import { describe, expect, it } from "vitest";
import type { CartaoNaTela } from "./imagens";
import { cartaoPublico, quemVeOQue, type AtividadeVisivel } from "./visibilidade";

// Regra "sei quem vê o quê" em docs/features/ql-12-minha-conta.feature.
const TUDO: AtividadeVisivel = { amigos: true, obras: true, notas: true, quests: true, conquistas: true, favoritos: true };
const DADOS = { publicadas: 2, temUsuario: false, atividade: TUDO, temConquistas: true };
const FOTO = { caminho: "conta/avatar/1.jpg", x: 0.5, y: 0.5, zoom: 1, url: "https://exemplo.invalid/foto" };
const CARTAO: CartaoNaTela = {
  nome: "Ana", usuario: "ana", biografia: "Livros e jogos.", avatar: "imagem", fundo: "imagem", moldura: "simples", titulo: null,
  imagemDoAvatar: FOTO, imagemDoFundo: FOTO,
};

describe("cartaoPublico", () => {
  it("cartaoPublico_ComFotos_NenhumaFotoVai", () => {
    expect(cartaoPublico(CARTAO)).toEqual({ ...CARTAO, avatar: null, fundo: "fita", imagemDoAvatar: null, imagemDoFundo: null });
  });

  it.each([
    [{ nome: null }, "ana"],
    [{ nome: null, usuario: null }, "Pessoa do Quest Log"],
  ])("cartaoPublico_%o_ONomeQueOVisitanteLe", (partes, nome) => {
    expect(cartaoPublico({ ...CARTAO, ...partes }).nome).toBe(nome);
  });
});

describe("quemVeOQue", () => {
  it("quemVeOQue_NadaPublicado_DizQueNadaEstaAberto", () => {
    expect(quemVeOQue({ ...DADOS, publicadas: 0 }).todos).toEqual([
      "Nada ainda. Quando você publicar uma avaliação ou um comentário, eles e o seu cartão ficam abertos.",
    ]);
  });

  it.each([2, null])("quemVeOQue_%s Publicadas_OCartaoEstaAberto", (publicadas) => {
    expect(quemVeOQue({ ...DADOS, publicadas }).todos[0]).toBe("As avaliações e os comentários que você publicou, e o seu cartão.");
  });

  it("quemVeOQue_ComUsuario_AvisaDaBuscaDeAmigos", () => {
    expect(quemVeOQue({ ...DADOS, temUsuario: true }).todos).toContain("Quem tem conta também acha você na busca de amigos e vê o seu nome, o @ e o avatar.");
  });

  it.each([
    [TUDO, true, "O seu cartão e a sua atividade: obras iniciadas e concluídas, notas, quests, conquistas, níveis e favoritos."],
    [TUDO, false, "O seu cartão e a sua atividade: obras iniciadas e concluídas, notas, quests, níveis e favoritos."],
    [{ ...TUDO, notas: false, quests: false, conquistas: false, favoritos: false }, true, "O seu cartão e a sua atividade: obras iniciadas e concluídas."],
    [{ ...TUDO, amigos: false }, true, "Só o seu cartão. A sua atividade está escondida."],
    [null, true, "O seu cartão e o que você deixou em Privacidade."],
  ])("quemVeOQue_%o_OQueOsAmigosVeem", (atividade, temConquistas, frase) => {
    expect(quemVeOQue({ ...DADOS, atividade, temConquistas }).amigos).toEqual([frase]);
  });

  it.each([
    ["todos", { todos: 2, amigos: 1, eu: 1 }],
    ["amigos", { todos: 1, amigos: 2, eu: 1 }],
    ["eu", { todos: 1, amigos: 1, eu: 2 }],
    [null, { todos: 1, amigos: 1, eu: 2 }],
    [undefined, { todos: 1, amigos: 1, eu: 1 }],
  ] as const)("quemVeOQue_Foto %s_NumLugarSo", (foto, linhas) => {
    const { todos, amigos, eu } = quemVeOQue({ ...DADOS, foto });
    expect({ todos: todos.length, amigos: amigos.length, eu: eu.length }).toEqual(linhas);
  });
});
