// Teste de fumaça das chaves das APIs externas (S0-07).
//
// Roda à mão, no seu computador:  npm run apis:testar
// Lê as chaves do .env.local, faz UMA busca em cada API e diz se ela respondeu.
//
// Isto NÃO faz parte da suíte de testes (npm test). Os testes automatizados nunca
// chamam APIs reais: usam respostas simuladas (mocks). Este script só confere se
// as chaves funcionam. Ele nunca imprime as chaves.
import process from "node:process";

const TEMPO_LIMITE_MS = 10_000;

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

async function testarTmdb() {
  const token = exigir("TMDB_READ_ACCESS_TOKEN");
  const dados = await buscarJson(
    "https://api.themoviedb.org/3/search/movie?query=Interstellar&language=pt-BR",
    { headers: { Authorization: `Bearer ${token}`, accept: "application/json" } },
  );
  const filme = dados.results?.[0];
  if (!filme) return "respondeu, mas sem resultados";
  return `${filme.title} (${filme.release_date?.slice(0, 4)})`;
}

async function testarIgdb() {
  const clientId = exigir("TWITCH_CLIENT_ID");
  const clientSecret = exigir("TWITCH_CLIENT_SECRET");

  // O IGDB usa o login da Twitch: primeiro trocamos o Client ID e o Client Secret
  // por um token de acesso (fluxo "client credentials"), depois buscamos o jogo.
  const { access_token: tokenDeAcesso } = await buscarJson("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });

  const jogos = await buscarJson("https://api.igdb.com/v4/games", {
    method: "POST",
    headers: {
      "Client-ID": clientId,
      Authorization: `Bearer ${tokenDeAcesso}`,
      accept: "application/json",
    },
    body: 'search "Hollow Knight"; fields name,first_release_date; limit 1;',
  });
  const jogo = jogos[0];
  if (!jogo) return "respondeu, mas sem resultados";
  const ano = new Date(jogo.first_release_date * 1000).getUTCFullYear();
  return `${jogo.name} (${ano})`;
}

async function testarOpenLibrary() {
  const email = exigir("OPEN_LIBRARY_CONTACT_EMAIL");
  // A Open Library não pede chave. Ela pede que o app se identifique no
  // cabeçalho User-Agent, com nome e e-mail, e em troca libera 3 pedidos por segundo.
  const dados = await buscarJson(
    "https://openlibrary.org/search.json?q=the+hobbit&fields=title,first_publish_year,number_of_pages_median&limit=1",
    { headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" } },
  );
  const livro = dados.docs?.[0];
  if (!livro) return "respondeu, mas sem resultados";
  return `${livro.title} (${livro.first_publish_year}), cerca de ${livro.number_of_pages_median} páginas`;
}

const testes = [
  ["TMDB (filmes e séries)", testarTmdb],
  ["IGDB (jogos)", testarIgdb],
  ["Open Library (livros)", testarOpenLibrary],
];

let falhas = 0;
for (const [nome, testar] of testes) {
  try {
    console.log(`[ok]     ${nome}: ${await testar()}`);
  } catch (erro) {
    falhas++;
    const motivo = erro.name === "TimeoutError" ? `tempo esgotado (${TEMPO_LIMITE_MS / 1000} s)` : erro.message;
    console.log(`[falhou] ${nome}: ${motivo}`);
  }
}

process.exitCode = falhas > 0 ? 1 : 0;
