// O TMDB, o IGDB e a Open Library de mentira do ponta a ponta: respondem com as respostas
// gravadas em tests/fixtures, para o CI, que não tem as chaves das APIs, buscar os números do
// progresso (QL-10), a nota do público da ficha e o que está em alta na busca vazia (QL-11). O
// playwright.config.ts sobe este servidor e aponta o app para ele (TMDB_API_URL, IGDB_API_URL,
// TWITCH_TOKEN_URL e OPEN_LIBRARY_URL). A busca continua simulada no navegador, com page.route.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PORTA = 4010;
const fixture = (caminho) => readFileSync(new URL(`../../tests/fixtures/${caminho}`, import.meta.url), "utf8");
const PAGINAS = "fields=key,number_of_pages_median";
const NOTA = "fields=key,ratings_average,ratings_count";

/**
 * As respostas que existem; qualquer outro pedido recebe 404, como uma série que não existe. Na
 * Open Library, a chave tem a obra e os campos: as páginas e a nota são pedidos diferentes.
 */
const RESPOSTAS = {
  "GET /tmdb/tv/90228": () => fixture("tmdb/serie-duna-a-profecia.json"),
  "GET /tmdb/movie/603": () => fixture("tmdb/filme-matrix.json"),
  // Matrix Reloaded: o TMDB fora do ar, para a ficha mostrar "indisponível agora".
  "GET /tmdb/movie/604": () => 500,
  [`GET /openlibrary/search.json?q=key:/works/OL893414W&${PAGINAS}`]: () => fixture("openlibrary/paginas-dune.json"),
  [`GET /openlibrary/search.json?q=key:/works/OL28769034W&${PAGINAS}`]: () => fixture("openlibrary/paginas-sem-numero.json"),
  [`GET /openlibrary/search.json?q=key:/works/OL893414W&${NOTA}`]: () => fixture("openlibrary/nota-dune.json"),
  [`GET /openlibrary/search.json?q=key:/works/OL28769034W&${NOTA}`]: () => fixture("openlibrary/nota-sem-avaliacoes.json"),
  "POST /twitch/token": () => JSON.stringify({ access_token: "token-das-fontes-falsas", expires_in: 5_000_000, token_type: "bearer" }),
  "POST /igdb/games where id = 113112;": () => fixture("igdb/nota-hades.json"),
  // O "Em alta" (QL-11): as tendências da semana gravadas em 09/12/2026.
  "GET /tmdb/trending/movie/week": () => fixture("tmdb/em-alta-filmes.json"),
  // A página de um título em alta, aberta pela capa dele (24/12/2026).
  "GET /tmdb/movie/1400940": () => JSON.stringify(JSON.parse(fixture("tmdb/em-alta-filmes.json")).results.find(({ id }) => id === 1400940)),
  "GET /tmdb/trending/tv/week": () => fixture("tmdb/em-alta-series.json"),
  "POST /igdb/popularity_primitives": () => fixture("igdb/em-alta-quer-jogar-popularidade.json"),
  "POST /igdb/games em alta": () => fixture("igdb/em-alta-quer-jogar-jogos.json"),
  "GET /openlibrary/trending/weekly.json": () => fixture("openlibrary/em-alta-semana.json"),
};

/**
 * Uma série inventada pelos testes (o id começa com 99 e tem a hora da rodada): 3 temporadas, de 2,
 * 2 e 1 episódios. Cada rodada tem a sua, para ligar uma conquista nela sem estragar outro teste.
 */
const SERIE_INVENTADA = /^\/tmdb\/tv\/99\d{10,}$/;
const serieInventada = () =>
  JSON.stringify({ seasons: [2, 2, 1].map((episode_count, i) => ({ season_number: i + 1, episode_count })), vote_average: 0, vote_count: 0 });

/** A chave da resposta: o método e o caminho, com a obra e os campos na Open Library e o jogo no IGDB. */
function chaveDoPedido(metodo, endereco, corpo) {
  if (endereco.pathname === "/openlibrary/search.json") {
    return `${metodo} ${endereco.pathname}?q=${endereco.searchParams.get("q")}&fields=${endereco.searchParams.get("fields")}`;
  }
  if (endereco.pathname === "/igdb/games") {
    // O "Em alta" pede vários jogos de uma vez: where id = (52189,1877,...).
    if (corpo.includes("where id = (")) return `${metodo} ${endereco.pathname} em alta`;
    return `${metodo} ${endereco.pathname} ${corpo.match(/where id = \d+;/)?.[0]}`;
  }
  return `${metodo} ${endereco.pathname}`;
}

createServer((pedido, resposta) => {
  const endereco = new URL(pedido.url ?? "/", `http://localhost:${PORTA}`);
  if (endereco.pathname === "/saude") return resposta.end("ok");
  let corpo = "";
  pedido.on("data", (parte) => (corpo += parte));
  pedido.on("end", () => {
    const responder = SERIE_INVENTADA.test(endereco.pathname) ? serieInventada : RESPOSTAS[chaveDoPedido(pedido.method, endereco, corpo)];
    const resultado = responder?.();
    if (resultado === undefined || typeof resultado === "number") {
      resposta.writeHead(resultado ?? 404).end();
      return;
    }
    resposta.writeHead(200, { "Content-Type": "application/json" }).end(resultado);
  });
}).listen(PORTA, () => console.log(`Fontes falsas em http://localhost:${PORTA}`));
