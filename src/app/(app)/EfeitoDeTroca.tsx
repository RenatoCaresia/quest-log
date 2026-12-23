"use client";

import { usePathname } from "next/navigation";
import { useState, type CSSProperties, type ReactNode } from "react";
import { telaDaRota } from "@/lib/navegacao/barra";
import { INFO_DAS_TELAS } from "./telas";

/**
 * O efeito de fita VHS em toda troca de tela (S2-02, docs/identidade-visual.md, "Troca de
 * tela"): a faixa de tracking desce, o "▶ PLAY" pisca no canto e as letras ficam por um
 * instante com o eco separado. Não toca na primeira página aberta, só nas trocas. Quem pede
 * para reduzir movimento não vê nada disso (as regras estão em globals.css).
 */
export function EfeitoDeTroca({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  // Guarda a página anterior para perceber a troca ainda durante a renderização,
  // sem esperar um efeito: assim o efeito começa junto com a tela nova.
  const [anterior, setAnterior] = useState(caminho);
  const [vez, setVez] = useState(0);
  if (caminho !== anterior) {
    setAnterior(caminho);
    setVez(vez + 1);
  }

  const tela = telaDaRota(caminho);
  const estilo = { "--cor-da-tela": tela ? INFO_DAS_TELAS[tela].cor : "var(--color-creme)" } as CSSProperties;
  // Duas classes iguais que se alternam: trocar o nome da animação faz o navegador tocá-la de novo.
  const sintonia = vez === 0 ? "" : vez % 2 === 1 ? "sintonia-a" : "sintonia-b";

  return (
    // O tremor passa 2 px da lateral: sem o corte, a página alarga e o celular encolhe tudo por um instante.
    <div style={estilo} className="flex flex-1 flex-col overflow-x-clip">
      {vez > 0 && (
        <>
          <span key={`faixa-${vez}`} aria-hidden="true" className="faixa-de-tracking" />
          <span key={`play-${vez}`} aria-hidden="true" className="osd-play">
            ▶ PLAY
          </span>
        </>
      )}
      <div className={`flex flex-1 flex-col ${sintonia}`}>{children}</div>
    </div>
  );
}
