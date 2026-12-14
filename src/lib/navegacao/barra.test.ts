import { describe, expect, it } from "vitest";
import { ALTURA_DO_CAMPO, campoAbreAoSoltar, campoArrastado, FITAS, fitaEmbaixoDoDedo, teclaTravada, telaDaRota, virouArrasto } from "./barra";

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

// Desde 14/12/2026, a barra do celular tem quatro fitas: Início, Backlog, Quests e Perfil.
describe("fitaEmbaixoDoDedo", () => {
  it("fitaEmbaixoDoDedo_ComecoDaBarra_FitaDoInicio", () => {
    // Arrange: uma barra de 364 px, com 91 px para cada fita
    const x = 0;
    const largura = 364;

    // Act
    const fita = fitaEmbaixoDoDedo(x, largura);

    // Assert
    expect(FITAS[fita]).toBe("inicio");
  });

  it("fitaEmbaixoDoDedo_ComecoDaTerceiraFita_FitaDeQuests", () => {
    // Arrange: 182 px é exatamente onde a terceira fita começa, e a Busca não é mais uma fita
    const x = 182;
    const largura = 364;

    // Act
    const fita = fitaEmbaixoDoDedo(x, largura);

    // Assert
    expect(FITAS[fita]).toBe("quests");
  });

  // Valores-limite na divisa entre a primeira e a segunda fita (91 px numa barra de 364 px)
  // e no fim da barra.
  it.each([
    [90.9, "inicio"],
    [91, "backlog"],
    [91.1, "backlog"],
    [363.9, "perfil"],
  ])("fitaEmbaixoDoDedo_Em%spx_%s", (x, esperada) => {
    // Act
    const fita = fitaEmbaixoDoDedo(x, 364);

    // Assert
    expect(FITAS[fita]).toBe(esperada);
  });

  it("fitaEmbaixoDoDedo_DedoAlemDoFim_FitaDoPerfil", () => {
    // Arrange: o dedo pode sair da barra pela direita enquanto arrasta
    const x = 380;
    const largura = 364;

    // Act
    const fita = fitaEmbaixoDoDedo(x, largura);

    // Assert
    expect(FITAS[fita]).toBe("perfil");
  });

  it("fitaEmbaixoDoDedo_DedoAntesDoComeco_FitaDoInicio", () => {
    // Arrange: o dedo pode sair da barra pela esquerda enquanto arrasta
    const x = -12;
    const largura = 364;

    // Act
    const fita = fitaEmbaixoDoDedo(x, largura);

    // Assert
    expect(FITAS[fita]).toBe("inicio");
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

// Gherkin: "Arrastar a linha para cima", "Arrastar a linha para baixo" e "Soltar a linha no meio
// do caminho" (14/12/2026). O campo tem ALTURA_DO_CAMPO px quando está todo à vista.
describe("campoArrastado", () => {
  // Para cima, o campo aparece junto com o dedo; para baixo, ele se esconde; nunca passa dos
  // limites, mesmo com o dedo indo além.
  it.each([
    [0, 20, 20],
    [0, -10, 0],
    [0, 100, ALTURA_DO_CAMPO],
    [ALTURA_DO_CAMPO, -20, ALTURA_DO_CAMPO - 20],
    [ALTURA_DO_CAMPO, 10, ALTURA_DO_CAMPO],
    [ALTURA_DO_CAMPO, -100, 0],
  ])("campoArrastado_ComecouCom%ipxEMoveu%ipxParaCima_%ipxAVista", (comeco, paraCima, esperado) => {
    // Act
    const aVista = campoArrastado(comeco, paraCima);

    // Assert
    expect(aVista).toBe(esperado);
  });
});

describe("campoAbreAoSoltar", () => {
  // Valores-limite na metade do campo: um abaixo fecha, a metade exata e um acima abrem.
  it.each([
    [0, false],
    [ALTURA_DO_CAMPO / 2 - 1, false],
    [ALTURA_DO_CAMPO / 2, true],
    [ALTURA_DO_CAMPO / 2 + 1, true],
    [ALTURA_DO_CAMPO, true],
  ])("campoAbreAoSoltar_Com%ipxAVista_%s", (aVista, esperado) => {
    // Act
    const abre = campoAbreAoSoltar(aVista);

    // Assert
    expect(abre).toBe(esperado);
  });
});
