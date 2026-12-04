import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { delay } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import jogosDune from "../../../../tests/fixtures/igdb/jogos-dune.json";
import jogosHollowKnight from "../../../../tests/fixtures/igdb/jogos-hollow-knight.json";
import jogosVazia from "../../../../tests/fixtures/igdb/jogos-vazia.json";
import tiposDeJogo from "../../../../tests/fixtures/igdb/tipos-de-jogo.json";
import { converterJogosDoIgdb, fonteDeJogosDoIgdb, TIPOS_QUE_APARECEM, type JogoDoIgdb } from "./igdb";

// O MSW responde no lugar da Twitch e do IGDB: nenhum teste chama a API real.
const TWITCH = "https://id.twitch.tv/oauth2/token";
const IGDB = "https://api.igdb.com/v4/games";
const CHAVES = { clientId: "id-de-teste", clientSecret: "segredo-de-teste" };
const servidor = setupServer();

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

/** A Twitch de mentira: entrega um token que vale pelo tempo pedido (o de verdade vale uns 60 dias). */
function twitchEntregaToken(token = "token-da-twitch", validadeEmSegundos = 5_000_000) {
  return http.post(TWITCH, () =>
    HttpResponse.json({ access_token: token, expires_in: validadeEmSegundos, token_type: "bearer" }),
  );
}

// As respostas reais estão em tests/fixtures/igdb (gravadas com npm run respostas:gravar).
describe("converterJogosDoIgdb", () => {
  it("converterJogosDoIgdb_HollowKnight_ViraUmResultadoCompleto", () => {
    // Arrange: o primeiro jogo que sobra é o Hollow Knight original, da Team Cherry
    // (o "Hollow Knight" que vinha antes dele na resposta é um mod, e sai)
    const jogos = jogosHollowKnight;

    // Act
    const [primeiro] = converterJogosDoIgdb(jogos);

    // Assert
    expect(primeiro).toEqual({
      id: "igdb-14593",
      midia: "jogo",
      titulo: "Hollow Knight",
      tituloOriginal: null,
      ano: 2017,
      autoria: "Team Cherry",
      capa: "https://images.igdb.com/igdb/image/upload/t_cover_big/cobfzp.jpg",
      nota: 4.6,
    });
  });

  it("converterJogosDoIgdb_SemEstudioSemNota_CamposVazios", () => {
    // Arrange: "Hollow World: Dark Knight", da resposta real, não tem estúdio nem nota
    const jogos = jogosHollowKnight;

    // Act
    const semEstudio = converterJogosDoIgdb(jogos).find((jogo) => jogo.id === "igdb-231055");

    // Assert
    expect(semEstudio).toMatchObject({ titulo: "Hollow World: Dark Knight", autoria: null, nota: null });
  });

  it("converterJogosDoIgdb_DuneSemData_AnoVazio", () => {
    // Arrange: um dos jogos "Dune" da resposta real não tem data de lançamento
    const jogos = jogosDune;

    // Act
    const semData = converterJogosDoIgdb(jogos).find((jogo) => jogo.id === "igdb-282716");

    // Assert
    expect(semData).toMatchObject({ titulo: "Dune", ano: null });
  });

  it("converterJogosDoIgdb_RespostaVazia_NenhumResultado", () => {
    // Arrange
    const jogos = jogosVazia;

    // Act
    const resultados = converterJogosDoIgdb(jogos);

    // Assert
    expect(resultados).toEqual([]);
  });
});

// A regra "só aparece o que dá para pôr no backlog" (QL-02, 04/12/2026). Os tipos são os do
// IGDB: 0 jogo, 1 DLC, 2 expansão, 3 pacote, 4 expansão que roda sozinha, 5 mod, 6 episódio,
// 7 temporada, 8 remake, 9 remaster, 10 versão expandida, 11 versão para outro console,
// 12 fork, 13 pack, 14 atualização.
describe("converterJogosDoIgdb, o que não aparece", () => {
  const jogo = (extra: Partial<JogoDoIgdb>): JogoDoIgdb => ({ id: 1, name: "Hollow Knight", game_type: 0, ...extra });

  it("converterJogosDoIgdb_DLC_NaoAparece", () => {
    // Arrange
    const jogos = [jogo({ name: "Hollow Knight: Godmaster", game_type: 1 })];

    // Act
    const resultados = converterJogosDoIgdb(jogos);

    // Assert
    expect(resultados).toEqual([]);
  });

  it("converterJogosDoIgdb_EdicaoDeUmJogo_SoOOriginalAparece", () => {
    // Arrange: a edição tem o tipo "jogo", mas aponta para o jogo original
    const jogos = [
      jogo({ id: 14593, name: "Hollow Knight" }),
      jogo({ id: 2, name: "Hollow Knight: Voidheart Edition", version_parent: 14593 }),
    ];

    // Act
    const ids = converterJogosDoIgdb(jogos).map((resultado) => resultado.id);

    // Assert
    expect(ids).toEqual(["igdb-14593"]);
  });
});

