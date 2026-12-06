"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { consultaDosFiltros, filtrosDoEndereco } from "@/lib/backlog/filtros-no-endereco";

/**
 * O "← Backlog" da página do item. O card leva os filtros do Backlog no endereço, e a volta
 * os devolve, ligados como estavam (decisão de 06/12/2026). Só passam os filtros que existem.
 */
export function VoltarAoBacklog() {
  return <LinkDoBacklog consulta={consultaDosFiltros(filtrosDoEndereco(useSearchParams()))} />;
}

export function LinkDoBacklog({ consulta = "" }: { consulta?: string }) {
  return (
    <Link href={`/backlog${consulta}`} className="voltar-ao-backlog">
      <span aria-hidden="true">←</span> Backlog
    </Link>
  );
}
