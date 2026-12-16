"use client";

import { TRACO_DOS_ICONES } from "@/components/Icone";
import { escolherSom, useSomLigado } from "@/lib/som/preferencia";
import { liberarOSom, som } from "@/lib/som/som";

/**
 * Liga e desliga o som, ali mesmo onde ele toca: no canto da comemoração e, sem ela, na linha da "Sua
 * nota". A escolha vale para os dois e fica guardada no aparelho.
 */
export function BotaoDoSom() {
  const ligado = useSomLigado();
  function trocar() {
    escolherSom(!ligado);
    som.calar();
    if (!ligado) {
      liberarOSom();
      som.aviso();
    }
  }
  return (
    <button type="button" className="botao-do-som" aria-label="Som" aria-pressed={ligado} onClick={trocar}>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={TRACO_DOS_ICONES} strokeLinejoin="round" strokeLinecap="round">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
        <path d={ligado ? "M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.5a8 8 0 0 1 0 11" : "M16 9.8l4.5 4.4M20.5 9.8L16 14.2"} />
      </svg>
    </button>
  );
}