// A tabela do Gherkin ("Que tipo de jogo aparece"), com cada tipo do IGDB.
describe("converterJogosDoIgdb, tabela de decisão", () => {
  it.each<[string, number | undefined, boolean]>([
    ["jogo", 0, true],
    ["DLC", 1, false],
    ["expansão que precisa do jogo base", 2, false],
    ["pacote", 3, false],
    ["expansão que roda sozinha", 4, true],
    ["mod", 5, false],
    ["episódio", 6, false],
    ["temporada", 7, false],
    ["remake", 8, true],
    ["remaster", 9, true],
    ["versão expandida", 10, true],
    ["versão para outro console", 11, false],
    ["fork", 12, false],
    ["pack", 13, false],
    ["atualização", 14, false],
    // Quando o IGDB não diz o tipo, o jogo aparece: esconder o que não sabemos o que é seria pior.
    ["sem tipo informado", undefined, true],
  ])("converterJogosDoIgdb_%s_Aparece%s", (_caso, tipo, aparece) => {
    // Arrange
    const jogos: JogoDoIgdb[] = [{ id: 1, name: "Hollow Knight", game_type: tipo }];

    // Act
    const resultados = converterJogosDoIgdb(jogos);

    // Assert
    expect(resultados.length === 1).toBe(aparece);
  });
});

// As respostas reais, gravadas sem o filtro de tipos.
describe("converterJogosDoIgdb, respostas reais", () => {
  it("TIPOS_QUE_APARECEM_ListaDoIgdb_SaoJogoExpansaoSozinhaRemakeRemasterEVersaoExpandida", () => {
    // Arrange: a lista de tipos gravada do próprio IGDB
    const nomes = new Map(tiposDeJogo.map((tipo) => [tipo.id, tipo.type]));

    // Act
    const quaisAparecem = TIPOS_QUE_APARECEM.map((id) => nomes.get(id));

    // Assert
    expect(quaisAparecem).toEqual(["Main Game", "Standalone Expansion", "Remake", "Remaster", "Expanded Game"]);
  });

  it("converterJogosDoIgdb_RespostaRealHollowKnight_SaemModsAtualizacoesEAEdicaoDeColecionador", () => {
    // Arrange: a resposta tem 16 registros; o "Hollow Knight" repetido é um mod
    const jogos = jogosHollowKnight;

    // Act
    const titulos = converterJogosDoIgdb(jogos).map((jogo) => jogo.titulo);

    // Assert
    expect(titulos).toEqual(["Hollow Knight", "Hollow Knight Silksong", "Hollow Knight: Silksong", "Hollow World: Dark Knight"]);
  });

  it("converterJogosDoIgdb_RespostaRealDune_SaiOPacoteEFicaORemake", () => {
    // Arrange: o terceiro registro é um pacote do Dune: Awakening; Dune 2000 é um remake
    const jogos = jogosDune;

    // Act
    const titulos = converterJogosDoIgdb(jogos).map((jogo) => jogo.titulo);

    // Assert
    expect(titulos).toEqual([
      "Dune II: The Building of a Dynasty",
      "Emperor: Battle for Dune",
      "Dune",
      "Dune",
      "Dune!",
      "Dune 2000",
      "Dune Dasher",
      "Dune Rancher",
      "Dune: Imperium",
      "Dune: Awakening",
    ]);
  });
});

