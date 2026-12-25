// Somente catálogos públicos. O cache da ficha não recebe sessão, anotações nem dados do backlog.
import { pedirJson, TEMPO_LIMITE } from "@/lib/busca/fontes/pedir";
import type { Midia } from "@/lib/busca/resultado";
import { noIgdb, noTmdb, notaDoIgdb, notaDoTmdb, type AmbienteDaNota, type NotaDoIgdb, type NotaDoTmdb } from "./nota-do-publico";

export type Detalhes = {
  autoria?: string;
  resumo?: string;
  generos?: string;
  complemento?: string;
  /** Duração do filme ou de um episódio, quando informada pelo catálogo. */
  minutos?: number;
  trailer?: string;
  creditos: [string, string][];
};

type Nome = { name?: string };
type Tela = NotaDoTmdb & {
  original_title?: string;
  original_name?: string;
  overview?: string;
  runtime?: number;
  genres?: Nome[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  episode_run_time?: number[];
  status?: string;
  created_by?: Nome[];
  networks?: Nome[];
  credits?: { cast?: Nome[]; crew?: (Nome & { job?: string })[] };
  videos?: { results?: { type?: string; site?: string; key?: string; official?: boolean }[] };
};
type Jogo = NotaDoIgdb[number] & {
  summary?: string;
  game_modes?: Nome[];
  platforms?: Nome[];
  genres?: Nome[];
  videos?: { video_id?: string; name?: string }[];
  involved_companies?: { publisher?: boolean; developer?: boolean; company?: Nome }[];
};

const nomes = (lista?: Nome[], maximo = 4, entre = ", ") =>
  lista?.map((p) => p.name?.trim()).filter(Boolean).slice(0, maximo).join(entre) || undefined;

/** Os gêneros que o TMDB deixa em inglês, mesmo com language=pt-BR. */
const GENEROS_SEM_TRADUCAO = new Map([
  ["Action & Adventure", "Ação e aventura"],
  ["Sci-Fi & Fantasy", "Ficção científica e fantasia"],
  ["War & Politics", "Guerra e política"],
  ["Kids", "Infantil"],
  ["News", "Notícias"],
  ["Soap", "Novela"],
]);
const emPortugues = (generos?: Nome[]) => generos?.map(({ name }) => ({ name: GENEROS_SEM_TRADUCAO.get(name ?? "") ?? name }));

function youtube(chave?: string) {
  return chave && /^[A-Za-z0-9_-]{11}$/.test(chave) ? "https://www.youtube.com/watch?v=" + chave : undefined;
}

function creditos(...pares: [string, string | undefined][]): [string, string][] {
  return pares.filter((p): p is [string, string] => !!p[1]?.trim());
}

export function dadosDaTela(d: Tela, serie: boolean): Detalhes {
  const equipe = (cargo: string) => nomes(d.credits?.crew?.filter((p) => p.job === cargo));
  const trailers = d.videos?.results?.filter((v) => v.type === "Trailer" && v.site === "YouTube" && youtube(v.key));
  const minutos = d.runtime;
  const duracao = minutos ? (minutos < 60 ? minutos + " min" : Math.floor(minutos / 60) + "h" + (minutos % 60 ? String(minutos % 60).padStart(2, "0") + "min" : "")) : undefined;
  const temporadas = d.number_of_seasons;
  const situacao = new Map([["Ended", "Encerrada"], ["Canceled", "Cancelada"], ["Returning Series", "Em exibição"], ["In Production", "Em produção"]]).get(d.status ?? "");
  const formato = [temporadas ? temporadas + (temporadas === 1 ? " temporada" : " temporadas") : null, situacao].filter(Boolean).join(" · ");
  return {
    autoria: serie ? nomes(d.created_by) : equipe("Director"),
    generos: nomes(emPortugues(d.genres), 3, " · "),
    resumo: d.overview?.trim(),
    complemento: serie ? formato : duracao,
    minutos: serie ? d.episode_run_time?.[0] : minutos,
    trailer: youtube((trailers?.find((v) => v.official) ?? trailers?.[0])?.key),
    creditos: creditos(
      ["Título original", d.original_title ?? d.original_name],
      ["Elenco", nomes(d.credits?.cast)],
      ["Trilha sonora", equipe("Original Music Composer")],
      ["Emissora original", nomes(d.networks)],
      ["Episódios", d.number_of_episodes ? String(d.number_of_episodes) : undefined],
      ["Duração por episódio", d.episode_run_time?.[0] ? d.episode_run_time[0] + " min" : undefined],
    ),
  };
}

export function dadosDoJogo(d: Jogo): Detalhes {
  const empresas = (funcao: "developer" | "publisher") =>
    nomes(d.involved_companies?.filter((p) => p[funcao]).map((p) => p.company ?? {}));
  const modos = d.game_modes?.map(({ name }) => ({
    name: name === "Single player" ? "Um jogador" : name === "Multiplayer" ? "Multijogador" : name === "Co-operative" ? "Cooperativo" : name,
  }));
  return {
    autoria: empresas("developer"),
    resumo: d.summary,
    generos: nomes(d.genres, 3, " · "),
    complemento: nomes(modos, 2, " · "),
    trailer: youtube(d.videos?.find((v) => /trailer/i.test(v.name ?? "") && youtube(v.video_id))?.video_id),
    creditos: creditos(["Publicação", empresas("publisher")], ["Plataformas", nomes(d.platforms, 12)]),
  };
}

type Ambiente = AmbienteDaNota & { GOOGLE_BOOKS_API_KEY?: string };
type Livro = {
  description?: string | { value?: string };
  subjects?: string[];
  categories?: string[];
  publisher?: string;
  industryIdentifiers?: { type: string; identifier: string }[];
};
export function dadosDoLivro(d: Livro): Detalhes {
  const resumo = typeof d.description === "string" ? d.description : d.description?.value;
  const isbn = d.industryIdentifiers?.find((i) => i.type === "ISBN_13") ?? d.industryIdentifiers?.find((i) => i.type === "ISBN_10");
  return {
    resumo: resumo?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
    generos: (d.categories ?? d.subjects)?.slice(0, 3).join(" · "),
    creditos: creditos(["Editora", d.publisher], ["ISBN", isbn?.identifier]),
  };
}

/** Um pedido traz também a nota no TMDB e no IGDB. Nos livros a nota tem fonte independente. */
export async function consultarDetalhes(id: string, midia: Midia, ambiente: Ambiente, prazo = TEMPO_LIMITE): Promise<{ dados: Detalhes; nota?: number | null }> {
  if (midia === "filme" || midia === "serie") {
    const numero = id.slice(("tmdb-" + midia + "-").length);
    if (!/^\d+$/.test(numero) || !id.startsWith("tmdb-" + midia + "-")) throw Error("Obra inválida");
    const serie = midia === "serie";
    const caminho = (serie ? "tv/" : "movie/") + numero + "?language=pt-BR&append_to_response=credits,videos";
    const resposta = await noTmdb<Tela>(caminho, ambiente, prazo);
    return { dados: dadosDaTela(resposta, serie), nota: notaDoTmdb(resposta) };
  }
  if (midia === "jogo") {
    if (!/^igdb-\d+$/.test(id)) throw Error("Jogo inválido");
    const jogos = await noIgdb<Jogo[]>(id, ambiente, prazo, true);
    return { dados: dadosDoJogo(jogos[0] ?? {}), nota: notaDoIgdb(jogos) };
  }
  if (/^ol-OL\d+W$/.test(id) && ambiente.OPEN_LIBRARY_CONTACT_EMAIL) {
    const endereco = (ambiente.OPEN_LIBRARY_URL ?? "https://openlibrary.org") + "/works/" + id.slice(3) + ".json";
    const obra = await pedirJson<Livro>(endereco, { headers: { "User-Agent": "QuestLog/0.1 (" + ambiente.OPEN_LIBRARY_CONTACT_EMAIL + ")" } }, prazo);
    return { dados: dadosDoLivro(obra) };
  }
  if (/^gb-[\w-]+$/.test(id) && ambiente.GOOGLE_BOOKS_API_KEY) {
    const endereco = "https://www.googleapis.com/books/v1/volumes/" + id.slice(3);
    const volume = await pedirJson<{ volumeInfo?: Livro }>(endereco, { headers: { "X-Goog-Api-Key": ambiente.GOOGLE_BOOKS_API_KEY } }, prazo);
    return { dados: dadosDoLivro(volume.volumeInfo ?? {}) };
  }
  return { dados: { creditos: [] } };
}
