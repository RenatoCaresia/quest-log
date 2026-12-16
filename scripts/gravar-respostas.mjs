// Grava respostas reais das APIs para os testes da busca (QL-02).
//
// Roda à mão, no seu computador:  npm run respostas:gravar
// Só as respostas do progresso (QL-10):  npm run respostas:gravar -- progresso
// Só as da nota do público na ficha:  npm run respostas:gravar -- nota
// Só as do que está em alta na busca vazia (QL-11):  npm run respostas:gravar -- em-alta
// Só as dos livros com o título em português (QL-02):  npm run respostas:gravar -- titulo-em-portugues
// Lê as chaves do .env.local, faz algumas buscas em cada API e salva as respostas em
// tests/fixtures/. Os testes usam esses arquivos como mocks: nunca chamam a API real,
// mas recebem dados com o formato real, campos faltando incluídos.
//
// As chaves e o token da Twitch nunca são impressos nem salvos: só as respostas das buscas.
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";

const TEMPO_LIMITE_MS = 10_000;
const PASTA = new URL("../tests/fixtures/", import.meta.url);
// Termo que não existe em nenhuma das APIs, para gravar a busca sem resultados.
const SEM_RESULTADOS = "xyzxyzqq";

function exigir(nome) {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`falta a variável ${nome} no .env.local`);
  }
  return valor;
}

