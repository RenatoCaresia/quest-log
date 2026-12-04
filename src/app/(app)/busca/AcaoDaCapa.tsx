import Link from "next/link";
import type { CSSProperties, FocusEventHandler } from "react";
import { Icone } from "@/components/Icone";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { rotuloDoAdicionar, rotuloDoSelo, seloDoBacklog } from "@/lib/busca/tela";
import { INFO_DAS_MIDIAS } from "./midias";

type Props = {
  resultado: ResultadoDaBusca;
  /** O status no backlog, ou null se ainda não está lá. */
  status: StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  /** Na prateleira do computador, a ação é o que recebe o foco das setas. */
  naPrateleira?: boolean;
  onFocus?: FocusEventHandler<HTMLElement>;
};

/**
 * O rodapé da capa (QL-03): o botão "Adicionar", ou, se já está no backlog, o selo com o
 * status atual, que leva ao Backlog. O texto que se vê está dentro do nome (WCAG 2.5.3).
 */
export function AcaoDaCapa({ resultado, status, aoAdicionar, naPrateleira, onFocus }: Props) {
  const cor = { "--cor-da-midia": INFO_DAS_MIDIAS[resultado.midia].cor } as CSSProperties;

  return (
    <span className="capa-acao" style={cor}>
      {status ? (
        <Link
          href="/backlog"
          className="capa-acao-selo"
          aria-label={rotuloDoSelo(resultado, status)}
          data-capa={naPrateleira || undefined}
          onFocus={onFocus}
        >
          <Icone nome="certo" tamanho={14} />
          <span className="truncate">{seloDoBacklog(status, resultado.midia)}</span>
        </Link>
      ) : (
        <button
          type="button"
          className="capa-acao-adicionar"
          aria-label={rotuloDoAdicionar(resultado)}
          data-capa={naPrateleira || undefined}
          onFocus={onFocus}
          onClick={() => aoAdicionar(resultado)}
        >
          <Icone nome="mais" tamanho={14} />
          Adicionar
        </button>
      )}
    </span>
  );
}
