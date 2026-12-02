import type { Metadata } from "next";
import { EmConstrucao } from "../EmConstrucao";

export const metadata: Metadata = { title: "Busca · Quest Log" };

export default function PaginaBusca() {
  return (
    <EmConstrucao titulo="Busca">
      Encontre filmes, séries, jogos e livros para adicionar ao seu backlog.
    </EmConstrucao>
  );
}
