"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { CreditoDoLivro } from "./CreditoDoLivro";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import {
  contarPorMidia,
  detalheDaCapa,
  linhaDoTituloOriginal,
  quantosResultados,
  rotuloDaLinha,
  rotuloDoAdicionar,
  seloDoBacklog,
} from "@/lib/busca/tela";
import { destinoNaLista } from "@/lib/busca/teclas";
import { cardDoInicio, linhaQueSeVe } from "@/lib/inicio/tela";
import { progressoDoCard } from "@/lib/progresso/tela";
import { EscolherStatus, type AoEscolherStatus } from "./EscolherStatus";
import { CapaPequena } from "./LinhaDaFita";
import { INFO_DAS_MIDIAS } from "./midias";
import { CLASSE_DA_LINHA, FiltrosDaBusca, focarNoCampoDoComputador } from "./PecasDaBusca";
import { enderecoDaFicha, enderecoDaMidia } from "./enderecos";
import {
  idDaLinha,
  MidiaComIcone,
  notaDoPublico,
  TextoDoResultado,
  useFichaDaBusca,
  useFocoQueFica,
} from "./PecasDoResultado";

/** Quanto o mouse fica parado numa linha até a prévia trocar: só atravessar a lista não troca. */
export const PARADA_DO_MOUSE = 80;

type Props = {
  resultados: readonly ResultadoDaBusca[];
  foraDoAr: readonly Midia[];
  filtro: Midia | null;
  aoFiltrar: (filtro: Midia | null) => void;
  statusDe: (id: string) => StatusDoItem | null;
  progressos: Record<string, ProgressoDoItem> | undefined;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  aoEscolherStatus: AoEscolherStatus;
  /** O aviso de fonte fora do ar ou a prateleira vazia, em cima da lista. */
  avisos: ReactNode;
  /** A dica dos livros, embaixo dela. */
  dica: ReactNode;
};

/**
 * Os resultados na página da Busca do computador (QL-02, 15/12/2026): a lista à esquerda e, à
 * direita, a prévia do título destacado. A prévia segue o mouse parado e o foco; escolher um
 * título que está no backlog abre a ficha, e um que não está o prende na prévia.
 */
