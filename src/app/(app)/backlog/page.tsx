import type { Metadata } from "next";
import { EmConstrucao } from "../EmConstrucao";

export const metadata: Metadata = { title: "Backlog · Quest Log" };

export default function PaginaBacklog() {
  return (
    <EmConstrucao titulo="Backlog">
      Tudo o que você quer ver, ler e jogar, com filtros por mídia e por status.
    </EmConstrucao>
  );
}
