"use client";

import { ErroDaPagina, type ErroDoNext } from "@/components/ErroDaPagina";

/** Fora do app, a página inteira. Dentro dele, (app)/error.tsx mantém a barra. */
export default function Erro(erro: ErroDoNext) {
  return (
    <main className="flex flex-1">
      <ErroDaPagina {...erro} />
    </main>
  );
}
