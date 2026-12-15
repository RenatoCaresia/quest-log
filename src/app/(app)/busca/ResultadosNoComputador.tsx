"use client";

import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { contarPorMidia, detalheDaCapa, notaNaCapa, quantosResultados, rotuloDaLinha, rotuloDoAdicionar, seloDoBacklog } from "@/lib/busca/tela";
import { destinoNaLista } from "@/lib/busca/teclas";
import { cardDoInicio, linhaQueSeVe } from "@/lib/inicio/tela";
import { useBuscaDoApp } from "../BuscaDoApp";
import { CapaPequena } from "./LinhaDaFita";
import { INFO_DAS_MIDIAS } from "./midias";
import { CLASSE_DA_LINHA, FiltrosDaBusca, focarNoCampoDoComputador } from "./PecasDaBusca";

/** Quanto o mouse fica parado numa linha até a prévia trocar: só atravessar a lista não troca. */
export const PARADA_DO_MOUSE = 80;

const idDaLinha = (id: string) => `fita-${id}`;

type Props = {
  resultados: readonly ResultadoDaBusca[];
  foraDoAr: readonly Midia[];
  filtro: Midia | null;
  aoFiltrar: (filtro: Midia | null) => void;
  statusDe: (id: string) => StatusDoItem | null;
  progressos: Record<string, ProgressoDoItem> | undefined;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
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
export function ResultadosNoComputador({ resultados, foraDoAr, filtro, aoFiltrar, statusDe, progressos, aoAdicionar, avisos, dica }: Props) {
  const busca = useBuscaDoApp();
  const [escolha, setEscolha] = useState<{ id: string; preso: boolean } | null>(null);
  const parada = useRef<ReturnType<typeof setTimeout>>(undefined);
  const visiveis = filtro ? resultados.filter((resultado) => resultado.midia === filtro) : resultados;
  const naPrevia = visiveis.find((resultado) => resultado.id === escolha?.id) ?? visiveis[0];

  // A volta da ficha: a lista na mesma posição, com o foco de onde a pessoa saiu. O efeito roda
  // quando a lista aparece, e de novo quando o Next mostra a que ele tinha guardado.
  useEffect(() => {
    const saida = busca?.voltarALista();
    if (saida) {
      document.getElementById(idDaLinha(saida.id))?.focus({ preventScroll: true });
      window.scrollTo(0, saida.rolagem);
    }
    return () => clearTimeout(parada.current);
    // Só quando a lista aparece.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  function irParaAFicha(evento: MouseEvent<HTMLAnchorElement>, id: string) {
    // Em outra aba ou janela, esta tela não muda.
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    // Acabou de adicionar: a ficha só existe depois que o servidor gravar.
    esperarGravarAntesDeIr(evento);
    if (!evento.defaultPrevented) busca?.sairParaAFicha({ id, filtro, rolagem: window.scrollY });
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

/**
 * Adicionar e desfazer trocam o botão por um link, e o foco se perderia com ele. Se o foco estava
 * nesta parte da tela, ele passa para o que ficou no lugar.
 */
function useFocoQueFica(salvo: boolean, alvo: RefObject<HTMLElement | null>) {
  const temFoco = useRef(false);
  const antes = useRef(salvo);
  useLayoutEffect(() => {
    if (antes.current === salvo) return;
    antes.current = salvo;
    if (temFoco.current) alvo.current?.focus();
  }, [alvo, salvo]);
  function aoFocar() {
    temFoco.current = true;
  }
  function aoSair() {
    temFoco.current = false;
  }
  return { aoFocar, aoSair };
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
  aoAbrir: AoAbrir;
};

/**
 * Uma linha da lista. Só a destacada entra no caminho do Tab (as setas andam pelas outras): assim
 * o Tab vai dela para a prévia sem passar pela lista toda, que trocaria o título no caminho.
 */
function Linha({ resultado, status, naPrevia, aoMostrar, aoMoverOMouse, aoTirarOMouse, aoAdicionar, aoAbrir }: PropsDaLinha) {
  const info = INFO_DAS_MIDIAS[resultado.midia];
  const escolher = useRef<HTMLElement | null>(null);
  const { aoFocar, aoSair } = useFocoQueFica(status !== null, escolher);
  const detalhe = detalheDaCapa(resultado);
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
      <span aria-hidden="true" className="resultado-da-busca-texto">
        <span className="resultado-da-busca-titulo">{resultado.titulo}</span>
        <span className="resultado-da-busca-meta">
          <MidiaComIcone midia={resultado.midia} />
          {detalhe && <span>{detalhe}</span>}
          {!status && <span>{notaDoPublico(resultado.nota)}</span>}
        </span>
        {status && (
          <span className="resultado-da-busca-status">
            <Icone nome="certo" tamanho={14} />
            {seloDoBacklog(status, resultado.midia)}
          </span>
        )}
      </span>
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
    </li>
  );
}

type PropsDaPrevia = {
  resultado: ResultadoDaBusca;
  status: StatusDoItem | null;
  progresso: ProgressoDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  aoAbrir: AoAbrir;
};

/** O título destacado, com o que a fonte e o backlog dizem dele, e a ação que cabe. */
function Previa({ resultado, status, progresso, aoAdicionar, aoAbrir }: PropsDaPrevia) {
  const info = INFO_DAS_MIDIAS[resultado.midia];
  const ficha = useRef<HTMLAnchorElement>(null);
  const { aoFocar, aoSair } = useFocoQueFica(status !== null, ficha);
  const detalhe = detalheDaCapa(resultado);
  // Sem progresso registrado, o card só repetiria o status.
  const card = status && progresso ? cardDoInicio({ midia: resultado.midia, status, progresso }) : null;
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
      </div>
    </section>
  );
}

function MidiaComIcone({ midia }: { midia: Midia }) {
  return (
    <span className="midia-da-busca">
      <IconeDaMidia midia={midia} tamanho={16} />
      {INFO_DAS_MIDIAS[midia].nome}
    </span>
  );
}

/** "nota 3,9" ou "sem nota": a nota do público, que a fonte manda. */
function notaDoPublico(nota: number | null): string {
  return nota === null ? notaNaCapa(nota) : `nota ${notaNaCapa(nota)}`;
}

/** A ficha sabe que a pessoa veio da Busca, e volta para ela. */
function enderecoDaFicha(id: string): string {
  return `/backlog/${id}?de=busca`;
}
