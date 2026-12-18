import type { FonteDaBusca } from "../buscar";
import { POR_FONTE, type ResultadoDaBusca } from "../resultado";
import { formatosDoIsbn } from "../isbn";
import { temAVer } from "../relevancia";
import { juntarLivros } from "../livros";
import { fonteDeLivrosDaOpenLibrary, paraResultado, pedirObras, type LivroDaOpenLibrary } from "./openlibrary";
import { pedirJson, TEMPO_LIMITE } from "./pedir";

type Volume = {
  id?: string;
  volumeInfo?: {
    title?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    authors?: string[];
    publishedDate?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};

type Edicao = { livro: ResultadoDaBusca; codigos: string[] };

async function buscarVolumes(termo: string, chave: string, prazo: number): Promise<Edicao[]> {
  const parametros = new URLSearchParams({ q: termo, langRestrict: "pt", printType: "books", maxResults: String(POR_FONTE) });
  const resposta = await pedirJson<{ items?: Volume[] }>(`https://www.googleapis.com/books/v1/volumes?${parametros}`, {
    headers: { "X-Goog-Api-Key": chave },
  }, prazo);
  return (resposta.items ?? []).flatMap(({ id, volumeInfo: info }) => {
    const titulo = info?.title?.trim();
    if (!id || !/^[A-Za-z0-9_-]+$/.test(id) || !titulo) return [];
    const ano = info?.publishedDate?.match(/^\d{4}/)?.[0];
    const codigos = (info?.industryIdentifiers ?? []).flatMap(({ type, identifier }) =>
      (type === "ISBN_10" || type === "ISBN_13") && identifier ? formatosDoIsbn(identifier) : [],
    );
    const livro: ResultadoDaBusca = {
      id: `gb-${id}`, volumeGoogle: id, midia: "livro" as const, titulo, tituloOriginal: null,
      ano: ano ? Number(ano) : null, autoria: info?.authors?.[0]?.trim() || null,
      capa: info?.imageLinks?.thumbnail || info?.imageLinks?.smallThumbnail
        ? `https://books.google.com/books/content?id=${id}&printsec=frontcover&img=1&zoom=1` : null,
      nota: null,
    };
    return [{ livro, codigos }];
  });
}

function ligarPorIsbn({ livro, codigos }: Edicao, obras: LivroDaOpenLibrary[]): ResultadoDaBusca {
  const candidatas = obras.filter((obra) => obra.isbn?.some((isbn) => codigos.includes(isbn)));
  if (candidatas.length !== 1) return livro;
  const original = paraResultado(candidatas[0]);
  return {
    ...original, volumeGoogle: livro.volumeGoogle, titulo: livro.titulo, capa: livro.capa ?? original.capa,
    tituloOriginal: original.titulo === livro.titulo ? original.tituloOriginal : original.titulo,
  };
}

export function fonteDeLivros(email?: string, chave?: string, prazo = TEMPO_LIMITE): FonteDaBusca {
  return async (termo) => {
    if (!chave) {
      if (!email) throw new Error("Falta OPEN_LIBRARY_CONTACT_EMAIL. Veja o .env.example.");
      return fonteDeLivrosDaOpenLibrary(email)(termo);
    }
    const inicio = performance.now();
    const [obras, volumes] = await Promise.allSettled([
      email ? fonteDeLivrosDaOpenLibrary(email, prazo)(termo) : Promise.reject(),
      buscarVolumes(termo, chave, prazo),
    ]);
    if (obras.status === "rejected" && volumes.status === "rejected") throw new Error("As duas fontes de livros falharam.");
    const encontradas = obras.status === "fulfilled" ? obras.value : [];
    if (volumes.status === "rejected") return encontradas;

    // Um lote para todas as edições, sem renovar os cinco segundos da busca.
    const isbns = [...new Set(volumes.value.flatMap((edicao) => edicao.codigos))];
    const restante = Math.floor(prazo - (performance.now() - inicio));
    const porIsbn = email && obras.status === "fulfilled" && isbns.length && restante > 0
      ? await pedirObras(email, `isbn:(${isbns.join(" OR ")})`, restante, true).catch(() => [])
      : [];
    const relevantes = volumes.value
      .map((edicao) => ligarPorIsbn(edicao, porIsbn))
      .filter((livro) => temAVer(termo, [livro.titulo, livro.tituloOriginal, livro.autoria]));
    return juntarLivros(encontradas, relevantes);
  };
}
