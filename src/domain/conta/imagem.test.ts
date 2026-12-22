import { describe, expect, it } from "vitest";
import { caminhoDaImagem, conferirArquivo, ehCaminhoDaConta, imagensParaApagar, medidasDaCopia, moverImagem, mudarZoom } from "./imagem";

// Regras em docs/features/ql-13-perfil.feature, fatia 3: "posso usar uma imagem minha no avatar e no fundo".

const MB = 1024 * 1024;

describe("conferirArquivo", () => {
  it.each([
    ["um JPG de 5 MB exatos", "image/jpeg", 5 * MB, null],
    ["um PNG de 5 MB exatos", "image/png", 5 * MB, null],
    ["um WebP de 5 MB exatos", "image/webp", 5 * MB, null],
    ["um JPG pequeno", "image/jpeg", 1, null],
    ["um JPG com um byte a mais que 5 MB", "image/jpeg", 5 * MB + 1, "grande"],
    ["um PDF", "application/pdf", 1 * MB, "tipo"],
    ["um GIF", "image/gif", 1 * MB, "tipo"],
    ["um arquivo sem tipo", "", 1 * MB, "tipo"],
    ["um PDF grande: o tipo vem antes", "application/pdf", 6 * MB, "tipo"],
  ])("conferirArquivo_%s", (_caso, tipo, tamanho, esperado) => {
    // Act
    const problema = conferirArquivo({ tipo, tamanho });

    // Assert
    expect(problema).toBe(esperado);
  });
});

describe("moverImagem", () => {
  it.each([
    ["para a direita e para baixo", 50, 50, 10, -5, 60, 45],
    ["até a borda da direita", 95, 50, 5, 0, 100, 50],
    ["além da borda da direita, para nela", 95, 50, 6, 0, 100, 50],
    ["além da borda de cima, para nela", 50, 2, 0, -3, 50, 0],
    ["até a borda da esquerda", 1, 50, -1, 0, 0, 50],
    ["além da borda da esquerda, para nela", 1, 50, -2, 0, 0, 50],
    ["além da borda de baixo, para nela", 50, 99, 0, 2, 50, 100],
  ])("moverImagem_%s", (_caso, x, y, dx, dy, xEsperado, yEsperado) => {
    // Arrange
    const enquadramento = { x, y, zoom: 1.5 };

    // Act
    const movido = moverImagem(enquadramento, dx, dy);

    // Assert
    expect(movido).toEqual({ x: xEsperado, y: yEsperado, zoom: 1.5 });
  });
});

describe("mudarZoom", () => {
  it.each([
    ["o meio", 2, 2],
    ["o menor, a imagem inteira", 1, 1],
    ["abaixo do menor, fica no menor", 0.95, 1],
    ["o maior", 3, 3],
    ["acima do maior, fica no maior", 3.05, 3],
  ])("mudarZoom_%s", (_caso, zoom, esperado) => {
    // Arrange
    const enquadramento = { x: 30, y: 70, zoom: 1.5 };

    // Act
    const mudado = mudarZoom(enquadramento, zoom);

    // Assert
    expect(mudado).toEqual({ x: 30, y: 70, zoom: esperado });
  });
});

describe("medidasDaCopia", () => {
  it.each([
    ["avatar deitado", "avatar", 4000, 3000, 512, 384],
    ["avatar em pé", "avatar", 3000, 4000, 384, 512],
    ["avatar com 512 exatos", "avatar", 512, 300, 512, 300],
    ["avatar com 513", "avatar", 513, 100, 512, 100],
    ["avatar com 511, não aumenta", "avatar", 511, 200, 511, 200],
    ["fundo largo", "fundo", 3200, 1800, 1600, 900],
    ["fundo com 1600 exatos", "fundo", 1600, 1600, 1600, 1600],
    ["fundo com 1601", "fundo", 1601, 1601, 1600, 1600],
    ["fundo pequeno, não aumenta", "fundo", 800, 450, 800, 450],
  ] as const)("medidasDaCopia_%s", (_caso, lugar, largura, altura, larguraEsperada, alturaEsperada) => {
    // Act
    const copia = medidasDaCopia({ largura, altura }, lugar);

    // Assert
    expect(copia).toEqual({ largura: larguraEsperada, altura: alturaEsperada });
  });
});