export function ResultadosNoComputador({ resultados, foraDoAr, filtro, aoFiltrar, statusDe, progressos, aoAdicionar, aoEscolherStatus, avisos, dica }: Props) {
  const irParaAFicha = useFichaDaBusca(filtro);
  const [escolha, setEscolha] = useState<{ id: string; preso: boolean } | null>(null);
  const parada = useRef<ReturnType<typeof setTimeout>>(undefined);
  const visiveis = filtro ? resultados.filter((resultado) => resultado.midia === filtro) : resultados;
  const naPrevia = visiveis.find((resultado) => resultado.id === escolha?.id) ?? visiveis[0];

  useEffect(() => () => clearTimeout(parada.current), []);

  function mostrar(id: string, preso = false) {
    clearTimeout(parada.current);
    setEscolha((atual) => ({ id, preso: preso || (atual?.id === id && atual.preso) }));
  }

  function moverOMouse(evento: PointerEvent, id: string) {
    clearTimeout(parada.current);
    if (evento.pointerType !== "mouse" || escolha?.preso || naPrevia?.id === id) return;
    parada.current = setTimeout(() => mostrar(id), PARADA_DO_MOUSE);
  }

  function teclaNaLista(evento: KeyboardEvent<HTMLUListElement>) {
    const linha = (evento.target as HTMLElement).closest("li");
    const posicao = linha ? Array.from(evento.currentTarget.children).indexOf(linha) : -1;
    if (posicao < 0) return;
    const destino = destinoNaLista(evento.key, posicao, visiveis.length);
    if (destino === null) return;
    evento.preventDefault();
    if (destino === "campo") focarNoCampoDoComputador();
    else document.getElementById(idDaLinha(visiveis[destino].id))?.focus();
  }

  return (
    <div className="busca-no-computador" data-sem-previa={!naPrevia || undefined}>
      <div className="busca-no-computador-coluna">
        {resultados.length > 0 && (
          <>
            <FiltrosDaBusca
              contagem={contarPorMidia(resultados)}
              foraDoAr={foraDoAr}
              filtro={filtro}
              aoEscolher={(novo) => {
                setEscolha(null);
                aoFiltrar(novo);
              }}
            />
            <p className="m-0 text-detalhe text-texto-2">{quantosResultados(visiveis.length)}</p>
          </>
        )}
        {avisos}
        {visiveis.length > 0 && (
          <ul aria-label="Fitas encontradas" className="resultados-da-busca" onKeyDown={teclaNaLista}>
            {visiveis.map((resultado) => (
              <Linha
                key={resultado.id}
                resultado={resultado}
                status={statusDe(resultado.id)}
                naPrevia={resultado.id === naPrevia?.id}
                aoMostrar={(preso) => mostrar(resultado.id, preso)}
                aoMoverOMouse={(evento) => moverOMouse(evento, resultado.id)}
                aoTirarOMouse={() => clearTimeout(parada.current)}
                aoAdicionar={aoAdicionar}
                aoEscolherStatus={aoEscolherStatus}
                aoAbrir={irParaAFicha}
              />
            ))}
          </ul>
        )}
        {dica}
      </div>
      {naPrevia && (
        <div className="busca-no-computador-previa">
          <Previa
            key={naPrevia.id}
            resultado={naPrevia}
            status={statusDe(naPrevia.id)}
            progresso={progressos?.[naPrevia.id] ?? null}
            aoAdicionar={aoAdicionar}
            aoEscolherStatus={aoEscolherStatus}
            aoAbrir={irParaAFicha}
          />
          <p className="dicas-do-teclado">
            <span>
              <kbd className="tecla">↑</kbd> <kbd className="tecla">↓</kbd> Percorrer
            </span>
            <span>
              <kbd className="tecla">Enter</kbd> Escolher
            </span>
            <span>
              <kbd className="tecla">Esc</kbd> Voltar
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

type AoAbrir = (evento: MouseEvent<HTMLAnchorElement>, id: string) => void;

type PropsDaLinha = {
  resultado: ResultadoDaBusca;
  status: StatusDoItem | null;
  naPrevia: boolean;
  aoMostrar: (preso?: boolean) => void;
  aoMoverOMouse: (evento: PointerEvent) => void;
  aoTirarOMouse: () => void;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  aoEscolherStatus: AoEscolherStatus;
  aoAbrir: AoAbrir;
};

/**
 * Uma linha da lista. Só a destacada entra no caminho do Tab (as setas andam pelas outras): assim
 * o Tab vai dela para a prévia sem passar pela lista toda, que trocaria o título no caminho.
 */
function Linha({ resultado, status, naPrevia, aoMostrar, aoMoverOMouse, aoTirarOMouse, aoAdicionar, aoEscolherStatus, aoAbrir }: PropsDaLinha) {
  const info = INFO_DAS_MIDIAS[resultado.midia];
  const escolher = useRef<HTMLElement | null>(null);
  const { aoFocar, aoSair } = useFocoQueFica(status !== null, escolher);
  const comum = {
    id: idDaLinha(resultado.id),
    className: CLASSE_DA_LINHA,
    "aria-current": naPrevia || undefined,
    tabIndex: naPrevia ? 0 : -1,
  };
  // O desenho é só visual: o nome, ao lado, diz o mesmo numa frase, e o que acontece ao escolher.
  const conteudo = (
    <>
      <span className="sr-only">{rotuloDaLinha(resultado, status)}</span>
      <CapaPequena resultado={resultado} />
      <TextoDoResultado resultado={resultado} status={status} soVisual />
    </>
  );

  return (
    <li
      className="resultado-da-busca"
      data-na-previa={naPrevia || undefined}
      style={{ "--cor-da-midia": info.cor } as CSSProperties}
      onFocus={() => {
        aoFocar();
        aoMostrar();
      }}
      onBlur={aoSair}
      onPointerMove={aoMoverOMouse}
      onPointerLeave={aoTirarOMouse}
    >
      {status ? (
        <Link
          {...comum}
          ref={(no: HTMLAnchorElement | null) => {
            escolher.current = no;
          }}
          href={enderecoDaFicha(resultado.id)}
          // Uma busca pode trazer dezenas de salvos, e o que acabou de entrar nem foi gravado.
          prefetch={false}
          onClick={(evento) => aoAbrir(evento, resultado.id)}
        >
          {conteudo}
          <span aria-hidden="true" className="resultado-da-busca-ficha">
            Ficha
            <Icone nome="avancar" tamanho={14} />
          </span>
        </Link>
      ) : (
        <>
          <button
            {...comum}
            ref={(no) => {
              escolher.current = no;
            }}
            type="button"
            onClick={() => aoMostrar(true)}
          >
            {conteudo}
          </button>
          <button
            type="button"
            className="resultado-da-busca-adicionar"
            data-adicionar={resultado.id}
            aria-label={rotuloDoAdicionar(resultado)}
            tabIndex={naPrevia ? 0 : -1}
            onClick={() => aoAdicionar(resultado)}
          >
            <Icone nome="mais" tamanho={16} />
            Adicionar
          </button>
        </>
      )}
      <EscolherStatus
        resultado={resultado}
        status={status}
        aoEscolher={aoEscolherStatus}
        className="resultado-da-busca-seta-do-status"
        tabIndex={naPrevia ? 0 : -1}
      />
      <CreditoDoLivro resultado={resultado} tabIndex={naPrevia ? 0 : -1} />
    </li>
  );
}

type PropsDaPrevia = {
  resultado: ResultadoDaBusca;
  status: StatusDoItem | null;
  progresso: ProgressoDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  aoEscolherStatus: AoEscolherStatus;
  aoAbrir: AoAbrir;
};

/** O título destacado, com o que a fonte e o backlog dizem dele, e a ação que cabe. */
function Previa({ resultado, status, progresso, aoAdicionar, aoEscolherStatus, aoAbrir }: PropsDaPrevia) {
  const info = INFO_DAS_MIDIAS[resultado.midia];
  const ficha = useRef<HTMLAnchorElement>(null);
  const { aoFocar, aoSair } = useFocoQueFica(status !== null, ficha);
  const detalhe = detalheDaCapa(resultado);
  const original = linhaDoTituloOriginal(resultado);
  // Sem progresso que o status de agora mostre, o card só repetiria o status.
  const doCard = status && progressoDoCard({ status, progresso });
  const card = status && doCard ? cardDoInicio({ midia: resultado.midia, status, progresso: doCard }) : null;
  return (
    <section
      aria-label="Prévia"
      className="previa-da-busca"
      style={{ "--cor-da-midia": info.cor } as CSSProperties}
      onFocus={aoFocar}
      onBlur={aoSair}
    >
      <div aria-hidden="true" className="previa-da-busca-palco">
        <span className="previa-da-busca-capa">
          {resultado.capa ? (
            // As fontes já mandam a capa pronta, como nas outras listas.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resultado.capa} alt="" decoding="async" draggable={false} />
          ) : (
            <IconeDaMidia midia={resultado.midia} tamanho={64} />
          )}
        </span>
      </div>
      <div className="previa-da-busca-texto">
        <MidiaComIcone midia={resultado.midia} />
        <h2 id="titulo-da-previa" className="previa-da-busca-titulo">
          {resultado.titulo}
        </h2>
        <p className="m-0 text-item text-texto-2">{[detalhe, notaDoPublico(resultado.nota)].filter(Boolean).join(" · ")}</p>
        {original && <p className="m-0 text-detalhe [overflow-wrap:anywhere] text-texto-2">{original}</p>}
        {status && (
          <div className="previa-da-busca-estado">
            <span className="resultado-da-busca-status">
              <Icone nome="certo" tamanho={16} />
              {seloDoBacklog(status, resultado.midia)}
            </span>
            {card && <span className="text-item font-bold">{linhaQueSeVe(card.destaque)}</span>}
            {card?.abaixo && <span className="text-detalhe text-texto-2">{linhaQueSeVe(card.abaixo)}</span>}
            {card && card.barra !== null && (
              <span aria-hidden="true" className="barra-do-inicio">
                <span style={{ width: `${card.barra}%` }} />
              </span>
            )}
          </div>
        )}
        <div className="previa-da-busca-acoes">
          {status ? (
            <Link
              ref={ficha}
              href={enderecoDaFicha(resultado.id)}
              prefetch={false}
              className="botao botao-principal"
              aria-describedby="titulo-da-previa"
              onClick={(evento) => aoAbrir(evento, resultado.id)}
            >
              Abrir ficha
            </Link>
          ) : (
            <button type="button" className="botao botao-principal" aria-describedby="titulo-da-previa" onClick={() => aoAdicionar(resultado)}>
              <Icone nome="mais" tamanho={18} />
              Adicionar ao backlog
            </button>
          )}
          <EscolherStatus resultado={resultado} status={status} aoEscolher={aoEscolherStatus} className="previa-da-busca-seta-do-status" />
        </div>
        {!status && <Link className="link-do-inicio" prefetch={false} href={enderecoDaMidia(resultado.id)} onClick={(e) => aoAbrir(e, resultado.id)}>
          Ver ficha e avaliações <Icone nome="avancar" tamanho={15} />
        </Link>}
      </div>
    </section>
  );
}
