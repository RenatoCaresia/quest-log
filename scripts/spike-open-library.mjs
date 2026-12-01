// Spike S0-08: a Open Library atende livros brasileiros?
//
// Roda à mão, no seu computador:
//   node --env-file=.env.local scripts/spike-open-library.mjs
//
// Spike é uma investigação curta que termina numa decisão. Este script não é código
// do app: ele só mede. O adaptador de verdade da Open Library nasce com TDD na QL-02,
// usando as respostas reais que este script salva em tests/fixtures/openlibrary/.
import { mkdir, writeFile } from "node:fs/promises";
import process from "node:process";

const LIVROS = [
  { titulo: "Dom Casmurro", autor: "Machado de Assis", tipo: "clássico" },
  { titulo: "Grande Sertão: Veredas", autor: "Guimarães Rosa", tipo: "clássico" },
  { titulo: "A Hora da Estrela", autor: "Clarice Lispector", tipo: "clássico" },
  { titulo: "Capitães da Areia", autor: "Jorge Amado", tipo: "clássico" },
  { titulo: "O Alquimista", autor: "Paulo Coelho", tipo: "best-seller internacional" },
  { titulo: "Torto Arado", autor: "Itamar Vieira Junior", tipo: "premiado recente" },
  { titulo: "Tudo É Rio", autor: "Carla Madeira", tipo: "best-seller recente" },
  { titulo: "O Avesso da Pele", autor: "Jeferson Tenório", tipo: "premiado recente" },
  { titulo: "A Batalha do Apocalipse", autor: "Eduardo Spohr", tipo: "fantasia nacional" },
  { titulo: "Os Supridores", autor: "José Falero", tipo: "pouco conhecido" },
];

// Uma busca que não deve achar nada, para guardar o caso "lista vazia".
const BUSCA_VAZIA = { titulo: "Livro que não existe Quest Log 2026", autor: "Ninguém" };

const CAMPOS = "key,title,author_name,first_publish_year,cover_i,number_of_pages_median,language";
const PASTA_FIXTURES = "tests/fixtures/openlibrary";
const PAUSA_MS = 500; // 2 pedidos por segundo, abaixo do limite de 3 para apps identificados
const META_COM_CAPA = 7; // critério do issue: menos de 7 com capa abre o ADR-002

const email = process.env.OPEN_LIBRARY_CONTACT_EMAIL;
if (!email) {
  console.error("Falta a variável OPEN_LIBRARY_CONTACT_EMAIL no .env.local");
  process.exit(1);
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

async function buscar({ titulo, autor }) {
  const parametros = new URLSearchParams({ title: titulo, author: autor, fields: CAMPOS, limit: "1" });
  const resposta = await fetch(`https://openlibrary.org/search.json?${parametros}`, {
    headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!resposta.ok) {
    throw new Error(`HTTP ${resposta.status}`);
  }
  return resposta.json();
}

async function salvarFixture(nome, dados) {
  await mkdir(PASTA_FIXTURES, { recursive: true });
  await writeFile(`${PASTA_FIXTURES}/${nome}.json`, `${JSON.stringify(dados, null, 2)}\n`, "utf8");
  console.log(`  fixture salva: ${PASTA_FIXTURES}/${nome}.json`);
}

const simNao = (valor) => (valor ? "sim" : "não");
const resultados = [];
const fixtures = {};

console.log("Buscando os 10 livros na Open Library...\n");

for (const [indice, livro] of LIVROS.entries()) {
  try {
    const dados = await buscar(livro);
    const doc = dados.docs?.[0];
    const resultado = {
      numero: indice + 1,
      livro,
      apareceu: Boolean(doc),
      capa: Boolean(doc?.cover_i),
      paginas: doc?.number_of_pages_median ?? null,
      portugues: Boolean(doc?.language?.includes("por")),
      encontrado: doc ? `${doc.title} / ${(doc.author_name ?? []).join(", ")} (${doc.first_publish_year ?? "?"})` : "-",
    };
    resultados.push(resultado);

    // Guarda a primeira resposta de cada tipo: completa, incompleta e vazia.
    const tipo = !doc ? "vazia" : resultado.capa && resultado.paginas ? "completa" : "incompleta";
    fixtures[tipo] ??= dados;
  } catch (erro) {
    const motivo = erro.name === "TimeoutError" ? "tempo esgotado" : erro.message;
    resultados.push({ numero: indice + 1, livro, erro: motivo });
  }
  await esperar(PAUSA_MS);
}

if (!fixtures.vazia) {
  fixtures.vazia = await buscar(BUSCA_VAZIA);
}

console.log("| # | Livro | Tipo | Apareceu | Capa | Páginas | Edição em português | Encontrado como |");
console.log("|---|---|---|---|---|---|---|---|");
for (const r of resultados) {
  const nome = `${r.livro.titulo} (${r.livro.autor})`;
  if (r.erro) {
    console.log(`| ${r.numero} | ${nome} | ${r.livro.tipo} | erro: ${r.erro} | | | | |`);
    continue;
  }
  console.log(
    `| ${r.numero} | ${nome} | ${r.livro.tipo} | ${simNao(r.apareceu)} | ${simNao(r.capa)} | ${r.paginas ?? "não"} | ${simNao(r.portugues)} | ${r.encontrado} |`,
  );
}

const total = LIVROS.length;
const apareceram = resultados.filter((r) => r.apareceu).length;
const comCapa = resultados.filter((r) => r.apareceu && r.capa).length;
const comPaginas = resultados.filter((r) => r.apareceu && r.paginas).length;

console.log(`\nApareceram: ${apareceram}/${total}`);
console.log(`Com capa: ${comCapa}/${total}`);
console.log(`Com número de páginas: ${comPaginas}/${total}`);
console.log(
  comCapa >= META_COM_CAPA
    ? `\nDecisão pelo critério do issue: ${comCapa} com capa (meta: ${META_COM_CAPA}). A Open Library atende; não precisa do ADR-002.`
    : `\nDecisão pelo critério do issue: só ${comCapa} com capa (meta: ${META_COM_CAPA}). Abrir o ADR-002 (Google Books como segunda fonte).`,
);

console.log("\nSalvando as respostas reais para os testes futuros:");
for (const [tipo, dados] of Object.entries(fixtures)) {
  await salvarFixture(`busca-${tipo}`, dados);
}