async function buscarJson(url, opcoes = {}) {
  const resposta = await fetch(url, {
    ...opcoes,
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  if (!resposta.ok) {
    throw new Error(`a API respondeu HTTP ${resposta.status}`);
  }
  return resposta.json();
}

async function salvar(caminho, dados) {
  const destino = new URL(caminho, PASTA);
  await mkdir(new URL(".", destino), { recursive: true });
  await writeFile(destino, `${JSON.stringify(dados, null, 2)}\n`);
  console.log(`[salvo]  tests/fixtures/${caminho}`);
}

const esperar = (ms) => new Promise((pronto) => setTimeout(pronto, ms));

async function gravarTmdb() {
  const token = exigir("TMDB_READ_ACCESS_TOKEN");
  const cabecalhos = { Authorization: `Bearer ${token}`, accept: "application/json" };
  const buscar = (tipo, termo) =>
    buscarJson(
      `https://api.themoviedb.org/3/search/${tipo}?query=${encodeURIComponent(termo)}&language=pt-BR&include_adult=false&page=1`,
      { headers: cabecalhos },
    );

  const filmes = await buscar("movie", "duna");
  await salvar("tmdb/filmes-duna.json", filmes);
  await salvar("tmdb/series-duna.json", await buscar("tv", "duna"));
  await salvar("tmdb/filmes-vazia.json", await buscar("movie", SEM_RESULTADOS));

  // A busca do TMDB não traz o diretor. Os créditos do primeiro filme mostram se vale a
  // pena um pedido a mais por filme para exibir o diretor na capa.
  const primeiro = filmes.results?.[0]?.id;
  if (primeiro) {
    await salvar(
      "tmdb/creditos-do-primeiro-filme.json",
      await buscarJson(`https://api.themoviedb.org/3/movie/${primeiro}/credits?language=pt-BR`, {
        headers: cabecalhos,
      }),
    );
  }
}

async function gravarIgdb() {
  const clientId = exigir("TWITCH_CLIENT_ID");
  const clientSecret = exigir("TWITCH_CLIENT_SECRET");

  // O IGDB usa o login da Twitch: o Client ID e o Client Secret viram um token de acesso.
  const { access_token: tokenDeAcesso } = await buscarJson("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });

  const buscar = (termo) =>
    buscarJson("https://api.igdb.com/v4/games", {
      method: "POST",
      headers: {
        "Client-ID": clientId,
        Authorization: `Bearer ${tokenDeAcesso}`,
        accept: "application/json",
      },
      // Sem o filtro de tipos que o app usa: as respostas gravadas guardam as DLCs, as edições
      // e os mods, para os testes conferirem que a conversão tira cada um.
      body: [
        `search "${termo.replaceAll('"', "")}";`,
        "fields name,first_release_date,cover.image_id,total_rating,total_rating_count,",
        "involved_companies.company.name,involved_companies.developer,game_type,version_parent;",
        "limit 30;",
      ].join(" "),
    });

  // Os nomes de cada tipo de jogo, para conferir os números que o app usa no filtro.
  await salvar(
    "igdb/tipos-de-jogo.json",
    await buscarJson("https://api.igdb.com/v4/game_types", {
      method: "POST",
      headers: { "Client-ID": clientId, Authorization: `Bearer ${tokenDeAcesso}`, accept: "application/json" },
      body: "fields id,type; sort id asc; limit 50;",
    }),
  );
  await esperar(300);

  // O IGDB aceita 4 pedidos por segundo: uma pausa curta entre as buscas.
  await salvar("igdb/jogos-hollow-knight.json", await buscar("hollow knight"));
  await esperar(300);
  // "duna" em português e "dune" em inglês: o IGDB guarda os nomes em inglês.
  await salvar("igdb/jogos-duna.json", await buscar("duna"));
  await esperar(300);
  await salvar("igdb/jogos-dune.json", await buscar("dune"));
  await esperar(300);
  await salvar("igdb/jogos-vazia.json", await buscar(SEM_RESULTADOS));
}

async function gravarOpenLibrary() {
  const email = exigir("OPEN_LIBRARY_CONTACT_EMAIL");
  const campos = [
    "key",
    "title",
    "author_name",
    "first_publish_year",
    "cover_i",
    "ratings_average",
    "ratings_count",
    "number_of_pages_median",
    // A edição que combina com a busca ("Duna", do "Dune" do Frank Herbert).
    "editions",
  ].join(",");
  // 20, como o app: alguns livros saem pela regra das palavras buscadas.
  const buscar = (termo) =>
    buscarJson(`https://openlibrary.org/search.json?q=${encodeURIComponent(termo)}&fields=${campos}&limit=20`, {
      headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" },
    });

  // A Open Library libera 3 pedidos por segundo para apps identificados.
  await salvar("openlibrary/livros-duna.json", await buscar("duna"));
  await esperar(400);
  await salvar("openlibrary/livros-grande-sertao.json", await buscar("Grande Sertão Veredas"));
}

// O título em português dos livros (QL-02, 16/12/2026), com o pedido de hoje do app: a edição em
// português, quando existe, e a língua dela. Uma obra de título original em chinês e uma busca pelo
// autor, com edições em várias línguas.
async function gravarTituloEmPortugues() {
  const email = exigir("OPEN_LIBRARY_CONTACT_EMAIL");
  const campos =
    "key,title,author_name,first_publish_year,cover_i,ratings_average,ratings_count,number_of_pages_median,editions,editions.key,editions.title,editions.language";
  const buscar = (termo) =>
    buscarJson(`https://openlibrary.org/search.json?q=${encodeURIComponent(termo)}&fields=${campos}&lang=pt&limit=20`, {
      headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" },
    });
  await salvar("openlibrary/livros-tres-corpos.json", await buscar("o problema dos três corpos"));
  await esperar(400);
  await salvar("openlibrary/livros-patrick-rothfuss.json", await buscar("patrick rothfuss"));
}

// O progresso dentro do item (QL-10): os episódios de cada temporada de uma série e o número
// de páginas de um livro, que o app busca quando a pessoa começa.
async function gravarProgresso() {
  const token = exigir("TMDB_READ_ACCESS_TOKEN");
  const serie = (id) =>
    buscarJson(`https://api.themoviedb.org/3/tv/${id}?language=pt-BR`, {
      headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
    });
  // Duna: A Profecia, a mesma das buscas gravadas, e Breaking Bad, que tem os especiais (a temporada 0).
  await salvar("tmdb/serie-duna-a-profecia.json", await serie(90228));
  await salvar("tmdb/serie-breaking-bad.json", await serie(1396));

  const email = exigir("OPEN_LIBRARY_CONTACT_EMAIL");
  const paginas = (obra) =>
    buscarJson(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(`key:/works/${obra}`)}&fields=key,number_of_pages_median&limit=1`,
      { headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" } },
    );
  // Dune, com o número de páginas, e o Grande Sertão em quadrinhos, sem ele.
  await salvar("openlibrary/paginas-dune.json", await paginas("OL893414W"));
  await esperar(400);
  await salvar("openlibrary/paginas-sem-numero.json", await paginas("OL28769034W"));
}

// A nota do público na ficha (docs/features/ql-04-concluir-e-avaliar.feature): a nota e o número
// de avaliações de um título só, em cada fonte, que o app busca quando a ficha abre. A série usa
// os detalhes já gravados para o progresso (tmdb/serie-duna-a-profecia.json).
async function gravarNotaDoPublico() {
  const token = exigir("TMDB_READ_ACCESS_TOKEN");
  // Matrix, o filme dos cenários.
  await salvar(
    "tmdb/filme-matrix.json",
    await buscarJson("https://api.themoviedb.org/3/movie/603?language=pt-BR", {
      headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
    }),
  );

  const clientId = exigir("TWITCH_CLIENT_ID");
  const clientSecret = exigir("TWITCH_CLIENT_SECRET");
  const { access_token: tokenDeAcesso } = await buscarJson("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: "client_credentials" }),
  });
  // Hades, o jogo dos testes de ponta a ponta.
  await salvar(
    "igdb/nota-hades.json",
    await buscarJson("https://api.igdb.com/v4/games", {
      method: "POST",
      headers: { "Client-ID": clientId, Authorization: `Bearer ${tokenDeAcesso}`, accept: "application/json" },
      body: "fields total_rating,total_rating_count; where id = 113112;",
    }),
  );

  const email = exigir("OPEN_LIBRARY_CONTACT_EMAIL");
  const nota = (obra) =>
    buscarJson(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(`key:/works/${obra}`)}&fields=key,ratings_average,ratings_count&limit=1`,
      { headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" } },
    );
  // Dune, com muitas avaliações, e o Grande Sertão em quadrinhos, com poucas ou nenhuma.
  await salvar("openlibrary/nota-dune.json", await nota("OL893414W"));
  await esperar(400);
  await salvar("openlibrary/nota-sem-avaliacoes.json", await nota("OL28769034W"));
}

// O que está em alta na busca vazia (docs/features/ql-11-em-alta.feature): as tendências da semana
// de filmes e séries no TMDB e de livros na Open Library, e a popularidade dos jogos na IGDB.
async function gravarEmAlta() {
  const token = exigir("TMDB_READ_ACCESS_TOKEN");
  const tendencias = (tipo) =>
    buscarJson(`https://api.themoviedb.org/3/trending/${tipo}/week?language=pt-BR`, {
      headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
    });
  await salvar("tmdb/em-alta-filmes.json", await tendencias("movie"));
  await salvar("tmdb/em-alta-series.json", await tendencias("tv"));

  const clientId = exigir("TWITCH_CLIENT_ID");
  const clientSecret = exigir("TWITCH_CLIENT_SECRET");
  const { access_token: tokenDeAcesso } = await buscarJson("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: "client_credentials" }),
  });
  const igdb = (recurso, corpo) =>
    buscarJson(`https://api.igdb.com/v4/${recurso}`, {
      method: "POST",
      headers: { "Client-ID": clientId, Authorization: `Bearer ${tokenDeAcesso}`, accept: "application/json" },
      body: corpo,
    });
  // Os tipos de popularidade (visitas, quer jogar, jogando...), para escolher o do "Em alta".
  await salvar("igdb/tipos-de-popularidade.json", await igdb("popularity_types", "fields id,name,popularity_source; sort id asc; limit 50;"));
  await esperar(300);
  // A popularidade só traz o id de cada jogo: o nome e a capa vêm de uma segunda consulta.
  // Sem o filtro de tipos e de temas, como nas buscas gravadas: os testes conferem que a
  // conversão tira as DLCs, as edições e os jogos eróticos.
  const gravarPopularidade = async (tipo, nome) => {
    const populares = await igdb(
      "popularity_primitives",
      `fields game_id,value,popularity_type; where popularity_type = ${tipo}; sort value desc; limit 20;`,
    );
    await salvar(`igdb/em-alta-${nome}-popularidade.json`, populares);
    await esperar(300);
    const ids = populares.map((primitivo) => primitivo.game_id).join(",");
    await salvar(
      `igdb/em-alta-${nome}-jogos.json`,
      await igdb(
        "games",
        [
          "fields name,first_release_date,cover.image_id,total_rating,total_rating_count,",
          "involved_companies.company.name,involved_companies.developer,game_type,version_parent,themes;",
          `where id = (${ids}); limit 20;`,
        ].join(" "),
      ),
    );
    await esperar(300);
  };
  // "Quer jogar" (2) é o do app (decidido em 09/12/2026). As visitas (1) ficam gravadas porque
  // trazem jogos eróticos (o tema 42), que a conversão precisa tirar.
  await gravarPopularidade(2, "quer-jogar");
  await gravarPopularidade(1, "visitas");

  const email = exigir("OPEN_LIBRARY_CONTACT_EMAIL");
  await salvar(
    "openlibrary/em-alta-semana.json",
    await buscarJson("https://openlibrary.org/trending/weekly.json?limit=20", {
      headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" },
    }),
  );
}

// Com "progresso", "nota", "em-alta" ou "titulo-em-portugues" (npm run respostas:gravar -- nota), grava só aquelas
// respostas, sem mexer nas da busca.
const SO_UMA = {
  progresso: [["TMDB e Open Library (progresso)", gravarProgresso]],
  nota: [["TMDB, IGDB e Open Library (nota do público)", gravarNotaDoPublico]],
  "em-alta": [["TMDB, IGDB e Open Library (em alta)", gravarEmAlta]],
  "titulo-em-portugues": [["Open Library (título em português)", gravarTituloEmPortugues]],
};
const fontes = SO_UMA[process.argv[2]] ?? [
  ["TMDB (filmes e séries)", gravarTmdb],
  ["IGDB (jogos)", gravarIgdb],
  ["Open Library (livros)", gravarOpenLibrary],
];

let falhas = 0;
for (const [nome, gravar] of fontes) {
  try {
    await gravar();
    console.log(`[ok]     ${nome}`);
  } catch (erro) {
    falhas++;
    const motivo = erro.name === "TimeoutError" ? `tempo esgotado (${TEMPO_LIMITE_MS / 1000} s)` : erro.message;
    console.log(`[falhou] ${nome}: ${motivo}`);
  }
}

process.exitCode = falhas > 0 ? 1 : 0;
