"use client";

import { useSearchParams } from "next/navigation";
import { anosDeConclusao, contarPorStatus, filtrarBacklog, type FiltrosDoBacklog as Filtros } from "@/domain/backlog/filtros";
import { consultaDosFiltros, filtrosDoEndereco } from "@/lib/backlog/filtros-no-endereco";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { contarPorMidia } from "@/lib/busca/tela";
import { useFuso } from "@/lib/fuso";
import { FiltrosDoBacklog } from "./FiltrosDoBacklog";
import { ListaDoBacklog } from "./ListaDoBacklog";

/**
 * O Backlog com os filtros (QL-04). Os filtros ficam no endereço e mudam com replaceState, que
 * o Next.js integra ao roteador: a lista se refaz na hora, sem pedir nada ao servidor, e a volta
 * da página do item encontra os filtros ligados. O ano é contado no fuso de quem usa.
 */
export function BacklogFiltrado({ itens }: { itens: readonly ItemDoBacklog[] }) {
  const filtros = filtrosDoEndereco(useSearchParams());
  const fuso = useFuso();

  // Sem nada no backlog, não há o que filtrar: a lista convida a buscar.
  if (itens.length === 0) return <ListaDoBacklog itens={itens} />;

  const visiveis = filtrarBacklog(itens, filtros, fuso);
  // Cada número diz quantos itens apareceriam ao escolher aquela opção, com os outros filtros.
  const contagemPorMidia = contarPorMidia(filtrarBacklog(itens, { ...filtros, midia: null }, fuso));
  const contagemPorStatus = contarPorStatus(filtrarBacklog(itens, { ...filtros, status: null }, fuso));
  const consulta = consultaDosFiltros(filtros);

  // Junta a mudança com o endereço de agora, e não com o do último desenho: um segundo toque
  // pode chegar antes de o endereço novo chegar à tela, e aí o primeiro filtro se perderia.
  function mudar(mudanca: Partial<Filtros>) {
    const atuais = filtrosDoEndereco(new URLSearchParams(window.location.search));
    window.history.replaceState(null, "", `/backlog${consultaDosFiltros({ ...atuais, ...mudanca })}`);
  }

  return (
    <div className="flex flex-col gap-4">
      <FiltrosDoBacklog
        filtros={filtros}
        contagemPorMidia={contagemPorMidia}
        contagemPorStatus={contagemPorStatus}
        anos={anosDeConclusao(itens, fuso)}
        aoMudar={mudar}
      />
      <p role="status" className="m-0 text-detalhe text-texto-2">
        {resumo(visiveis.length, itens.length)}
      </p>
      {visiveis.length > 0 ? (
        <ListaDoBacklog itens={visiveis} consulta={consulta} />
      ) : (
        <p className="nada-com-filtros">Nada por aqui com esses filtros.</p>
      )}
    </div>
  );
}

/** "8 itens", sem filtro que esconda algum; "3 de 8 itens", com. */
function resumo(visiveis: number, total: number): string {
  const itens = total === 1 ? "item" : "itens";
  return visiveis === total ? `${total} ${itens}` : `${visiveis} de ${total} ${itens}`;
}
