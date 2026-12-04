"use client";

import Link from "next/link";
import { useState, type FocusEvent, type KeyboardEvent } from "react";
import type { EstadoDaBusca } from "@/lib/busca/espera";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { anuncioDaBusca, avisoForaDoAr, contarPorMidia, proximoFiltro } from "@/lib/busca/tela";
import { AcaoDaCapa } from "./AcaoDaCapa";
import { CapaVhs } from "./CapaVhs";
import { MIDIAS } from "./midias";
import { AvisoDaBusca, FiltrosDeMidia, PrateleiraVazia, TEXTOS_DA_BUSCA } from "./PecasDaBusca";

/** Quantas capas cabem na prateleira; o resto fica no "Ver todas". */
export const CAPAS_NA_PRATELEIRA = 8;

type Props = {
  id: string;
  termo: string;
  estado: EstadoDaBusca;
  resposta: RespostaDaBusca | null;
  aoTentarDeNovo: () => void;
  /** O Esc: fecha e devolve o foco ao campo. */
  aoFechar: () => void;
  /** O "Ver todas" leva para a página de Busca, então só fecha. */
  aoVerTodas: () => void;
  /** O status de cada resultado no backlog, ou null (QL-03). */
  statusDe: (id: string) => StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
};

/** As setas, o Home e o End andam entre as capas; devolve a capa que deve receber o foco. */
function capaDaTecla(tecla: string, capas: HTMLElement[], atual: number): HTMLElement | null {
  if (tecla === "ArrowRight") return capas[Math.min(capas.length - 1, atual + 1)];
  if (tecla === "ArrowLeft") return capas[Math.max(0, atual - 1)];
  if (tecla === "Home") return capas[0];
  if (tecla === "End") return capas[capas.length - 1];
  return null;
}

/**
 * A prateleira que desce da estante no computador (QL-02): até 8 capas de lado, uma
 * encostada na outra. A capa com o mouse ou o foco sai da prateleira, e as vizinhas se
 * afastam e escurecem. Critérios em docs/features/ql-02-busca.feature.
 */