const ANA = "0b6a1f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
const BRUNO = "9f8e7d6c-5b4a-4321-9fed-cba987654321";
const NOME = "3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f";

describe("caminhoDaImagem", () => {
  it.each([
    ["o avatar", "avatar", `${ANA}/avatar-${NOME}.jpg`],
    ["o fundo", "fundo", `${ANA}/fundo-${NOME}.jpg`],
  ] as const)("caminhoDaImagem_%s_NaPastaDaConta", (_caso, lugar, esperado) => {
    // Act
    const caminho = caminhoDaImagem(ANA, lugar, NOME);

    // Assert
    expect(caminho).toBe(esperado);
  });
});

describe("ehCaminhoDaConta", () => {
  it.each([
    ["o avatar da Ana", `${ANA}/avatar-${NOME}.jpg`, "avatar", true],
    ["o fundo da Ana no lugar do avatar", `${ANA}/fundo-${NOME}.jpg`, "avatar", false],
    ["o avatar do Bruno", `${BRUNO}/avatar-${NOME}.jpg`, "avatar", false],
    ["fora da pasta", `avatar-${NOME}.jpg`, "avatar", false],
    ["numa pasta dentro da da Ana", `${ANA}/outra/avatar-${NOME}.jpg`, "avatar", false],
    ["subindo de pasta", `${ANA}/../${BRUNO}/avatar-${NOME}.jpg`, "avatar", false],
    ["com outro formato", `${ANA}/avatar-${NOME}.png`, "avatar", false],
    ["com um nome qualquer", `${ANA}/avatar-gato.jpg`, "avatar", false],
    ["com algo depois do nome", `${ANA}/avatar-${NOME}.jpg?x=1`, "avatar", false],
    ["com uma pasta depois do nome", `${ANA}/avatar-${NOME}.jpg/mais`, "avatar", false],
    ["só a pasta da Ana", ANA, "avatar", false],
    ["vazio", "", "avatar", false],
  ] as const)("ehCaminhoDaConta_%s", (_caso, caminho, lugar, esperado) => {
    // Act
    const daConta = ehCaminhoDaConta(caminho, ANA, lugar);

    // Assert
    expect(daConta).toBe(esperado);
  });
});

describe("imagensParaApagar", () => {
  const imagem = (caminho: string) => ({ caminho, x: 50, y: 50, zoom: 1 });
  const AVATAR = imagem(`${ANA}/avatar-${NOME}.jpg`);
  const OUTRO_AVATAR = imagem(`${ANA}/avatar-${BRUNO}.jpg`);
  const FUNDO = imagem(`${ANA}/fundo-${NOME}.jpg`);
  const OUTRO_FUNDO = imagem(`${ANA}/fundo-${BRUNO}.jpg`);

  it.each([
    ["sem imagem antes nem depois", null, null, null, null, []],
    ["a primeira imagem", null, null, AVATAR, null, []],
    ["as duas primeiras de uma vez", null, null, AVATAR, FUNDO, []],
    ["o primeiro fundo, trocando o avatar", AVATAR, null, OUTRO_AVATAR, FUNDO, [AVATAR.caminho]],
    ["a mesma imagem, com outro enquadramento", AVATAR, FUNDO, { ...AVATAR, zoom: 2 }, FUNDO, []],
    ["trocar o fundo", AVATAR, FUNDO, AVATAR, OUTRO_FUNDO, [FUNDO.caminho]],
    ["apagar o avatar", AVATAR, FUNDO, null, FUNDO, [AVATAR.caminho]],
    ["trocar as duas", AVATAR, FUNDO, OUTRO_AVATAR, OUTRO_FUNDO, [AVATAR.caminho, FUNDO.caminho]],
    ["apagar as duas", AVATAR, FUNDO, null, null, [AVATAR.caminho, FUNDO.caminho]],
  ])("imagensParaApagar_%s", (_caso, avatarAntes, fundoAntes, avatarDepois, fundoDepois, esperado) => {
    // Arrange
    const antes = { imagemDoAvatar: avatarAntes, imagemDoFundo: fundoAntes };
    const depois = { imagemDoAvatar: avatarDepois, imagemDoFundo: fundoDepois };

    // Act
    const caminhos = imagensParaApagar(antes, depois);

    // Assert
    expect(caminhos).toEqual(esperado);
  });
});
