import type { FonteDaBusca } from "../buscar";
import { POR_FONTE, type ResultadoDaBusca } from "../resultado";
import { fonteDeLivrosDaOpenLibrary } from "./openlibrary";
import { pedirJson } from "./pedir";

type Volume = {
  id?: string;
  volumeInfo?: {
    title?: string;
    authors?: string[];
    publishedDate?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};

async function buscarVolumes(termo: string, chave: string): Promise<ResultadoDaBusca[]> {
  const parametros = new URLSearchParams({ q: termo, langRestrict: "pt", printType: "books", maxResults: String(POR_FONTE) });
  const resposta = await pedirJson<{ items?: Volume[] }>(`https://www.googleapis.com/books/v1/volumes?${parametros}`, {
    headers: { "X-Goog-Api-Key": chave },
  });
  return (resposta.items ?? []).flatMap(({ id, volumeInfo: info }) => {
    const titulo = info?.title?.trim();
    if (!id || !/^[A-Za-z0-9_-]+$/.test(id) || !titulo) return [];
    const ano = info?.publishedDate?.match(/^\d{4}/)?.[0];
    return [{
      id: `gb-${id}`, volumeGoogle: id, midia: "livro" as const, titulo, tituloOriginal: null,
      ano: ano ? Number(ano) : null, autoria: info?.authors?.[0]?.trim() || null,
      capa: info?.imageLinks?.thumbnail || info?.imageLinks?.smallThumbnail
        ? `https://books.google.com/books/content?id=${id}&printsec=frontcover&img=1&zoom=1` : null,
      nota: null,
    }];
  });
}

export function fonteDeLivros(email?: string, chave?: string): FonteDaBusca {
  return async (termo) => {
    if (!chave) {
      if (!email) throw new Error("Falta OPEN_LIBRARY_CONTACT_EMAIL. Veja o .env.example.");
      return fonteDeLivrosDaOpenLibrary(email)(termo);
    }
    const [obras, volumes] = await Promise.allSettled([
      email ? fonteDeLivrosDaOpenLibrary(email)(termo) : Promise.reject(),
      buscarVolumes(termo, chave),
    ]);
    if (obras.status === "rejected" && volumes.status === "rejected") throw new Error("As duas fontes de livros falharam.");
    return [...(obras.status === "fulfilled" ? obras.value : []), ...(volumes.status === "fulfilled" ? volumes.value : [])];
  };
}
