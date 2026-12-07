// O TMDB e a Open Library de mentira do ponta a ponta (QL-10): respondem com as respostas
// gravadas em tests/fixtures, para o CI, que não tem as chaves das APIs, buscar os números do
// progresso. O playwright.config.ts sobe este servidor e aponta o app para ele (TMDB_API_URL
// e OPEN_LIBRARY_URL). A busca continua simulada no navegador, com page.route.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PORTA = 4010;
const fixture = (caminho) => readFileSync(new URL(`../../tests/fixtures/${caminho}`, import.meta.url), "utf8");

/** As respostas que existem; qualquer outro pedido recebe 404, como uma série que não existe. */
const RESPOSTAS = {
  "/tmdb/tv/90228": () => fixture("tmdb/serie-duna-a-profecia.json"),
  "/openlibrary/search.json?q=key:/works/OL893414W": () => fixture("openlibrary/paginas-dune.json"),
  "/openlibrary/search.json?q=key:/works/OL28769034W": () => fixture("openlibrary/paginas-sem-numero.json"),
};

createServer((pedido, resposta) => {
  const endereco = new URL(pedido.url ?? "/", `http://localhost:${PORTA}`);
  if (endereco.pathname === "/saude") return resposta.end("ok");
  const chave = endereco.pathname === "/openlibrary/search.json" ? `${endereco.pathname}?q=${endereco.searchParams.get("q")}` : endereco.pathname;
  const corpo = RESPOSTAS[chave]?.();
  if (!corpo) {
    resposta.writeHead(404).end();
    return;
  }
  resposta.writeHead(200, { "Content-Type": "application/json" }).end(corpo);
}).listen(PORTA, () => console.log(`Fontes falsas em http://localhost:${PORTA}`));
