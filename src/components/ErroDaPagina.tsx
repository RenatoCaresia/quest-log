"use client";

import { useEffect } from "react";
import { TelaDeErro } from "./TelaDeErro";

export type ErroDoNext = { error: unknown; retry: () => void };

/** Quando uma página quebra: o Next refaz só ela, sem recarregar o app. */
export function ErroDaPagina({ error, retry }: ErroDoNext) {
  useEffect(() => {
    console.error("[Página] quebrou", error);
  }, [error]);
  return (
    <TelaDeErro titulo="A fita enroscou" texto="Esta tela não abriu. O que você já salvou continua salvo.">
      <button type="button" className="botao botao-principal" onClick={retry}>
        Tentar de novo
      </button>
    </TelaDeErro>
  );
}
