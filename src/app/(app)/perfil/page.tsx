import type { Metadata } from "next";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { sair } from "../acoes";
import { EmConstrucao } from "../EmConstrucao";

export const metadata: Metadata = { title: "Perfil · Quest Log" };

export default function PaginaPerfil() {
  return (
    <>
      <EmConstrucao titulo="Seu perfil">
        Seu nível, seus números e as conquistas que você já desbloqueou.
      </EmConstrucao>
      {/* No celular, o Sair fica aqui dentro (S2-02). No computador, ele está na barra de cima. */}
      <form action={sair} className="mx-auto mt-10 w-full max-w-[1160px] md:hidden">
        <Botao type="submit" variante="secundario">
          <Icone nome="sair" />
          Sair
        </Botao>
      </form>
    </>
  );
}