describe("fonteDeJogosDoIgdb", () => {
  it("fonteDeJogosDoIgdb_BuscaHollowKnight_ResultadosConvertidos", async () => {
    // Arrange
    servidor.use(twitchEntregaToken(), http.post(IGDB, () => HttpResponse.json(jogosHollowKnight)));
    const buscarJogos = fonteDeJogosDoIgdb(CHAVES);

    // Act
    const resultados = await buscarJogos("hollow knight");

    // Assert
    expect(resultados).toEqual(converterJogosDoIgdb(jogosHollowKnight));
  });

  it("fonteDeJogosDoIgdb_QualquerBusca_EntraComOTokenDaTwitch", async () => {
    // Arrange: guarda o que chegou à Twitch e ao IGDB
    let pedidoDoToken = "";
    let clientId: string | null = null;
    let autorizacao: string | null = null;
    let consulta = "";
    servidor.use(
      http.post(TWITCH, async ({ request }) => {
        pedidoDoToken = await request.text();
        return HttpResponse.json({ access_token: "token-da-twitch", expires_in: 5_000_000, token_type: "bearer" });
      }),
      http.post(IGDB, async ({ request }) => {
        clientId = request.headers.get("client-id");
        autorizacao = request.headers.get("authorization");
        consulta = await request.text();
        return HttpResponse.json(jogosVazia);
      }),
    );

    // Act
    await fonteDeJogosDoIgdb(CHAVES)("hollow knight");

    // Assert
    const token = new URLSearchParams(pedidoDoToken);
    expect({
      appDoToken: token.get("client_id"),
      segredo: token.get("client_secret"),
      tipo: token.get("grant_type"),
      clientId,
      autorizacao,
      busca: consulta.match(/search "[^"]*";/)?.[0],
      limite: consulta.includes("limit 10;"),
    }).toEqual({
      appDoToken: "id-de-teste",
      segredo: "segredo-de-teste",
      tipo: "client_credentials",
      clientId: "id-de-teste",
      autorizacao: "Bearer token-da-twitch",
      busca: 'search "hollow knight";',
      limite: true,
    });
  });

  it("fonteDeJogosDoIgdb_TermoComAspas_ConsultaSemAspas", async () => {
    // Arrange: aspas no termo fechariam a busca no meio
    let consulta = "";
    servidor.use(
      twitchEntregaToken(),
      http.post(IGDB, async ({ request }) => {
        consulta = await request.text();
        return HttpResponse.json(jogosVazia);
      }),
    );

    // Act
    await fonteDeJogosDoIgdb(CHAVES)('o "duna"');

    // Assert
    expect(consulta.match(/search ".*?";/)?.[0]).toBe('search "o duna";');
  });

  it("fonteDeJogosDoIgdb_QualquerBusca_PedeSoOsTiposQueContamESemEdicoes", async () => {
    // Arrange: com o filtro na consulta, os 10 que voltam já são 10 jogos de verdade
    let consulta = "";
    servidor.use(
      twitchEntregaToken(),
      http.post(IGDB, async ({ request }) => {
        consulta = await request.text();
        return HttpResponse.json(jogosVazia);
      }),
    );

    // Act
    await fonteDeJogosDoIgdb(CHAVES)("hollow knight");

    // Assert
    expect(consulta).toContain("where version_parent = null & game_type = (0,4,8,9,10);");
  });

  it("fonteDeJogosDoIgdb_QualquerBusca_PedeOTipoEOJogoOriginal", async () => {
    // Arrange: com os dois campos na resposta, a conversão confere de novo o que o filtro deixou passar
    let consulta = "";
    servidor.use(
      twitchEntregaToken(),
      http.post(IGDB, async ({ request }) => {
        consulta = await request.text();
        return HttpResponse.json(jogosVazia);
      }),
    );

    // Act
    await fonteDeJogosDoIgdb(CHAVES)("hollow knight");

    // Assert
    const campos = consulta.match(/fields (.*?);/)?.[1].split(",").map((campo) => campo.trim());
    expect(campos).toContain("game_type");
    expect(campos).toContain("version_parent");
  });

  it("fonteDeJogosDoIgdb_DuasBuscasAoMesmoTempo_PedeUmTokenSo", async () => {
    // Arrange: conta quantas vezes a Twitch foi chamada
    let tokensPedidos = 0;
    servidor.use(
      http.post(TWITCH, () => {
        tokensPedidos++;
        return HttpResponse.json({ access_token: "token-da-twitch", expires_in: 5_000_000, token_type: "bearer" });
      }),
      http.post(IGDB, () => HttpResponse.json(jogosVazia)),
    );
    const buscarJogos = fonteDeJogosDoIgdb(CHAVES);

    // Act: o orquestrador busca pelo termo e pelo título original ao mesmo tempo
    await Promise.all([buscarJogos("duna"), buscarJogos("Dune")]);
    await buscarJogos("hollow knight");

    // Assert: o token vale semanas; pedir um por busca gastaria o limite da Twitch
    expect(tokensPedidos).toBe(1);
  });

  it("fonteDeJogosDoIgdb_TokenPertoDeVencer_PedeOutro", async () => {
    // Arrange: a Twitch entrega tokens que vencem em 30 s
    const tokensUsados: (string | null)[] = [];
    let tokensPedidos = 0;
    servidor.use(
      http.post(TWITCH, () => {
        tokensPedidos++;
        return HttpResponse.json({ access_token: `token-${tokensPedidos}`, expires_in: 30, token_type: "bearer" });
      }),
      http.post(IGDB, ({ request }) => {
        tokensUsados.push(request.headers.get("authorization"));
        return HttpResponse.json(jogosVazia);
      }),
    );
    const buscarJogos = fonteDeJogosDoIgdb(CHAVES);

    // Act
    await buscarJogos("duna");
    await buscarJogos("dune");

    // Assert: com menos de 1 minuto de validade, o token já é trocado
    expect(tokensUsados).toEqual(["Bearer token-1", "Bearer token-2"]);
  });

  it("fonteDeJogosDoIgdb_TwitchFalhaUmaVez_ProximaBuscaPedeDeNovo", async () => {
    // Arrange: a Twitch falha no primeiro pedido e volta no segundo
    let tokensPedidos = 0;
    servidor.use(
      http.post(TWITCH, () => {
        tokensPedidos++;
        if (tokensPedidos === 1) return HttpResponse.json({}, { status: 503 });
        return HttpResponse.json({ access_token: "token-da-twitch", expires_in: 5_000_000, token_type: "bearer" });
      }),
      http.post(IGDB, () => HttpResponse.json(jogosHollowKnight)),
    );
    const buscarJogos = fonteDeJogosDoIgdb(CHAVES);
    await expect(buscarJogos("hollow knight")).rejects.toThrow("id.twitch.tv respondeu HTTP 503");

    // Act: a pessoa busca de novo
    const resultados = await buscarJogos("hollow knight");

    // Assert: a falha não fica guardada no lugar do token
    expect(resultados).toEqual(converterJogosDoIgdb(jogosHollowKnight));
  });

  it("fonteDeJogosDoIgdb_TokenRecusado401_ProximaBuscaPedeOutro", async () => {
    // Arrange: o IGDB recusa o primeiro token (a Twitch pode revogá-lo antes de vencer)
    let tokensPedidos = 0;
    servidor.use(
      http.post(TWITCH, () => {
        tokensPedidos++;
        return HttpResponse.json({ access_token: `token-${tokensPedidos}`, expires_in: 5_000_000, token_type: "bearer" });
      }),
      http.post(IGDB, ({ request }) =>
        request.headers.get("authorization") === "Bearer token-1"
          ? HttpResponse.json({ message: "token inválido" }, { status: 401 })
          : HttpResponse.json(jogosHollowKnight),
      ),
    );
    const buscarJogos = fonteDeJogosDoIgdb(CHAVES);
    await expect(buscarJogos("hollow knight")).rejects.toThrow("api.igdb.com respondeu HTTP 401");

    // Act
    const resultados = await buscarJogos("hollow knight");

    // Assert: sem isso, o token recusado ficaria guardado por semanas
    expect(resultados).toEqual(converterJogosDoIgdb(jogosHollowKnight));
  });

  it("fonteDeJogosDoIgdb_IgdbPassaDoTempoLimite_Falha", async () => {
    // Arrange: a Twitch responde, o IGDB nunca
    servidor.use(twitchEntregaToken(), http.post(IGDB, () => delay("infinite").then(() => HttpResponse.json([]))));

    // Act: 50 ms no teste, no lugar dos 5 s de verdade
    const busca = fonteDeJogosDoIgdb(CHAVES, 50)("duna");

    // Assert
    await expect(busca).rejects.toThrow("api.igdb.com demorou mais de 50 ms");
  });

  it("fonteDeJogosDoIgdb_TwitchPassaDoTempoLimite_Falha", async () => {
    // Arrange: a Twitch nunca entrega o token
    servidor.use(
      http.post(TWITCH, () => delay("infinite").then(() => HttpResponse.json({}))),
      http.post(IGDB, () => HttpResponse.json(jogosVazia)),
    );

    // Act
    const busca = fonteDeJogosDoIgdb(CHAVES, 50)("duna");

    // Assert
    await expect(busca).rejects.toThrow("id.twitch.tv demorou mais de 50 ms");
  });

  it("fonteDeJogosDoIgdb_Resposta500_Falha", async () => {
    // Arrange
    servidor.use(twitchEntregaToken(), http.post(IGDB, () => HttpResponse.json({}, { status: 500 })));

    // Act
    const busca = fonteDeJogosDoIgdb(CHAVES)("duna");

    // Assert: o orquestrador transforma a falha em aviso de fora do ar
    await expect(busca).rejects.toThrow("api.igdb.com respondeu HTTP 500");
  });
});
