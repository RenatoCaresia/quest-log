"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { linhaQueSeVe, retomadaNoCard, rotuloDoCardDoInicio } from "@/lib/inicio/tela";
import { CapaVhs } from "../busca/CapaVhs";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { StatusComData, useTextoDoStatus } from "../backlog/StatusComData";

/**
 * "Continue de onde parou" (QL-08, versão B de 08/12/2026): até 4 títulos em andamento, do
 * começado há mais tempo. Cada card abre a ficha, onde o progresso muda; o Início não conclui.
 * No celular, um card por linha; no computador, lado a lado.
 */
export function ContinueDeOndeParou({ itens }: { itens: readonly ItemDoBacklog[] }) {
  return (
    <section aria-labelledby="continue-de-onde-parou" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="continue-de-onde-parou" className="m-0 text-subtitulo font-bold">
          Continue de onde parou
        </h2>
        <Link href="/backlog?status=em_andamento" className="aviso-da-busca-botao inline-flex items-center">
          Ver backlog
        </Link>
      </div>
      <ul className="cards-do-inicio">
        {itens.map((item) => (
          <CardDoInicio key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

function CardDoInicio({ item }: { item: ItemDoBacklog }) {
  const retomada = retomadaNoCard(item.progresso);
  const estilo = { "--cor-da-midia": INFO_DAS_MIDIAS[item.midia].cor } as CSSProperties;
  return (
    <li className="card-do-inicio" style={estilo}>
      {/* O desenho é só visual; o link cobre o card e tem o nome com o que se vê. */}
      <Link href={`/backlog/${item.id}?de=inicio`} className="card-do-inicio-link">
        <span className="sr-only">
          <RotuloDoCard item={item} />
        </span>
      </Link>
      <CapaVhs resultado={item} />
      <span aria-hidden="true" className="card-do-inicio-texto">
        <span className="card-do-inicio-titulo">{item.titulo}</span>
        {retomada?.linhas.map((linha, posicao) => (
          <span key={posicao} className={posicao === 0 ? "card-do-inicio-onde" : "card-do-inicio-proximo"}>
            {linhaQueSeVe(linha)}
          </span>
        ))}
        {retomada?.barra != null && (
          <span className="progresso-barra progresso-barra-fina">
            <span className="progresso-barra-cheia" style={{ width: `${retomada.barra}%` }} />
          </span>
        )}
        <span className="card-do-inicio-status">
          <StatusComData item={item} />
        </span>
      </span>
    </li>
  );
}

function RotuloDoCard({ item }: { item: ItemDoBacklog }) {
  return <>{rotuloDoCardDoInicio(item.titulo, item.progresso, useTextoDoStatus(item))}</>;
}
