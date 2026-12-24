"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Pede a página de novo ao servidor, sem recarregar o app. */
export function TentarDeNovo() {
  const { refresh } = useRouter();
  const [tentando, iniciar] = useTransition();
  return (
    <button type="button" className="botao botao-principal" aria-disabled={tentando} onClick={() => iniciar(refresh)}>
      {tentando ? "Tentando…" : "Tentar de novo"}
    </button>
  );
}
