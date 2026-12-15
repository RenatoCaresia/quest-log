"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { ANCORA_DO_CARD, cardDoInicio, linhaQueSeVe, rotuloDoCardDoInicio } from "@/lib/inicio/tela";
import { INFO_DAS_MIDIAS } from "../busca/midias";

/**
 * "Em andamento" no Início em lista (QL-08, decidido em 14/12/2026): até 4 títulos, do começado,
 * retomado ou avançado por último. O primeiro vem em destaque, com a capa maior e o fundo tingido
 * pela cor da mídia; os outros, em linhas compactas. Cada card abre a ficha, onde o progresso muda;
 * o Início não conclui. Na volta da ficha, o foco volta ao card de onde a pessoa saiu.
 */
export function EmAndamentoNoInicio({ itens }: { itens: readonly ItemDoBacklog[] }) {
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ancora = decodeURIComponent(window.location.hash.slice(1));
    if (!ancora.startsWith(ANCORA_DO_CARD)) return;
    const id = ancora.slice(ANCORA_DO_CARD.length);
    const link = [...(lista.current?.querySelectorAll<HTMLAnchorElement>("[data-card]") ?? [])].find((um) => um.dataset.card === id);
    link?.focus();
    // A âncora já fez o que tinha de fazer: recarregar a página não deve levar o foco de novo.
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }, []);

  return (
    <section aria-labelledby="em-andamento" className="secao-do-inicio">
      <div className="cabecalho-do-inicio">
        <h2 id="em-andamento" className="m-0 text-subtitulo font-bold">
          Em andamento
        </h2>
        <Link href="/backlog?status=em_andamento" className="link-do-inicio">
          Ver backlog
          <Icone nome="avancar" tamanho={14} />
        </Link>
      </div>
      <ul ref={lista} className="lista-do-inicio">
        {itens.map((item, posicao) => (
          <CardDoInicio key={item.id} item={item} destaque={posicao === 0} />
        ))}
      </ul>
    </section>
  );
}

function CardDoInicio({ item, destaque }: { item: ItemDoBacklog; destaque: boolean }) {
  const info = INFO_DAS_MIDIAS[item.midia];
  const completo = cardDoInicio(item);
  // As linhas compactas mostram só a linha em destaque e a barra, como no modelo.
  const card = destaque ? completo : { ...completo, abaixo: null };
  const estilo = { "--cor-da-midia": info.cor } as CSSProperties;
  return (
    <li className="card-do-inicio" data-destaque={destaque || undefined} data-com-barra={card.barra !== null || undefined} style={estilo}>
      {/* O desenho é só visual; o link cobre o card e tem o nome com o que se vê. */}
      <Link href={`/backlog/${item.id}?de=inicio`} className="card-do-inicio-link" data-card={item.id}>
        <span className="sr-only">{rotuloDoCardDoInicio(item.titulo, info.nome, card)}</span>
      </Link>
      <span aria-hidden="true" className="capa-do-inicio">
        {item.capa ? (
          // As fontes já mandam a capa pronta, como na capa VHS.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.capa} alt="" loading="lazy" decoding="async" draggable={false} />
        ) : (
          <IconeDaMidia midia={item.midia} tamanho={destaque ? 32 : 20} />
        )}
      </span>
      <span aria-hidden="true" className="card-do-inicio-texto">
        <span className="card-do-inicio-midia">
          <IconeDaMidia midia={item.midia} tamanho={16} />
          {info.nome}
        </span>
        <span className="card-do-inicio-titulo">{item.titulo}</span>
        <span className="card-do-inicio-onde">{linhaQueSeVe(card.destaque)}</span>
        {card.abaixo && <span className="card-do-inicio-abaixo">{linhaQueSeVe(card.abaixo)}</span>}
        {card.barra !== null && (
          <span className="barra-do-inicio">
            <span style={{ width: `${card.barra}%` }} />
          </span>
        )}
      </span>
      <Icone nome="avancar" tamanho={18} className="card-do-inicio-seta" />
    </li>
  );
}
