import type { Metadata } from "next";
import { EmConstrucao } from "../EmConstrucao";

export const metadata: Metadata = { title: "Perfil · Quest Log" };

export default function PaginaPerfil() {
  return (
    <EmConstrucao titulo="Seu perfil">
      Seu nível, seus números e as conquistas que você já desbloqueou.
    </EmConstrucao>
  );
}
