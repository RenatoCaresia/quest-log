import type { FonteDaBusca } from "../buscar";
import { POR_FONTE, type ResultadoDaBusca } from "../resultado";
import { formatosDoIsbn } from "../isbn";
import { temAVer } from "../relevancia";
import { semAcento } from "../texto";
import { juntarLivros } from "../livros";
import { converterLivrosDaOpenLibrary, fonteDeLivrosDaOpenLibrary, paraResultado, pedirObras, type LivroDaOpenLibrary } from "./openlibrary";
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
    // O endereço pode aparecer no diagnóstico de rede do servidor.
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
      id: `gb-${id}`,
      volumeGoogle: id,
      midia: "livro",
      titulo,
      tituloOriginal: null,
      ano: ano ? Number(ano) : null,
      autoria: info?.authors?.[0]?.trim() || null,
      // Nunca repassar a URL recebida. O servidor do card só busca a capa neste formato.
      capa: info?.imageLinks?.thumbnail || info?.imageLinks?.smallThumbnail
        ? `https://books.google.com/books/content?id=${id}&printsec=frontcover&img=1&zoom=1` : null,
      nota: null,
    };
    return [{ livro, codigos }];
  });
}

function ligarPorIsbn({ livro, codigos }: Edicao, obras: LivroDaOpenLibrary[]): ResultadoDaBusca {
  const candidatas = obras.filter((obra) =>
    Array.isArray(obra.isbn) && obra.isbn.some((isbn) => codigos.includes(isbn.replace(/[\s-]/g, "").toUpperCase())),
  );
  if (candidatas.length !== 1) return livro;
  const original = paraResultado(candidatas[0]);
  const tituloOriginal = original.tituloOriginal ?? original.titulo;
  return {
    ...original,
    volumeGoogle: livro.volumeGoogle,
    titulo: livro.titulo,
    capa: livro.capa ?? original.capa,
    autoria: original.autoria ?? livro.autoria,
    tituloOriginal: semAcento(tituloOriginal) === semAcento(livro.titulo) ? null : tituloOriginal,
  };
}

export function fonteDeLivros(email?: string, chave?: string, prazo = TEMPO_LIMITE): FonteDaBusca {
  return async (termo) => {
    if (!chave) {
      if (!email) throw new Error("Falta OPEN_LIBRARY_CONTACT_EMAIL. Veja o .env.example.");
      return fonteDeLivrosDaOpenLibrary(email, prazo)(termo);
    }
    const inicio = performance.now();
    const [obras, volumes] = await Promise.allSettled([
      email ? pedirObras(email, termo, prazo, true) : Promise.reject(new Error("Falta o contato da Open Library.")),
      buscarVolumes(termo, chave, prazo),
    ]);
    if (obras.status === "rejected" && volumes.status === "rejected") throw new Error("As duas fontes de livros falharam.");
    const docs = obras.status === "fulfilled" ? obras.value : [];
    const encontradas = converterLivrosDaOpenLibrary({ docs }, termo);
    if (volumes.status === "rejected") return encontradas;

    // Um lote para todas as edições, sem renovar os cinco segundos da busca.
    const isbns = [...new Set(volumes.value.flatMap((edicao) => edicao.codigos))];
    const restante = Math.floor(prazo - (performance.now() - inicio));
    const lote = email && obras.status === "fulfilled" && isbns.length > 0 && restante > 0
      ? await pedirObras(email, `isbn:(${isbns.join(" OR ")})`, restante, true).catch(() => [])
      : [];
    const porIsbn = new Map([...lote, ...docs].map((obra) => [obra.key, obra]));
    const candidatas = [...porIsbn.values()];
    const relevantes = volumes.value
      .map((edicao) => ligarPorIsbn(edicao, candidatas))
      .filter((livro) => temAVer(termo, [livro.titulo, livro.tituloOriginal, livro.autoria]));
    return juntarLivros(encontradas, relevantes);
  };
}
