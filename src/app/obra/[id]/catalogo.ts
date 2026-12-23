import { cacheLife } from "next/cache";
import { noTmdb, noIgdb } from "@/lib/backlog/nota-do-publico";
import { converterJogosDoIgdb, type JogoDoIgdb } from "@/lib/busca/fontes/igdb";
import { paraResultado, type LivroDaOpenLibrary } from "@/lib/busca/fontes/openlibrary";
import { pedirJson, TEMPO_LIMITE } from "@/lib/busca/fontes/pedir";
import type { ResultadoDaBusca, Midia } from "@/lib/busca/resultado";
import { ambienteDaNota } from "@/app/(app)/backlog/[id]/NotaDoPublico";

export function midiaDe(id: string): Midia | null {
  if (id.length > 160) return null;
  if (/^tmdb-filme-\d+$/.test(id)) return "filme";
  if (/^tmdb-serie-\d+$/.test(id)) return "serie";
  if (/^igdb-\d+$/.test(id)) return "jogo";
  if (/^(ol-OL\d+W|gb-[\w-]+)$/.test(id)) return "livro";
  return null;
}

type Tela = {
  vote_count?: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string;
  adult?: boolean;
};
type Volume = {
  volumeInfo?: { title?: string; authors?: string[]; publishedDate?: string; imageLinks?: { thumbnail?: string } };
};
function ano(data?: string) {
  return parseInt(data?.slice(0, 4) ?? "", 10) || null;
}

// Consulta só a fonte da obra. A existência de um item no backlog de terceiros é privada.
export async function doCatalogo(id: string): Promise<ResultadoDaBusca | null> {
  "use cache";
  cacheLife("hours");
  const midia = midiaDe(id),
    ambiente = ambienteDaNota();
  if (!midia) return null;
  if (midia === "jogo") {
    const jogos = await noIgdb<JogoDoIgdb[]>(id, ambiente, TEMPO_LIMITE, true);
    return converterJogosDoIgdb(jogos).find((j) => j.id === id && j.titulo) ?? null;
  }
  if (midia === "filme" || midia === "serie") {
    const tipo = midia === "serie" ? "tv" : "movie";
    const t = await noTmdb<Tela>(tipo + "/" + id.split("-")[2] + "?language=pt-BR", ambiente, TEMPO_LIMITE);
    const titulo = t.title || t.name;
    if (!titulo || t.adult) return null;
    const original = t.original_title || t.original_name;
    return {
      id,
      midia,
      titulo,
      tituloOriginal: original && original !== titulo ? original : null,
      ano: ano(t.release_date || t.first_air_date),
      autoria: null,
      capa: t.poster_path ? "https://image.tmdb.org/t/p/w342" + t.poster_path : null,
      nota: null,
    };
  }
  if (id.startsWith("ol-") && ambiente.OPEN_LIBRARY_CONTACT_EMAIL) {
    const key = "/works/" + id.slice(3);
    const params = new URLSearchParams({
      q: "key:" + key,
      fields: "key,title,author_name,first_publish_year,cover_i",
      limit: "1",
    });
    const r = await pedirJson<{ docs: LivroDaOpenLibrary[] }>(
      (ambiente.OPEN_LIBRARY_URL ?? "https://openlibrary.org") + "/search.json?" + params,
      { headers: { "User-Agent": "QuestLog/0.1 (" + ambiente.OPEN_LIBRARY_CONTACT_EMAIL + ")" } },
      TEMPO_LIMITE,
    );
    const livro = r.docs?.find((d) => d.key === key && d.title);
    return livro ? paraResultado(livro) : null;
  }
  if (id.startsWith("gb-") && process.env.GOOGLE_BOOKS_API_KEY) {
    const v = id.slice(3);
    const { volumeInfo: t } = await pedirJson<Volume>(
      "https://www.googleapis.com/books/v1/volumes/" + v,
      { headers: { "X-Goog-Api-Key": process.env.GOOGLE_BOOKS_API_KEY } },
      TEMPO_LIMITE,
    );
    if (t?.title)
      return {
        id,
        midia,
        titulo: t.title,
        tituloOriginal: null,
        ano: ano(t.publishedDate),
        autoria: t.authors?.join(", ") || null,
        capa: t.imageLinks?.thumbnail
          ? "https://books.google.com/books/content?id=" + v + "&printsec=frontcover&img=1&zoom=1"
          : null,
        nota: null,
        volumeGoogle: v,
      };
  }
  return null;
}
