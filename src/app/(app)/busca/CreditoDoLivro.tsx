import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import "./Resultados.css";

/** O link externo é separado de adicionar, escolher o status e abrir a ficha. */
export function CreditoDoLivro({ resultado, tabIndex }: { resultado: ResultadoDaBusca; tabIndex?: number }) {
  const volume = resultado.volumeGoogle;
  if (!volume) return null;
  return (
    <span className="credito-do-livro">
      <a
        href={`https://books.google.com/books?id=${encodeURIComponent(volume)}`}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={tabIndex}
        aria-label={`Google Books: ${resultado.titulo} (abre em outra aba)`}
      >
        Google Books
      </a>
      {/* A marca oficial não passa pelo otimizador. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="https://www.google.com/images/poweredby_transparent/poweredby_FFFFFF.gif" alt="Powered by Google" referrerPolicy="no-referrer" />
    </span>
  );
}
