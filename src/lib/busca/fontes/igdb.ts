// Adaptador do IGDB (jogos) para o formato único da busca.
import type { FonteDaBusca } from "../buscar";
import { notaDoPublico } from "../nota";
import { EM_ALTA_POR_MIDIA, POR_FONTE, type FonteDoEmAlta, type ResultadoDaBusca } from "../resultado";
import { pedirJson, RespostaComErro, TEMPO_LIMITE } from "./pedir";

export type JogoDoIgdb = {
  id: number;
  name: string;
  first_release_date?: number;
  cover?: { image_id: string };
  total_rating?: number;
  total_rating_count?: number;
  involved_companies?: { company: { name: string }; developer: boolean }[];
  /** O tipo do registro no IGDB (jogo, DLC, remake...). Ver TIPOS_QUE_APARECEM. */
  game_type?: number;
  /** Numa edição (GOTY, Deluxe), o id do jogo original. */
  version_parent?: number;
  /** Os temas do jogo (ação, fantasia...). Ver TEMA_EROTICO. */
  themes?: number[];
};

/** O tema erótico da IGDB: esses jogos nunca aparecem no "Em alta" (decidido em 09/12/2026). */
export const TEMA_EROTICO = 42;

const API = "https://api.igdb.com/v4/games";
/** O tipo de popularidade "Want to Play" da IGDB (tests/fixtures/igdb/tipos-de-popularidade.json). */
const QUERO_JOGAR = 2;
/** Quantos jogos populares pedir: sobra espaço para os que a conversão tira. */
const POPULARES_PEDIDOS = 20;
const TWITCH = "https://id.twitch.tv/oauth2/token";
const CAPA = "https://images.igdb.com/igdb/image/upload/t_cover_big";

/**
 * Os tipos do IGDB que contam como jogo no backlog: jogo (0), expansão que roda sozinha (4),
 * remake (8), remaster (9) e versão expandida (10). DLCs, expansões que precisam do jogo base,
 * pacotes, mods, episódios, versões para outro console e atualizações ficam de fora.
 */
export const TIPOS_QUE_APARECEM = [0, 4, 8, 9, 10] as const;

function eJogoDoBacklog(jogo: JogoDoIgdb): boolean {
  if (jogo.version_parent !== undefined) return false;
  return jogo.game_type === undefined || (TIPOS_QUE_APARECEM as readonly number[]).includes(jogo.game_type);
}

/** Converte a resposta de /v4/games para o formato único da busca, só com o que conta como jogo. */
export function converterJogosDoIgdb(jogos: JogoDoIgdb[]): ResultadoDaBusca[] {
  return jogos.filter(eJogoDoBacklog).slice(0, POR_FONTE).map(paraResultado);
}

function paraResultado(jogo: JogoDoIgdb): ResultadoDaBusca {
  return {
    id: `igdb-${jogo.id}`,
    midia: "jogo",
    titulo: jogo.name,
    tituloOriginal: null,
    // O IGDB manda a data em segundos desde 1970, e não em milissegundos.
    ano: jogo.first_release_date ? new Date(jogo.first_release_date * 1000).getUTCFullYear() : null,
    autoria: jogo.involved_companies?.find((envolvida) => envolvida.developer)?.company.name ?? null,
    capa: jogo.cover ? `${CAPA}/${jogo.cover.image_id}.jpg` : null,
    nota: notaDoPublico(jogo.total_rating, jogo.total_rating_count, 100),
  };
}

/** Um jogo da lista de popularidade da IGDB: só o id e o valor (QL-11). */
export type PopularidadeDoIgdb = { game_id: number; value: number };

/**
 * Converte os jogos em alta (QL-11): a ordem vem da popularidade, e os detalhes, da segunda
 * consulta em games.
 */
export function converterJogosEmAltaDoIgdb(populares: PopularidadeDoIgdb[], jogos: JogoDoIgdb[]): ResultadoDaBusca[] {
  const porId = new Map(jogos.map((jogo) => [jogo.id, jogo]));
  return populares
    .map((popular) => porId.get(popular.game_id))
    .filter((jogo): jogo is JogoDoIgdb => jogo !== undefined)
    .filter((jogo) => eJogoDoBacklog(jogo) && !jogo.themes?.includes(TEMA_EROTICO))
    .slice(0, EM_ALTA_POR_MIDIA)
    .map(paraResultado);
}

/** O IGDB entra com o login de app da Twitch. As chaves ficam só no servidor. */
export type ChavesDaTwitch = { clientId: string; clientSecret: string };

/** Com menos que isso de validade, o token é trocado antes de usar. */
const MARGEM_EM_SEGUNDOS = 60;

type Token = { valor: string; venceEm: number };

