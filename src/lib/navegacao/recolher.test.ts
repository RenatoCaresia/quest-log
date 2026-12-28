import { describe, expect, it } from "vitest";
import { CAMINHO_DE_RECOLHER, recolherComARolagem, seguirComMola, terminarDeRecolher, type Mola } from "./recolher";

const METADE = CAMINHO_DE_RECOLHER / 2;

describe("recolherComARolagem", () => {
  it.each([
    ["DescerMetadeDoCaminho", 0, METADE, 500, 0.5],
    ["DescerUmPxAMenosQueOCaminho", 0, CAMINHO_DE_RECOLHER - 1, 500, 71 / 72],
    ["DescerOCaminhoTodo", 0, CAMINHO_DE_RECOLHER, 500, 1],
    ["DescerUmPxAMais", 0, CAMINHO_DE_RECOLHER + 1, 500, 1],
    ["SubirMetadeDoCaminho", 1, -METADE, 500, 0.5],
    ["SubirOCaminhoTodo", 1, -CAMINHO_DE_RECOLHER, 500, 0],
    ["SubirUmPxAMais", 1, -CAMINHO_DE_RECOLHER - 1, 500, 0],
    // Perto do topo, a posição manda mais que o quanto subiu.
    ["SubirAteAMetadeDoCaminhoDoTopo", 1, -10, METADE, 0.5],
    ["ChegarAoTopo", 1, -10, 0, 0],
    // Descendo, a posição não segura: a barra que já está menor não cresce.
    ["DescerPertoDoTopoJaMenor", 1, 1, 40, 1],
  ])("recolherComARolagem_%s", (_, recolhida, deslocou, posicao, esperado) => {
    expect(recolherComARolagem(recolhida, deslocou, posicao)).toBeCloseTo(esperado, 10);
  });
});

describe("terminarDeRecolher", () => {
  it.each([
    [0, 0],
    [0.49, 0],
    [0.5, 1],
    [0.51, 1],
    [1, 1],
  ])("terminarDeRecolher_%f_Termina%i", (recolhida, esperado) => {
    expect(terminarDeRecolher(recolhida)).toBe(esperado);
  });
});

describe("seguirComMola", () => {
  function caminhar(mola: Mola, destino: number, quadros: number, segundos = 1 / 60) {
    return Array.from({ length: quadros }, () => (mola = seguirComMola(mola, destino, segundos)));
  }

  it("seguirComMola_DeUmaPontaAOutra_ChegaSemPassarDoPonto", () => {
    const caminho = caminhar({ valor: 0, velocidade: 0 }, 1, 30);

    expect(caminho.at(-1)).toEqual({ valor: 1, velocidade: 0 });
    expect(Math.max(...caminho.map(({ valor }) => valor))).toBe(1);
  });

  it("seguirComMola_DestinoMudaNoMeio_ContinuaDaVelocidadeEmQueEstava", () => {
    // Arrange
    const noMeio = caminhar({ valor: 0, velocidade: 0 }, 1, 4).at(-1)!;

    // Act
    const depois = seguirComMola(noMeio, 0, 1 / 1000);

    // Assert
    expect(depois.valor).toBeGreaterThan(noMeio.valor);
    expect(depois.velocidade).toBeCloseTo(noMeio.velocidade, 0);
  });

  it("seguirComMola_TelaDe60OuDe120Hz_MesmoLugarNoMesmoTempo", () => {
    const em60 = caminhar({ valor: 0, velocidade: 0 }, 1, 6).at(-1)!;
    const em120 = caminhar({ valor: 0, velocidade: 0 }, 1, 12, 1 / 120).at(-1)!;

    expect(em120.valor).toBeCloseTo(em60.valor, 10);
  });
});
