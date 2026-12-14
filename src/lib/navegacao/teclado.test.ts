import { describe, expect, it } from "vitest";
import { alturaDoTeclado } from "./teclado";

// Gherkin: "Com o teclado aberto, só o campo fica em cima dele" (S2-02, 14/12/2026). O teclado do
// celular cobre o fim da janela sem mudar o tamanho dela: o que sobra à vista é a área visível
// (window.visualViewport). Uma diferença pequena é a barra de endereço do navegador, e não o teclado.
describe("alturaDoTeclado", () => {
  it("alturaDoTeclado_TudoAVista_Zero", () => {
    // Arrange: uma janela de 800 px, toda à vista
    const janela = 800;

    // Act
    const altura = alturaDoTeclado(janela, 800, 0);

    // Assert
    expect(altura).toBe(0);
  });

  it("alturaDoTeclado_TecladoCobre300px_300", () => {
    // Arrange: só os 500 px de cima ficam à vista
    const janela = 800;

    // Act
    const altura = alturaDoTeclado(janela, 500, 0);

    // Assert
    expect(altura).toBe(300);
  });

  it("alturaDoTeclado_PaginaRoladaDentroDaAreaVisivel_DescontaORolado", () => {
    // Arrange: o iPhone rola a área visível para mostrar o campo; o teclado continua cobrindo 300 px
    const janela = 800;

    // Act
    const altura = alturaDoTeclado(janela, 500, 40);

    // Assert
    expect(altura).toBe(260);
  });

  // Valores-limite: a partir de 150 px cobertos é o teclado; menos que isso, a barra de endereço.
  it.each([
    [149, 0],
    [150, 150],
    [151, 151],
  ])("alturaDoTeclado_Cobre%ipx_%i", (coberto, esperado) => {
    // Act
    const altura = alturaDoTeclado(800, 800 - coberto, 0);

    // Assert
    expect(altura).toBe(esperado);
  });
});
