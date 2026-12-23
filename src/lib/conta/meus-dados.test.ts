import { describe, expect, it } from "vitest";
import { montarMeusDados, nomeDoArquivo, type DadosDoBanco } from "./meus-dados";

// Regras em docs/features/ql-12-minha-conta.feature, "dá para baixar tudo o que o app guarda de mim".

const DONO = { email: "ana@email.com", criadaEm: "2026-12-01T12:00:00Z" };
const RELOGIO = { agora: new Date("2026-12-17T15:00:00Z"), fuso: "America/Sao_Paulo" };
const VAZIO: DadosDoBanco = {
  conta: { nome: "Ana", usuario: "analima", biografia: null, avatar: "estrela", fundo: "telhados", moldura: null, titulo: null, fuso: "America/Recife", fotos: "amigos" },
  titulos: [],
  sessoes: [],
  temporadas_terminadas: [],
  progresso: [],
  xp: [],
  side_quests: [],
  metas_anuais: [],
  conquistas: [],
  conquistas_antigas: [],
  favoritos: [],
  conquistas_fixadas: [],
  itens_do_perfil: [],
};
const FAROL = {
  id_na_fonte: "tmdb-filme-990000001",
  midia: "filme",
  titulo: "Farol de Zinco",
  titulo_original: null,
  status: "concluido",
  nota: 9,
  favorito: true,
  pagina: null,
};

describe("nomeDoArquivo", () => {
  it.each([
    ["DeDia", "2026-12-17T15:00:00Z", "America/Sao_Paulo", "quest-log-meus-dados-2026-12-17.json"],
    ["PertoDaMeiaNoite_ODiaEOdaConta", "2026-12-18T02:59:00Z", "America/Sao_Paulo", "quest-log-meus-dados-2026-12-17.json"],
    ["DepoisDaMeiaNoite", "2026-12-18T03:00:00Z", "America/Sao_Paulo", "quest-log-meus-dados-2026-12-18.json"],
  ])("nomeDoArquivo_%s", (_caso, agora, fuso, esperado) => {
    // Act
    const nome = nomeDoArquivo({ agora: new Date(agora), fuso });

    // Assert
    expect(nome).toBe(esperado);
  });
});

