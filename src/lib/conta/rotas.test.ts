import { describe, expect, it } from "vitest";
import { destinoDaRota, destinoDepoisDeEntrar } from "./rotas";

describe("destinoDaRota", () => {
  it("destinoDaRota_PaginaDoAppSemLogin_VaiParaEntrarLembrandoAPagina", () => {
    // Arrange
    const situacao = { caminho: "/backlog", logado: false };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/entrar?proximo=%2Fbacklog");
  });

  it("destinoDaRota_BuscaSemLogin_VaiParaEntrar", () => {
    // Arrange: a busca também é do app (adicionar ao backlog exige conta)
    const situacao = { caminho: "/busca", logado: false };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/entrar?proximo=%2Fbusca");
  });

  it("destinoDaRota_PrimeiroAcessoSemLogin_VaiParaEntrar", () => {
    // Arrange: o primeiro acesso (S2-01) adiciona ao backlog, então exige conta
    const situacao = { caminho: "/primeiro-acesso", logado: false };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/entrar?proximo=%2Fprimeiro-acesso");
  });

  it("destinoDaRota_ApresentacaoSemLogin_Segue", () => {
    // Arrange: a página / é pública (decisão da S1-02)
    const situacao = { caminho: "/", logado: false };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBeNull();
  });

  it("destinoDaRota_TelaDeContaComLogin_VaiParaOInicio", () => {
    // Arrange
    const situacao = { caminho: "/entrar", logado: true };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/inicio");
  });

  it("destinoDaRota_ApresentacaoComLogin_VaiParaOInicio", () => {
    // Arrange
    const situacao = { caminho: "/", logado: true };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/inicio");
  });

  // Tabela de decisão completa: cada linha é [caminho, logado, destino esperado].
  // As quatro primeiras são os Exemplos do Esquema do Cenário "Abrir uma página do app sem ter entrado".
  it.each([
    ["/inicio", false, "/entrar?proximo=%2Finicio"],
    ["/backlog", false, "/entrar?proximo=%2Fbacklog"],
    ["/quests", false, "/entrar?proximo=%2Fquests"],
    ["/perfil", false, "/entrar?proximo=%2Fperfil"],
    ["/backlog/filme-123", false, "/entrar?proximo=%2Fbacklog%2Ffilme-123"],
    ["/entrar", false, null],
    ["/criar-conta", false, null],
    ["/auth/confirmar", false, null],
    ["/inicio", true, null],
    ["/backlog", true, null],
    ["/criar-conta", true, "/inicio"],
    ["/esqueci-a-senha", true, null],
    ["/backlogs", false, null],
  ])("destinoDaRota_%s_Logado%s_Vai%s", (caminho, logado, esperado) => {
    // Arrange
    const situacao = { caminho, logado };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe(esperado);
  });
});

describe("destinoDepoisDeEntrar", () => {
  it("destinoDepoisDeEntrar_SemProximo_VaiParaOInicio", () => {
    // Arrange
    const proximo = null;

    // Act
    const destino = destinoDepoisDeEntrar(proximo);

    // Assert
    expect(destino).toBe("/inicio");
  });

  it("destinoDepoisDeEntrar_ComPaginaDoApp_VoltaParaEla", () => {
    // Arrange: a pessoa tentou abrir o Backlog sem ter entrado
    const proximo = "/backlog";

    // Act
    const destino = destinoDepoisDeEntrar(proximo);

    // Assert
    expect(destino).toBe("/backlog");
  });

  it("destinoDepoisDeEntrar_ComOutroSite_VaiParaOInicio", () => {
    // Arrange: alguém manda um link /entrar?proximo=//site-falso.com para levar
    // a pessoa, já logada, a um site que imita o Quest Log (redirecionamento aberto).
    const proximo = "//site-falso.com";

    // Act
    const destino = destinoDepoisDeEntrar(proximo);

    // Assert
    expect(destino).toBe("/inicio");
  });

  it("destinoDepoisDeEntrar_ComBarraInvertida_VaiParaOInicio", () => {
    // Arrange: os navegadores leem "/\" como "//", então isto também leva a outro site.
    const proximo = "/\\site-falso.com";

    // Act
    const destino = destinoDepoisDeEntrar(proximo);

    // Assert
    expect(destino).toBe("/inicio");
  });

  it.each([
    ["https://site-falso.com", "/inicio"],
    ["", "/inicio"],
    ["backlog", "/inicio"],
    ["/backlog/filme-123", "/backlog/filme-123"],
  ])("destinoDepoisDeEntrar_%s_Vai%s", (proximo, esperado) => {
    // Arrange: endereço completo, vazio, sem a barra do começo e subpágina
    // Act
    const destino = destinoDepoisDeEntrar(proximo);

    // Assert
    expect(destino).toBe(esperado);
  });

  it("destinoDaRota_PaginaDoItemSemLogin_VaiParaEntrar", () => {
    // Arrange: a página de um item do backlog (QL-04) também exige conta
    const situacao = { caminho: "/backlog/ol-OL893415W", logado: false };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/entrar?proximo=%2Fbacklog%2Fol-OL893415W");
  });
});
