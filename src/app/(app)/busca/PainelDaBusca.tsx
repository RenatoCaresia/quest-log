"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { EstadoDaBusca } from "@/lib/busca/espera";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { anuncioDaBusca, avisoForaDoAr, contarPorMidia, dicaDosLivros, proximoFiltro } from "@/lib/busca/tela";
import { destinoNaGrade } from "@/lib/busca/teclas";
import { LinhaDaFita } from "./LinhaDaFita";
import { MIDIAS } from "./midias";
import { AvisoDaBusca, DicaDosLivros, FiltrosDeMidia, PrateleiraVazia, TEXTOS_DA_BUSCA } from "./PecasDaBusca";

/** Quantos resultados cabem no painel; o resto fica no "Ver todas". */
export const RESULTADOS_NO_PAINEL = 12;

/** O painel mostra os resultados em 2 colunas: as setas andam nessa grade. */
const COLUNAS = 2;

type Props = {
  id: string;
  termo: string;
  estado: EstadoDaBusca;
  resposta: RespostaDaBusca | null;
  aoTentarDeNovo: () => void;
  /** O Esc: fecha e devolve o foco ao campo. */
  aoFechar: () => void;
  /** A seta para cima na primeira linha: o foco volta ao campo, com o painel aberto. */
  aoVoltarAoCampo: () => void;
  /** O "Ver todas" e o "Ver o que está em alta" levam para a página de Busca, então só fecham. */
  aoVerTodas: () => void;
  /** O status de cada resultado no backlog, ou null (QL-03). */
  statusDe: (id: string) => StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
};

/**
 * O painel que desce da estante no computador (QL-02): até 12 resultados em 2 colunas, uma
 * linha por resultado. As setas andam pela grade e o Enter adiciona. Critérios em
 * docs/features/ql-02-busca.feature.
 */
export function PainelDaBusca(props: Props) {
  const { id, termo, estado, resposta, aoTentarDeNovo, aoFechar, aoVoltarAoCampo, aoVerTodas, statusDe, aoAdicionar } =
    props;
  const [filtro, setFiltro] = useState<Midia | null>(null);
  // O filtro vale para uma busca só: quando chega outra resposta, volta a mostrar tudo.
  const [respostaDoFiltro, setRespostaDoFiltro] = useState(resposta);
  if (resposta !== respostaDoFiltro) {
    setRespostaDoFiltro(resposta);
    setFiltro(null);
  }

  const resultados = resposta?.resultados ?? [];
  const foraDoAr = resposta?.foraDoAr ?? [];
  const visiveis = filtro ? resultados.filter((resultado) => resultado.midia === filtro) : resultados;
  const noPainel = visiveis.slice(0, RESULTADOS_NO_PAINEL);
  const aviso = avisoForaDoAr(foraDoAr);
  const todasForaDoAr = foraDoAr.length === MIDIAS.length;
  const dica = dicaDosLivros(resultados, foraDoAr);
  const termoLimpo = termo.trim();

  function teclaNaLista(evento: KeyboardEvent<HTMLUListElement>) {
    const acoes = Array.from(evento.currentTarget.querySelectorAll<HTMLElement>("[data-capa]"));
    const atual = acoes.indexOf(evento.target as HTMLElement);
    if (atual < 0) return;
    const destino = destinoNaGrade(evento.key, atual, acoes.length, COLUNAS);
    if (destino === null) return;
    evento.preventDefault();
    if (destino === "campo") aoVoltarAoCampo();
    else acoes[destino].focus();
  }

  return (
    <section
      id={id}
      role="dialog"
      aria-label="Resultados da busca"
      tabIndex={-1}
      className="painel-da-busca"
      onKeyDown={(evento) => {
        if (evento.key === "Escape") aoFechar();
      }}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-0.5">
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
            aoEscolher={(midia) => setFiltro(proximoFiltro(filtro, midia))}
          />
        )}
        <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-detalhe text-texto-2">
          <span aria-hidden="true" className="flex items-center gap-1">
            <kbd className="tecla">↑↓←→</kbd>
            navegar
            <kbd className="tecla ml-2">Enter</kbd>
            adiciona
            <kbd className="tecla ml-2">Esc</kbd>
            fecha
          </span>
          {visiveis.length > RESULTADOS_NO_PAINEL && (
            <Link href={`/busca?q=${encodeURIComponent(termoLimpo)}`} className="painel-ver-todas" onClick={aoVerTodas}>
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

      {estado.fase === "curta" && (
        <div className="flex flex-col items-center gap-4 pb-6">
          <PrateleiraVazia {...TEXTOS_DA_BUSCA.esperando} />
          {/* O atalho para o "Em alta" (QL-11): a seta para baixo do campo chega aqui. */}
          <Link href="/busca" className="painel-ver-todas" data-capa onClick={aoVerTodas}>
            Ver o que está em alta →
          </Link>
        </div>
      )}
      {estado.fase === "buscando" && !resposta && (
        <p className="m-0 py-16 text-center text-item text-texto-2">Rebobinando a fita…</p>
      )}
      {estado.fase !== "curta" && estado.fase !== "falhou" && resposta && !todasForaDoAr && resultados.length === 0 && (
        <PrateleiraVazia {...TEXTOS_DA_BUSCA.nada} />
      )}
      {estado.fase !== "curta" && estado.fase !== "falhou" && noPainel.length > 0 && (
        <ul
          aria-label="Fitas encontradas"
          className="painel-de-fitas"
          aria-busy={estado.fase === "buscando"}
          onKeyDown={teclaNaLista}
        >
          {noPainel.map((resultado, posicao) => (
            <LinhaDaFita
              key={resultado.id}
              resultado={resultado}
              status={statusDe(resultado.id)}
              posicao={posicao}
              aoAdicionar={aoAdicionar}
              noPainel
            />
          ))}
        </ul>
      )}
      {estado.fase !== "curta" && estado.fase !== "falhou" && resposta && dica && <DicaDosLivros texto={dica} />}
    </section>
  );
}
