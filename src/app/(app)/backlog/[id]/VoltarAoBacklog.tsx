"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { consultaDosFiltros, filtrosDoEndereco } from "@/lib/backlog/filtros-no-endereco";

/**
 * O "← Backlog" da página do item. O card leva os filtros do Backlog no endereço, e a volta
 * os devolve, ligados como estavam (decisão de 06/12/2026). Só passam os filtros que existem.
 * Quem veio do card do Início (`?de=inicio`, QL-08) volta para o Início.
 */
export function VoltarAoBacklog() {
  const parametros = useSearchParams();
  if (parametros.get("de") === "inicio") {
    return (
      <Link href="/inicio" className="voltar-ao-backlog">
        <span aria-hidden="true">←</span> Início
      </Link>
    );
  }
  return <LinkDoBacklog consulta={consultaDosFiltros(filtrosDoEndereco(parametros))} />;
}

export function LinkDoBacklog({ consulta = "" }: { consulta?: string }) {
  return (
    <Link href={`/backlog${consulta}`} className="voltar-ao-backlog">
      <span aria-hidden="true">←</span> Backlog
    </Link>
  );
}
