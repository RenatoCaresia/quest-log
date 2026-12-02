import type { Metadata } from "next";
import { EmConstrucao } from "../EmConstrucao";

export const metadata: Metadata = { title: "Início · Quest Log" };

export default function PaginaInicio() {
  return (
    <EmConstrucao titulo="Início">
      O que você está vendo, lendo e jogando agora, as quests ativas e a meta do ano.
    </EmConstrucao>
  );
}
