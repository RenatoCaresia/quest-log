"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { ID_DO_HISTORICO, tituloDoHistorico } from "@/lib/quests/tela";

/**
 * As quests que terminaram, recolhidas (decidido em 15/12/2026): a tela começa pelo que está
 * ativo. Quem chega pelo "Ver em Quests", logo depois de completar uma, já encontra o histórico
 * aberto: o endereço traz "#historico".
 */
export function Historico({ quantas, children }: { quantas: number; children: ReactNode }) {
  const detalhes = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (window.location.hash !== `#${ID_DO_HISTORICO}` || !detalhes.current) return;
    detalhes.current.open = true;
    detalhes.current.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <details ref={detalhes} id={ID_DO_HISTORICO} className="historico-de-quests">
      <summary>
        {tituloDoHistorico(quantas)}
        <Icone nome="abrir" tamanho={16} />
      </summary>
      {children}
    </details>
  );
}
