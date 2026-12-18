// Adaptador da Open Library (livros) para o formato único da busca.
import { autoresSemRepeticao } from "../autores";
import type { FonteDaBusca } from "../buscar";
import { notaDoPublico } from "../nota";
import { palavras, temAVer } from "../relevancia";
import { EM_ALTA_POR_MIDIA, POR_FONTE, type FonteDoEmAlta, type ResultadoDaBusca } from "../resultado";
import { pedirJson, TEMPO_LIMITE } from "./pedir";

export type LivroDaOpenLibrary = {
  key: string;
  isbn?: string[];
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number | null;
  ratings_average?: number | null;
  ratings_count?: number | null;
  /** A edição que combina com a busca ("Duna", do "Dune" do Frank Herbert). */
  editions?: { docs: EdicaoDaOpenLibrary[] };
};

type EdicaoDaOpenLibrary = { key: string; title?: string; language?: string[] };

const API = "https://openlibrary.org/search.json";
const OPEN_LIBRARY = "https://openlibrary.org";
/**
 * Só os campos que a busca usa: a resposta completa da Open Library é bem maior. A edição
 * ("editions") é a que combina com a busca, para a regra das palavras buscadas e o título em
 * português. Ela só diz a língua se a língua for pedida.
 */
const CAMPOS =
  "key,title,author_name,first_publish_year,cover_i,ratings_average,ratings_count,editions,editions.key,editions.title,editions.language";
/** Entre as edições, prefere a em português. Não muda quais livros aparecem nem a ordem deles. */
const LINGUA = "pt";
const CAPA = "https://covers.openlibrary.org/b/id";
/** Pede o dobro dos que mostra: alguns livros saem pela regra das palavras buscadas. */
const PEDIDOS = POR_FONTE * 2;

/** Se o título, a edição que combina com a busca ou um autor tem alguma palavra buscada. */
function temAVerComOLivro(livro: LivroDaOpenLibrary, termo: string): boolean {
  const edicoes = livro.editions?.docs.map((edicao) => edicao.title) ?? [];
  return temAVer(termo, [livro.title, ...edicoes, ...(livro.author_name ?? [])]);
}

/** Converte a resposta de search.json para o formato único da busca, só com o que tem a ver com o termo. */
export function converterLivrosDaOpenLibrary(
  resposta: { docs: LivroDaOpenLibrary[] },
  termo: string,
): ResultadoDaBusca[] {
  const aparecem = resposta.docs.filter((livro) => temAVerComOLivro(livro, termo));
  return aparecem.slice(0, POR_FONTE).map(paraResultado);
}

/**
 * O título que aparece e o original: a obra fica guardada pelo título original ("三体"), e a edição
 * em português, quando existe, dá o título daqui ("O Problema dos Três Corpos"). Se um título só
 * completa o outro ("O Senhor dos Anéis: As Duas Torres"), fica o da obra, sem original.
 */
function titulosDoLivro(livro: LivroDaOpenLibrary): Pick<ResultadoDaBusca, "titulo" | "tituloOriginal"> {
  const edicao = livro.editions?.docs[0];
  const emPortugues = edicao?.language?.includes("por") ? edicao.title?.trim() : undefined;
  if (!emPortugues || umCompletaOOutro(emPortugues, livro.title)) return { titulo: livro.title, tituloOriginal: null };
  return { titulo: emPortugues, tituloOriginal: livro.title };
}

/** Se os dois títulos começam com as mesmas palavras, e um deles só acrescenta o resto. */
function umCompletaOOutro(um: string, outro: string): boolean {
  const [curto, longo] = [palavras(um), palavras(outro)].sort((a, b) => a.length - b.length);
  return curto.length > 0 && curto.every((palavra, posicao) => palavra === longo[posicao]);
}

export function paraResultado(livro: LivroDaOpenLibrary): ResultadoDaBusca {
  return {
    // A chave vem como "/works/OL893414W"; o id fica só com a parte final.
    id: `ol-${livro.key.split("/").pop()}`,
    midia: "livro",
    ...titulosDoLivro(livro),
    ano: livro.first_publish_year ?? null,
    // O primeiro autor, sem as repetições com e sem acento (spike S0-08).
    autoria: autoresSemRepeticao(livro.author_name)[0] ?? null,
    capa: livro.cover_i ? `${CAPA}/${livro.cover_i}-M.jpg` : null,
    nota: notaDoPublico(livro.ratings_average, livro.ratings_count, 5),
  };
}

/** Converte os livros em alta da semana (trending/weekly.json) para o formato único (QL-11). */
export function converterLivrosEmAltaDaOpenLibrary(resposta: { works: LivroDaOpenLibrary[] }): ResultadoDaBusca[] {
  return resposta.works.slice(0, EM_ALTA_POR_MIDIA).map(paraResultado);
}

/** As obras por termo ou pelo lote de ISBNs, sempre com o mesmo contato e prazo. */
export async function pedirObras(email: string, consulta: string, tempoLimite: number, comIsbn = false) {
  const fields = comIsbn ? CAMPOS + ",isbn" : CAMPOS;
  const parametros = new URLSearchParams({ q: consulta, fields, lang: LINGUA, limit: String(PEDIDOS) });
  const resposta = await pedirJson<{ docs: LivroDaOpenLibrary[] }>(`${API}?${parametros}`, {
    headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" },
  }, tempoLimite);
  if (!Array.isArray(resposta.docs)) throw new Error("Resposta de livros inválida da Open Library.");
  return resposta.docs.filter((obra) => /^\/works\/OL[0-9]+W$/.test(obra.key) && !!obra.title);
}

/** A busca de livros da Open Library, pronta para o orquestrador. */
export function fonteDeLivrosDaOpenLibrary(email: string, tempoLimite = TEMPO_LIMITE): FonteDaBusca {
  return async (termo) => converterLivrosDaOpenLibrary({ docs: await pedirObras(email, termo, tempoLimite) }, termo);
}

/** Os livros em alta da semana na Open Library (QL-11). */
export function emAltaDeLivrosDaOpenLibrary(email: string, tempoLimite = TEMPO_LIMITE, endereco = OPEN_LIBRARY): FonteDoEmAlta {
  return async () => {
    const resposta = await pedirJson<{ works: LivroDaOpenLibrary[] }>(`${endereco}/trending/weekly.json?limit=${PEDIDOS}`, {
      headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" },
    }, tempoLimite);
    return converterLivrosEmAltaDaOpenLibrary(resposta);
  };
}
