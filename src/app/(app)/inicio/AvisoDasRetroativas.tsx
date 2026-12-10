"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PlacaDeConquista } from "@/components/PlacaDeConquista";
import { verAsRetroativas } from "@/lib/conquistas/acoes";
import type { AvisoDasRetroativas as Aviso } from "@/lib/conquistas/tela";

/**
 * "Você já tinha 2 conquistas", com o XP que elas deram, as placas e o "Ver no Perfil"
 * (docs/features/ql-06-conquistas.feature). Ao aparecer, o aviso conta como visto: na próxima
 * visita, ele some, sem nada para fechar (decidido em 10/12/2026). As placas são só desenho; o
 * leitor de tela ouve os nomes no lugar delas.
 */
export function AvisoDasRetroativas({ aviso, ver = verAsRetroativas }: { aviso: Aviso; ver?: () => Promise<void> }) {
  useEffect(() => {
    ver().catch(() => {});
  }, [ver]);
  return (
    <div className="aviso-de-xp" data-sinal="ganhou">
      <p className="m-0">
        <strong className="aviso-de-xp-numero">{aviso.titulo}</strong>
        <span className="sr-only">, </span>
        <span className="block">{aviso.xp}</span>
        <span className="sr-only">: {aviso.nomes}</span>
      </p>
      <ul aria-hidden="true" className="aviso-das-retroativas-placas">
        {aviso.conquistas.map((conquista) => (
          <li key={conquista}>
            <PlacaDeConquista conquista={conquista} desbloqueada pequena />
          </li>
        ))}
      </ul>
      <Link href="/perfil" className="aviso-de-conquistas-link">
        Ver no Perfil
      </Link>
    </div>
  );
}
