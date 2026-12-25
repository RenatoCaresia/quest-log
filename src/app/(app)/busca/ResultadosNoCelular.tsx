"use client";

import Link from "next/link";
import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { CreditoDoLivro } from "./CreditoDoLivro";
import { Icone } from "@/components/Icone";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { contarPorMidia, quantosResultados, rotuloDaLinha, rotuloDoAdicionar } from "@/lib/busca/tela";
import { EscolherStatus, type AoEscolherStatus } from "./EscolherStatus";
import { CapaPequena } from "./LinhaDaFita";
import { vibrarAoAdicionar } from "./ListaDeFitas";
import { INFO_DAS_MIDIAS } from "./midias";
import { FiltrosDaBusca } from "./PecasDaBusca";
import { enderecoDaFicha, enderecoDaMidia } from "./enderecos";
import { Abrindo } from "./Abrindo";
import { idDaLinha, TextoDoResultado, useFichaDaBusca, useFocoQueFica } from "./PecasDoResultado";

type Props = {
  resultados: readonly ResultadoDaBusca[];
  foraDoAr: readonly Midia[];
  filtro: Midia | null;
  aoFiltrar: (filtro: Midia | null) => void;
  statusDe: (id: string) => StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  aoEscolherStatus: AoEscolherStatus;
  /** O aviso de fonte fora do ar ou a prateleira vazia, em cima da lista. */
  avisos: ReactNode;
  /** A dica dos livros, embaixo dela. */
  dica: ReactNode;
};

/**
 * Os resultados na Busca do celular (QL-02, 15/12/2026): os filtros com o "Tudo" e uma linha por
 * título, com a mídia por escrito. O cartão inteiro é o toque (24/12/2026): abre a ficha de um título
 * que está no backlog, ou a página da mídia de um que não está. O "+", a seta e o crédito do livro
 * ficam por cima, como atalhos.
 */
export function ResultadosNoCelular({ resultados, foraDoAr, filtro, aoFiltrar, statusDe, aoAdicionar, aoEscolherStatus, avisos, dica }: Props) {
  const irParaAFicha = useFichaDaBusca(filtro);
  const visiveis = filtro ? resultados.filter((resultado) => resultado.midia === filtro) : resultados;

  return (
    <div className="busca-no-celular">
      {resultados.length > 0 && (
        <>
          <FiltrosDaBusca contagem={contarPorMidia(resultados)} foraDoAr={foraDoAr} filtro={filtro} aoEscolher={aoFiltrar} />
          <p className="m-0 text-detalhe text-texto-2">{quantosResultados(visiveis.length)}</p>
        </>
      )}
      {avisos}
      {visiveis.length > 0 && (
        <ul aria-label="Fitas encontradas" className="resultados-da-busca">
          {visiveis.map((resultado) => (
            <Linha
              key={resultado.id}
              resultado={resultado}
              status={statusDe(resultado.id)}
              aoAdicionar={() => {
                vibrarAoAdicionar();
                aoAdicionar(resultado);
              }}
              aoEscolherStatus={(...escolha) => {
                vibrarAoAdicionar();
                aoEscolherStatus(...escolha);
              }}
              aoAbrir={irParaAFicha}
            />
          ))}
        </ul>
      )}
      {dica}
    </div>
  );
}

type PropsDaLinha = {
  resultado: ResultadoDaBusca;
  status: StatusDoItem | null;
  aoAdicionar: () => void;
  aoEscolherStatus: AoEscolherStatus;
  aoAbrir: (evento: MouseEvent<HTMLAnchorElement>, id: string) => void;
};

function Linha({ resultado, status, aoAdicionar, aoEscolherStatus, aoAbrir }: PropsDaLinha) {
  const ficha = useRef<HTMLAnchorElement>(null);
  const { aoFocar, aoSair } = useFocoQueFica(status !== null, ficha);

  return (
    <li
      className="resultado-da-busca"
      style={{ "--cor-da-midia": INFO_DAS_MIDIAS[resultado.midia].cor } as CSSProperties}
      onFocus={aoFocar}
      onBlur={aoSair}
    >
      {status ? (
        <Link
          id={idDaLinha(resultado.id)}
          ref={ficha}
          href={enderecoDaFicha(resultado.id)}
          // Uma busca pode trazer dezenas de salvos, e o que acabou de entrar nem foi gravado.
          prefetch={false}
          className="resultado-da-busca-escolher"
          onClick={(evento) => aoAbrir(evento, resultado.id)}
        >
          <Abrindo />
          <span className="sr-only">{rotuloDaLinha(resultado, status)}</span>
          <CapaPequena resultado={resultado} />
          <TextoDoResultado resultado={resultado} status={status} soVisual />
          <span aria-hidden="true" className="resultado-da-busca-seta">
            <Icone nome="avancar" tamanho={16} />
          </span>
        </Link>
      ) : (
        <>
          <Link
            id={idDaLinha(resultado.id)}
            href={enderecoDaMidia(resultado.id)}
            prefetch={false}
            className="resultado-da-busca-escolher"
            onClick={(evento) => aoAbrir(evento, resultado.id)}
          >
            <Abrindo />
            <CapaPequena resultado={resultado} />
            <TextoDoResultado resultado={resultado} status={null} />
            <span className="sr-only">Ver ficha e avaliações</span>
          </Link>
          <button
            type="button"
            className="resultado-da-busca-adicionar"
            data-adicionar={resultado.id}
            aria-label={rotuloDoAdicionar(resultado)}
            onClick={aoAdicionar}
          >
            <Icone nome="mais" tamanho={20} />
          </button>
        </>
      )}
      <EscolherStatus resultado={resultado} status={status} aoEscolher={aoEscolherStatus} className="resultado-da-busca-seta-do-status" />
      <CreditoDoLivro resultado={resultado} />
    </li>
  );
}
