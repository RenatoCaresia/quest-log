import Link from "next/link";
import type { CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import { nomeDoStatus, type StatusDoItem } from "@/domain/backlog/status";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { nomeDaMidia, notaNaCapa, rotuloDoAdicionar, rotuloDoSelo, seloDoBacklog } from "@/lib/busca/tela";
import { INFO_DAS_MIDIAS } from "./midias";

/**
 * A capa em formato de pôster, pequena, para as listas. Sem capa na fonte, o ícone da mídia
 * na cor dela, como a capa padrão. É só o desenho: o título e a mídia estão no texto ao lado.
 */
export function CapaPequena({ resultado }: { resultado: Pick<ResultadoDaBusca, "midia" | "capa"> }) {
  const info = INFO_DAS_MIDIAS[resultado.midia];
  return (
    <span aria-hidden="true" className="capa-pequena">
      {resultado.capa ? (
        // As fontes já mandam a capa pronta. Passar pelo otimizador de imagens do Next só
        // gastaria a cota da Vercel a cada busca.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={resultado.capa} alt="" loading="lazy" decoding="async" draggable={false} />
      ) : (
        <Icone nome={info.icone} tamanho={18} />
      )}
    </span>
  );
}

type Props = {
  resultado: ResultadoDaBusca;
  /** O status no backlog, ou null se ainda não está lá (QL-03). */
  status: StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  /** A posição na lista, para as linhas entrarem uma depois da outra. */
  posicao: number;
  /** No painel do computador, a ação mostra o texto e é o que recebe o foco das setas. */
  noPainel?: boolean;
};

/**
 * Um resultado da busca numa linha (QL-02): a capa pequena, o título, o ícone da mídia, a
 * autoria e o ano, e a nota, com o contorno na cor da mídia. A autoria separa o livro da
 * adaptação, como no Dom Casmurro (decidido em 09/12/2026, na QL-11). A cor nunca aparece sozinha: o ícone e o nome da
 * mídia (para o leitor de tela) vão junto. À direita, o "Adicionar" ou o selo do backlog (QL-03).
 */
export function LinhaDaFita({ resultado, status, aoAdicionar, posicao, noPainel }: Props) {
  const info = INFO_DAS_MIDIAS[resultado.midia];
  const estilo = { "--cor-da-midia": info.cor, animationDelay: `${Math.min(posicao, 12) * 30}ms` } as CSSProperties;

  return (
    <li className="linha-da-fita" style={estilo}>
      <CapaPequena resultado={resultado} />
      <span className="linha-da-fita-texto">
        <span className="linha-da-fita-titulo">{resultado.titulo}</span>
        <span className="linha-da-fita-meta">
          <Icone nome={info.icone} tamanho={14} className="linha-da-fita-icone" />
          <span className="sr-only">{nomeDaMidia(resultado.midia)}</span>
          <Etiqueta autoria={resultado.autoria} ano={resultado.ano} />
          {status ? (
            <span className="linha-da-fita-selo">{seloDoBacklog(status, resultado.midia)}</span>
          ) : (
            <NotaDaLinha nota={resultado.nota} />
          )}
        </span>
      </span>
      <AcaoDaLinha resultado={resultado} status={status} aoAdicionar={aoAdicionar} noPainel={noPainel} />
    </li>
  );
}

/**
 * A autoria e o ano: "Machado de Assis · 1899". Num nome longo, as reticências cortam só o
 * nome, e o ano continua à vista. Sem os dois, nada aparece.
 */
function Etiqueta({ autoria, ano }: Pick<ResultadoDaBusca, "autoria" | "ano">) {
  if (autoria === null && ano === null) return null;
  return (
    <span className="linha-da-fita-etiqueta">
      {autoria !== null && <span className="linha-da-fita-autoria">{autoria}</span>}
      {ano !== null && <span className="linha-da-fita-ano">{autoria !== null ? ` · ${ano}` : ano}</span>}
    </span>
  );
}

/** A nota do público com a estrela, ou "sem nota". A estrela é desenho: o leitor ouve "nota". */
function NotaDaLinha({ nota }: { nota: number | null }) {
  if (nota === null) return <span>sem nota</span>;
  return (
    <span className="linha-da-fita-nota">
      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" className="linha-da-fita-estrela">
        <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
      </svg>
      <span className="sr-only">nota </span>
      {notaNaCapa(nota)}
    </span>
  );
}

type PropsDaAcao = Pick<Props, "resultado" | "status" | "aoAdicionar" | "noPainel"> & {
  /** Embaixo da capa, numa fileira do "Em alta" (QL-11): com o texto, na largura do card. */
  naFileira?: boolean;
};

/**
 * O "Adicionar", ou o selo que leva ao Backlog. No celular, só o ícone, com o nome completo para
 * o leitor de tela; no painel do computador e nas fileiras do "Em alta", com o texto, que está
 * dentro do nome (WCAG 2.5.3).
 */
export function AcaoDaLinha({ resultado, status, aoAdicionar, noPainel, naFileira }: PropsDaAcao) {
  // O texto aparece no painel e, a partir de 768 px, também na lista da página de Busca.
  const comTexto =
    noPainel || naFileira
      ? `linha-acao linha-acao-com-texto${naFileira ? " linha-acao-na-fileira" : ""}`
      : "linha-acao";

  if (status) {
    return (
      <Link
        href="/backlog"
        className={`${comTexto} linha-acao-selo`}
        aria-label={rotuloDoSelo(resultado, status)}
        data-capa={noPainel || undefined}
        // O selo aparece antes de o servidor gravar: o link espera a gravação voltar.
        onClick={(evento) => esperarGravarAntesDeIr(evento)}
      >
        <Icone nome="certo" tamanho={noPainel ? 16 : 20} />
        <span className="linha-acao-texto">{nomeDoStatus(status, resultado.midia)}</span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={`${comTexto} linha-acao-adicionar`}
      aria-label={rotuloDoAdicionar(resultado)}
      data-capa={noPainel || undefined}
      onClick={() => aoAdicionar(resultado)}
    >
      <Icone nome="mais" tamanho={noPainel ? 16 : 20} />
      <span className="linha-acao-texto">Adicionar</span>
    </button>
  );
}
