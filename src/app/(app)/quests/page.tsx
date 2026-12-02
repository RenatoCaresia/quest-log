import type { Metadata } from "next";
import { EmConstrucao } from "../EmConstrucao";

export const metadata: Metadata = { title: "Quests · Quest Log" };

export default function PaginaQuests() {
  return (
    <EmConstrucao titulo="Quests e metas">
      Desafios com prazo e metas do ano, que dão XP quando você completa.
    </EmConstrucao>
  );
}