export function PrateleiraDeCapas(props: Props) {
  const { id, termo, estado, resposta, aoTentarDeNovo, aoFechar, aoVerTodas, statusDe, aoAdicionar } = props;
  const [filtro, setFiltro] = useState<Midia | null>(null);
  const [emDestaque, setEmDestaque] = useState(-1);
  // O filtro vale para uma busca só: quando chega outra resposta, volta a mostrar tudo.
  const [respostaDoFiltro, setRespostaDoFiltro] = useState(resposta);
  if (resposta !== respostaDoFiltro) {
    setRespostaDoFiltro(resposta);
    setFiltro(null);
    setEmDestaque(-1);
  }

  const resultados = resposta?.resultados ?? [];
  const foraDoAr = resposta?.foraDoAr ?? [];
  const visiveis = filtro ? resultados.filter((resultado) => resultado.midia === filtro) : resultados;
  const naPrateleira = visiveis.slice(0, CAPAS_NA_PRATELEIRA);
  const aviso = avisoForaDoAr(foraDoAr);
  const todasForaDoAr = foraDoAr.length === MIDIAS.length;
  const termoLimpo = termo.trim();

  function teclaNaLista(evento: KeyboardEvent<HTMLUListElement>) {
    const capas = Array.from(evento.currentTarget.querySelectorAll<HTMLElement>("[data-capa]"));
    const proxima = capaDaTecla(evento.key, capas, capas.indexOf(evento.target as HTMLElement));
    if (!proxima) return;
    evento.preventDefault();
    proxima.focus();
  }

  function saiuDaLista(evento: FocusEvent<HTMLUListElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) setEmDestaque(-1);
  }

  return (
    <section
      id={id}
      role="dialog"
      aria-label="Resultados da busca"
      tabIndex={-1}
      className="prateleira"
      onKeyDown={(evento) => {
        if (evento.key === "Escape") aoFechar();
      }}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-0.5">
        <span className="text-xs font-bold tracking-[3px] text-texto-2 uppercase">
          {estado.fase === "curta" || !resposta
            ? "Busca"
            : `${resultados.length} ${resultados.length === 1 ? "fita" : "fitas"} para “${termoLimpo}”`}
        </span>
        {resultados.length > 0 && (
          <FiltrosDeMidia
            contagem={contarPorMidia(resultados)}
            foraDoAr={foraDoAr}
            filtro={filtro}
            aoEscolher={(midia) => {
              setFiltro(proximoFiltro(filtro, midia));
              setEmDestaque(-1);
            }}
          />
        )}
        <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-texto-2">
          <span aria-hidden="true" className="flex items-center gap-1.5">
            <kbd className="tecla">←</kbd>
            <kbd className="tecla">→</kbd>
            navegar
            <kbd className="tecla ml-2">Enter</kbd>
            adiciona
            <kbd className="tecla ml-2">Esc</kbd>
            fecha
          </span>
          {visiveis.length > CAPAS_NA_PRATELEIRA && (
            <Link
              href={`/busca?q=${encodeURIComponent(termoLimpo)}`}
              className="prateleira-ver-todas"
              onClick={aoVerTodas}
            >
              Ver todas as {visiveis.length} →
            </Link>
          )}
        </span>
      </div>

      <span role="status" className="sr-only">
        {estado.fase === "pronta" ? anuncioDaBusca(estado.resposta.resultados.length) : ""}
      </span>

      {estado.fase === "falhou" && <AvisoDaBusca texto={TEXTOS_DA_BUSCA.falhou} aoTentar={aoTentarDeNovo} />}
      {estado.fase !== "falhou" && aviso && <AvisoDaBusca texto={aviso} aoTentar={aoTentarDeNovo} />}

      <div>
        {estado.fase === "curta" && <PrateleiraVazia {...TEXTOS_DA_BUSCA.esperando} />}
        {estado.fase === "buscando" && !resposta && (
          <p className="m-0 py-16 text-center text-sm text-texto-2">Rebobinando a fita…</p>
        )}
        {estado.fase !== "curta" && estado.fase !== "falhou" && resposta && !todasForaDoAr && resultados.length === 0 && (
          <PrateleiraVazia {...TEXTOS_DA_BUSCA.nada} />
        )}
        {estado.fase !== "curta" && estado.fase !== "falhou" && naPrateleira.length > 0 && (
          <ul
            aria-label="Fitas encontradas"
            className="prateleira-capas"
            aria-busy={estado.fase === "buscando"}
            data-com-destaque={emDestaque >= 0 || undefined}
            onKeyDown={teclaNaLista}
            onMouseLeave={() => setEmDestaque(-1)}
            onBlur={saiuDaLista}
          >
            {naPrateleira.map((resultado, posicao) => (
              <li
                key={resultado.id}
                className="prateleira-capa"
                data-destaque={posicao === emDestaque || undefined}
                data-lado={emDestaque < 0 || posicao === emDestaque ? undefined : posicao < emDestaque ? "antes" : "depois"}
                style={{ zIndex: posicao === emDestaque ? 50 : posicao + 1, animationDelay: `${posicao * 45}ms` }}
                onMouseEnter={() => setEmDestaque(posicao)}
              >
                <span className="capa-desenho">
                  <CapaVhs resultado={resultado} />
                </span>
                {/* Na prateleira, o foco das setas vai direto para a ação: Enter adiciona. */}
                <AcaoDaCapa
                  resultado={resultado}
                  status={statusDe(resultado.id)}
                  aoAdicionar={aoAdicionar}
                  naPrateleira
                  onFocus={() => setEmDestaque(posicao)}
                />
              </li>
            ))}
          </ul>
        )}
        <div aria-hidden="true" className="prateleira-tabua" />
      </div>
    </section>
  );
}