describe("montarMeusDados", () => {
  it.each([
    ["todos", "Todo mundo"],
    ["eu", "Só eu"],
    [null, "Só eu"],
  ] as const)("montarMeusDados_QuemVeAsFotos_%s_PorEscrito", (fotos, esperado) => {
    // Act
    const arquivo = montarMeusDados(DONO, { ...VAZIO, conta: { ...VAZIO.conta, fotos } }, RELOGIO);
    // Assert
    expect(arquivo.conta).toMatchObject({ quem_ve_as_fotos: esperado });
    expect(arquivo.conta).not.toHaveProperty("fotos");
  });

  it("montarMeusDados_ContaNova_SoTemAConta", () => {
    // Act
    const arquivo = montarMeusDados(DONO, VAZIO, RELOGIO);

    // Assert
    expect(arquivo).toEqual({
      app: "Quest Log",
      gerado_em: "2026-12-17T15:00:00.000Z",
      conta: { email: "ana@email.com", criada_em: "2026-12-01T12:00:00Z", nome: "Ana", usuario: "analima", avatar: "estrela", fundo: "telhados", fuso: "America/Recife", quem_ve_as_fotos: "Só amigos" },
      xp_total: 0,
      nivel: 1,
    });
  });

  it("montarMeusDados_ComItensDoPerfil_TemONomeAParteEODia", () => {
    // Arrange
    const banco = { ...VAZIO, conta: { ...VAZIO.conta, titulo: "rato-de-sebo" }, itens_do_perfil: [{ item: "fundo:locadora", ganho_em: "2026-12-23T15:00:00Z", pelo_evento: 7, avisado_em: null, visto_em: null }] };

    // Act
    const arquivo = montarMeusDados(DONO, banco, RELOGIO);

    // Assert
    expect(arquivo.itens_do_perfil).toEqual([{ parte: "fundo", nome: "Locadora", ganho_em: "2026-12-23T15:00:00Z" }]);
    expect(arquivo.conta).toMatchObject({ titulo: "rato-de-sebo" });
  });

  // Achado em 21/12/2026: o livro que só o Google Books tem entrou no app, e o arquivo o deixava sem nome.
  it.each(["tmdb-filme-990000001", "tmdb-serie-990000001", "igdb-990000001", "ol-OL990000001W", "gb-livro_1-a"])(
    "montarMeusDados_ProgressoDe_%s_TemOTituloEOId",
    (id) => {
      // Arrange
      const banco = { ...VAZIO, titulos: [{ ...FAROL, id_na_fonte: id }], progresso: [{ id_na_fonte: id, pagina: 40 }] };

      // Act
      const arquivo = montarMeusDados(DONO, banco, RELOGIO);

      // Assert
      expect(arquivo.progresso).toEqual([{ titulo: "Farol de Zinco", id_na_fonte: id, pagina: 40 }]);
    },
  );

  it("montarMeusDados_SemNenhumaDescoberta_NaoFalaEmConquistas", () => {
    // Act
    const texto = JSON.stringify(montarMeusDados(DONO, { ...VAZIO, titulos: [FAROL] }, RELOGIO));

    // Assert: quem não descobriu nenhuma não fica sabendo delas pelo arquivo.
    expect(texto).not.toMatch(/conquista/i);
  });

  it("montarMeusDados_Titulo_TemANotaEmEstrelasESemOsCamposVazios", () => {
    // Act
    const { titulos } = montarMeusDados(DONO, { ...VAZIO, titulos: [FAROL, { ...FAROL, nota: null }] }, RELOGIO);

    // Assert
    const semNota = { id_na_fonte: "tmdb-filme-990000001", midia: "filme", titulo: "Farol de Zinco", status: "concluido", favorito: true };
    expect(titulos).toEqual([{ ...semNota, nota_em_estrelas: 4.5 }, semNota]);
  });

  it("montarMeusDados_Favoritos_NaOrdemDoPerfil", () => {
    // Arrange
    const favoritos = [
      { lugar: 1, titulo: "Farol de Zinco", midia: "filme", id_na_fonte: "tmdb-filme-990000001" },
      { lugar: 2, titulo: "Vidro", midia: "livro", id_na_fonte: "ol-OL990000004W" },
    ];

    // Act
    const dados = montarMeusDados(DONO, { ...VAZIO, favoritos }, RELOGIO);

    // Assert
    expect(dados.favoritos).toEqual(favoritos);
  });

  it("montarMeusDados_ComFixadas_VaoNaOrdem", () => {
    // Arrange: inventadas, como tudo o que é teste das conquistas
    const conquistas_fixadas = [
      { lugar: 1, nome: "Três Portas" },
      { lugar: 2, nome: "Dois Faróis" },
    ];

    // Act
    const dados = montarMeusDados(DONO, { ...VAZIO, conquistas_fixadas }, RELOGIO);

    // Assert
    expect(dados.conquistas_fixadas).toEqual(conquistas_fixadas);
  });

  it("montarMeusDados_ComAsImagensProprias_LevaAImagemEOEnquadramentoSemOCaminho", () => {
    // Arrange
    const caminho = "0b6a1f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b/avatar-3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f.jpg";
    const conta = { ...VAZIO.conta, avatar: "imagem", imagem_do_avatar: { caminho, x: 40, y: 30, zoom: 1.5 }, imagem_do_fundo: null };
    const imagens = new Map([[caminho, "data:image/jpeg;base64,AAAA"]]);

    // Act
    const dados = montarMeusDados(DONO, { ...VAZIO, conta }, RELOGIO, imagens);

    // Assert
    expect(dados.conta).toMatchObject({ avatar: "imagem", imagem_do_avatar: { x: 40, y: 30, zoom: 1.5, imagem: "data:image/jpeg;base64,AAAA" } });
    expect(dados.conta).not.toHaveProperty("imagem_do_fundo");
    expect(JSON.stringify(dados)).not.toContain(caminho);
  });

  it("montarMeusDados_UmaImagemQueNaoAbriu_DizQueFaltou", () => {
    // Arrange
    const caminho = "0b6a1f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b/fundo-3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f.jpg";
    const conta = { ...VAZIO.conta, fundo: "imagem", imagem_do_fundo: { caminho, x: 50, y: 50, zoom: 1 } };

    // Act
    const dados = montarMeusDados(DONO, { ...VAZIO, conta }, RELOGIO, new Map());

    // Assert
    expect(dados.conta).toMatchObject({ imagem_do_fundo: { x: 50, y: 50, zoom: 1, imagem: null } });
  });

  it("montarMeusDados_EventosDeUmTitulo_TrazemONomeDele", () => {
    // Act
    const arquivo = montarMeusDados(
      DONO,
      {
        ...VAZIO,
        titulos: [FAROL],
        sessoes: [{ id_na_fonte: FAROL.id_na_fonte, dia: "2026-12-10", de_novo: false }],
        // Este já saiu do backlog: fica só o id.
        progresso: [{ id_na_fonte: "ol-OL990000004W", unidade: "pagina", quantidade: 120 }],
      },
      RELOGIO,
    );

    // Assert
    expect(arquivo.sessoes).toEqual([{ titulo: "Farol de Zinco", id_na_fonte: FAROL.id_na_fonte, dia: "2026-12-10", de_novo: false }]);
    expect(arquivo.progresso).toEqual([{ id_na_fonte: "ol-OL990000004W", unidade: "pagina", quantidade: 120 }]);
  });

  it("montarMeusDados_XP_SomaONivelEEscondeOIdDaDescoberta", () => {
    // Act
    const arquivo = montarMeusDados(
      DONO,
      {
        ...VAZIO,
        titulos: [FAROL],
        xp: [
          { id_na_fonte: FAROL.id_na_fonte, motivo: "conclusao", xp: 500, criado_em: "2026-12-10T12:00:00Z" },
          { id_na_fonte: "0a0a0a0a-0000-4000-8000-00000000000a", motivo: "descoberta", xp: 500, criado_em: "2026-12-10T12:00:00Z" },
        ],
        conquistas: [{ id: "1b1b", nome: "Luz Acesa", frase: "O farol ficou aceso.", raridade: "incomum", xp: 500 }],
      },
      RELOGIO,
    );

    // Assert
    expect(arquivo).toMatchObject({ xp_total: 1000, nivel: 2 });
    expect(arquivo.xp).toEqual([
      { titulo: "Farol de Zinco", id_na_fonte: FAROL.id_na_fonte, motivo: "conclusao", xp: 500, criado_em: "2026-12-10T12:00:00Z" },
      { motivo: "descoberta", xp: 500, criado_em: "2026-12-10T12:00:00Z" },
    ]);
    expect(arquivo.conquistas).toEqual([{ nome: "Luz Acesa", frase: "O farol ficou aceso.", raridade: "incomum", xp: 500 }]);
  });
});