/**
 * O token de app da Twitch vale semanas, então fica guardado entre as buscas. Guarda o
 * pedido, e não só o token: duas buscas ao mesmo tempo esperam o mesmo pedido. O endereço só
 * muda no ponta a ponta, que aponta para as fontes falsas (e2e/apoio/fontes-falsas.mjs).
 */
export function guardarTokenDaTwitch(chaves: ChavesDaTwitch, tempoLimite: number, endereco = TWITCH) {
  let token: Promise<Token> | null = null;

  const pedirToken = async (): Promise<Token> => {
    const resposta = await pedirJson<{ access_token: string; expires_in: number }>(endereco, {
      method: "POST",
      body: new URLSearchParams({
        client_id: chaves.clientId,
        client_secret: chaves.clientSecret,
        grant_type: "client_credentials",
      }),
    }, tempoLimite);
    return {
      valor: resposta.access_token,
      venceEm: Date.now() + (resposta.expires_in - MARGEM_EM_SEGUNDOS) * 1000,
    };
  };

  const esquecer = () => {
    token = null;
  };

  const valido = async (): Promise<string> => {
    // Um pedido que falhou não fica guardado: vira null, e a busca pede um token novo.
    const guardado = token ? await token.catch(() => null) : null;
    // Um token recém-pedido serve para a busca que o pediu; a validade conta quando ele é reaproveitado.
    if (guardado && guardado.venceEm > Date.now()) return guardado.valor;
    const novo = pedirToken();
    token = novo;
    return (await novo).valor;
  };

  return { valido, esquecer };
}

/** A busca de jogos do IGDB, pronta para o orquestrador. */
export function fonteDeJogosDoIgdb(chaves: ChavesDaTwitch, tempoLimite = TEMPO_LIMITE): FonteDaBusca {
  const token = guardarTokenDaTwitch(chaves, tempoLimite);
  return async (termo) => {
    try {
      const jogos = await pedirJson<JogoDoIgdb[]>(API, {
        method: "POST",
        headers: { "Client-ID": chaves.clientId, Authorization: `Bearer ${await token.valido()}`, accept: "application/json" },
        body: [
          `search "${termo.replaceAll('"', "")}";`,
          "fields name,first_release_date,cover.image_id,total_rating,total_rating_count,",
          "involved_companies.company.name,involved_companies.developer,game_type,version_parent;",
          `where version_parent = null & game_type = (${TIPOS_QUE_APARECEM.join(",")});`,
          `limit ${POR_FONTE};`,
        ].join(" "),
      }, tempoLimite);
      return converterJogosDoIgdb(jogos);
    } catch (erro) {
      // 401: o token foi recusado antes de vencer. Esquecido, a próxima busca pede outro.
      if (erro instanceof RespostaComErro && erro.status === 401) token.esquecer();
      throw erro;
    }
  };
}

/** Os jogos em alta: os mais marcados como "quero jogar" na IGDB (QL-11). */
export function emAltaDeJogosDoIgdb(
  chaves: ChavesDaTwitch,
  tempoLimite = TEMPO_LIMITE,
  enderecos: { jogos?: string; token?: string } = {},
): FonteDoEmAlta {
  const jogosNoIgdb = enderecos.jogos ?? API;
  // A popularidade fica ao lado dos jogos: .../v4/games vira .../v4/popularity_primitives.
  const popularidade = new URL("popularity_primitives", jogosNoIgdb).toString();
  const token = guardarTokenDaTwitch(chaves, tempoLimite, enderecos.token);
  return async () => {
    try {
      const pedir = async <T>(endereco: string, corpo: string) =>
        pedirJson<T>(endereco, {
          method: "POST",
          headers: { "Client-ID": chaves.clientId, Authorization: `Bearer ${await token.valido()}`, accept: "application/json" },
          body: corpo,
        }, tempoLimite);
      const populares = await pedir<PopularidadeDoIgdb[]>(
        popularidade,
        `fields game_id,value; where popularity_type = ${QUERO_JOGAR}; sort value desc; limit ${POPULARES_PEDIDOS};`,
      );
      // Sem nenhum, a consulta "where id = ()" seria inválida: a fileira só some.
      if (populares.length === 0) return [];
      // A popularidade só traz o id de cada jogo: o nome e a capa vêm da segunda consulta.
      const jogos = await pedir<JogoDoIgdb[]>(
        jogosNoIgdb,
        [
          "fields name,first_release_date,cover.image_id,total_rating,total_rating_count,",
          "involved_companies.company.name,involved_companies.developer,game_type,version_parent,themes;",
          `where id = (${populares.map((popular) => popular.game_id).join(",")}); limit ${POPULARES_PEDIDOS};`,
        ].join(" "),
      );
      return converterJogosEmAltaDoIgdb(populares, jogos);
    } catch (erro) {
      // 401: o token foi recusado antes de vencer. Esquecido, o próximo pedido pede outro.
      if (erro instanceof RespostaComErro && erro.status === 401) token.esquecer();
      throw erro;
    }
  };
}
