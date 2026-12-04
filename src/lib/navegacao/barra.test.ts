import { describe, expect, it } from "vitest";
import { fitaEmbaixoDoDedo, teclaTravada, telaDaRota, virouArrasto } from "./barra";

describe("telaDaRota", () => {
  it("telaDaRota_Inicio_FitaDoInicio", () => {
    // Arrange
    const caminho = "/inicio";

    // Act
    const tela = telaDaRota(caminho);

    // Assert
    expect(tela).toBe("inicio");
  });

  it("telaDaRota_Backlog_FitaDoBacklog", () => {
    // Arrange
    const caminho = "/backlog";

    // Act
    const tela = telaDaRota(caminho);

    // Assert
    expect(tela).toBe("backlog");
  });

  it("telaDaRota_PaginaDentroDoBacklog_FitaDoBacklog", () => {
    // Arrange: Gherkin, "uma página dentro do Backlog" mantém a fita do Backlog
    const caminho = "/backlog/duna";

    // Act
    const tela = telaDaRota(caminho);

    // Assert
    expect(tela).toBe("backlog");
  });

  // Tabela de decisão do Esquema "Fita inserida em cada tela", com os limites do endereço:
  // a barra no fim ("/backlog/") ainda é o Backlog, e "/backlogs" é outra página.
  it.each([
    ["/inicio", "inicio"],
    ["/backlog", "backlog"],
    ["/busca", "busca"],
    ["/quests", "quests"],
    ["/perfil", "perfil"],
    ["/backlog/", "backlog"],
    ["/backlogs", null],
    ["/", null],
    ["/entrar", null],
  ])("telaDaRota_%s_%s", (caminho, esperado) => {
    // Act
    const tela = telaDaRota(caminho);

    // Assert
    expect(tela).toBe(esperado);
  });
});

describe("fitaEmbaixoDoDedo", () => {
  it("fitaEmbaixoDoDedo_ComecoDaBarra_PrimeiraFita", () => {
    // Arrange: uma barra de 365 px, com 73 px para cada fita
    const x = 0;
    const largura = 365;

    // Act
    const fita = fitaEmbaixoDoDedo(x, largura);

    // Assert
    expect(fita).toBe(0);
  });

  it("fitaEmbaixoDoDedo_ComecoDaSegundaFita_SegundaFita", () => {
    // Arrange: 73 px é exatamente onde a segunda fita começa
    const x = 73;
    const largura = 365;

    // Act
    const fita = fitaEmbaixoDoDedo(x, largura);

    // Assert
    expect(fita).toBe(1);
  });

  // Valores-limite na divisa entre a primeira e a segunda fita (73 px numa barra de 365 px)
  // e no fim da barra.
  it.each([
    [72.9, 0],
    [73, 1],
    [73.1, 1],
    [364.9, 4],
  ])("fitaEmbaixoDoDedo_Em%spx_Fita%i", (x, esperada) => {
    // Act
    const fita = fitaEmbaixoDoDedo(x, 365);

    // Assert
    expect(fita).toBe(esperada);
  });

  it("fitaEmbaixoDoDedo_DedoAlemDoFim_UltimaFita", () => {
    // Arrange: o dedo pode sair da barra pela direita enquanto arrasta
    const x = 380;
    const largura = 365;

    // Act
    const fita = fitaEmbaixoDoDedo(x, largura);

    // Assert
    expect(fita).toBe(4);
  });

  it("fitaEmbaixoDoDedo_DedoAntesDoComeco_PrimeiraFita", () => {
    // Arrange: o dedo pode sair da barra pela esquerda enquanto arrasta
    const x = -12;
    const largura = 365;

    // Act
    const fita = fitaEmbaixoDoDedo(x, largura);

    // Assert
    expect(fita).toBe(0);
  });
});

describe("virouArrasto", () => {
  it("virouArrasto_Moveu8px_Arrasta", () => {
    // Arrange: 8 px é o limite decidido (o mesmo do protótipo)
    const deslocamento = 8;

    // Act
    const arrasto = virouArrasto(deslocamento);

    // Assert
    expect(arrasto).toBe(true);
  });

  it("virouArrasto_Moveu7px_ContinuaToque", () => {
    // Arrange: um abaixo do limite
    const deslocamento = 7;

    // Act
    const arrasto = virouArrasto(deslocamento);

    // Assert
    expect(arrasto).toBe(false);
  });

  it("virouArrasto_Moveu8pxParaAEsquerda_Arrasta", () => {
    // Arrange: para a esquerda o deslocamento é negativo
    const deslocamento = -8;

    // Act
    const arrasto = virouArrasto(deslocamento);

    // Assert
    expect(arrasto).toBe(true);
  });

  // Valores-limite para os dois lados: um abaixo (7), o limite (8) e um acima (9).
  it.each([
    [0, false],
    [7, false],
    [8, true],
    [9, true],
    [-7, false],
    [-8, true],
    [-9, true],
  ])("virouArrasto_Moveu%ipx_%s", (deslocamento, esperado) => {
    // Act
    const arrasto = virouArrasto(deslocamento);

    // Assert
    expect(arrasto).toBe(esperado);
  });
});

// Gherkin: "O que fica apertado em cada tela" e "Apertar outra tecla" (teclas do computador).
describe("teclaTravada", () => {
  it("teclaTravada_NoInicioSemApertarNada_TravaATeclaDoInicio", () => {
    // Arrange
    const caminho = "/inicio";

    // Act
    const tecla = teclaTravada(caminho, null);

    // Assert
    expect(tecla).toBe("inicio");
  });

  it("teclaTravada_NaBusca_NenhumaTeclaTrava", () => {
    // Arrange: a Busca é o campo, e não uma tecla
    const caminho = "/busca";

    // Act
    const tecla = teclaTravada(caminho, null);

    // Assert
    expect(tecla).toBeNull();
  });

  it("teclaTravada_AcabeiDeApertarOBacklogNoInicio_TravaOBacklogNaHora", () => {
    // Arrange: soltei o clique, e o endereço ainda é o do Início enquanto o Backlog carrega
    const caminho = "/inicio";
    const apertada = { tela: "backlog", caminho: "/inicio" } as const;

    // Act
    const tecla = teclaTravada(caminho, apertada);

    // Assert
    expect(tecla).toBe("backlog");
  });

  it("teclaTravada_EnderecoMudouDepoisDoAperto_SegueOEndereco", () => {
    // Arrange: apertei o Backlog no Início, mas depois voltei para Quests pelo navegador
    const caminho = "/quests";
    const apertada = { tela: "backlog", caminho: "/inicio" } as const;

    // Act
    const tecla = teclaTravada(caminho, apertada);

    // Assert
    expect(tecla).toBe("quests");
  });

  // Tabela de decisão: o endereço aberto × a tecla apertada (e onde ela foi apertada).
  it.each([
    ["/inicio", null, "inicio"],
    ["/backlog/duna", null, "backlog"],
    ["/quests", null, "quests"],
    ["/busca", null, null],
    ["/perfil", null, null],
    ["/inicio", { tela: "inicio", caminho: "/inicio" }, "inicio"],
    ["/busca", { tela: "quests", caminho: "/busca" }, "quests"],
    ["/backlog", { tela: "backlog", caminho: "/inicio" }, "backlog"],
    ["/perfil", { tela: "backlog", caminho: "/inicio" }, null],
  ] as const)("teclaTravada_Em%sComAperto%o_%s", (caminho, apertada, esperada) => {
    // Act
    const tecla = teclaTravada(caminho, apertada);

    // Assert
    expect(tecla).toBe(esperada);
  });
});
