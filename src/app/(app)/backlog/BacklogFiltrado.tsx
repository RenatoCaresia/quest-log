"use client";

import { useSearchParams } from "next/navigation";
import { anosDeConclusao, contarPorStatus, filtrarBacklog, SEM_FILTROS, type FiltrosDoBacklog as Filtros } from "@/domain/backlog/filtros";
import { consultaDosFiltros, filtrosDoEndereco } from "@/lib/backlog/filtros-no-endereco";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { contarPorMidia } from "@/lib/busca/tela";
import { useFuso } from "@/lib/fuso";
import { FiltrosDoBacklog } from "./FiltrosDoBacklog";
import { ListaDoBacklog } from "./ListaDoBacklog";
import { useVoltaDaFicha } from "./useVoltaDaFicha";

/**
 * O Backlog com os filtros (QL-04). Os filtros ficam no endereço e mudam com replaceState, que
 * o Next.js integra ao roteador: a lista se refaz na hora, sem pedir nada ao servidor, e a volta
 * da página do item encontra os filtros ligados, e a lista no mesmo ponto. O ano é contado no fuso
 * de quem usa.
 */
export function BacklogFiltrado({ itens }: { itens: readonly ItemDoBacklog[] }) {
  const filtros = filtrosDoEndereco(useSearchParams());
  const fuso = useFuso();
  const { area, aoAbrirAFicha } = useVoltaDaFicha<HTMLDivElement>();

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

  function limpar() {
    mudar(SEM_FILTROS);
    // O botão some com a lista vazia: o foco vai para o primeiro filtro, que fica.
    area.current?.querySelector<HTMLElement>(".filtro-da-busca-tudo")?.focus();
  }

  return (
    <div ref={area} className="flex flex-col gap-4">
      <FiltrosDoBacklog
        filtros={filtros}
        contagemPorMidia={contagemPorMidia}
        contagemPorStatus={contagemPorStatus}
        anos={anosDeConclusao(itens, fuso)}
        resumo={resumo(visiveis.length, itens.length)}
        aoMudar={mudar}
      />
      {visiveis.length > 0 ? (
        <ListaDoBacklog itens={visiveis} consulta={consulta} aoAbrirAFicha={aoAbrirAFicha} />
      ) : (
        <div className="nada-com-filtros">
          <p className="m-0">Nada por aqui com esses filtros.</p>
          <button type="button" className="botao botao-secundario" onClick={limpar}>
            Limpar filtros
          </button>
        </div>
      )}
    </div>
  );
}

/** "8 itens", sem filtro que esconda algum; "3 de 8 itens", com. */
function resumo(visiveis: number, total: number): string {
  const itens = total === 1 ? "item" : "itens";
  return visiveis === total ? `${total} ${itens}` : `${visiveis} de ${total} ${itens}`;
}
