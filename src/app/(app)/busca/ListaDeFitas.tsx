import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { vibrar } from "@/lib/vibrar";
import type { AoEscolherStatus } from "./EscolherStatus";
import { LinhaDaFita } from "./LinhaDaFita";

type Props = {
  resultados: readonly ResultadoDaBusca[];
  /** O status de cada resultado no backlog, ou null (QL-03). */
  statusDe: (id: string) => StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  aoEscolherStatus: AoEscolherStatus;
};

/** Um toque marcante quando um item entra no backlog (QL-03). */
export function vibrarAoAdicionar() {
  vibrar([10, 40, 18]);
}

/**
 * A lista compacta da página de Busca (QL-02): uma linha por resultado, para caberem mais
 * opções na tela do celular. Critérios em docs/features/ql-02-busca.feature.
 */
export function ListaDeFitas({ resultados, statusDe, aoAdicionar, aoEscolherStatus }: Props) {
  return (
    <ul aria-label="Fitas encontradas" className="lista-de-fitas">
      {resultados.map((resultado, posicao) => (
        <LinhaDaFita
          key={resultado.id}
          resultado={resultado}
          status={statusDe(resultado.id)}
          posicao={posicao}
          aoAdicionar={(alvo) => {
            vibrarAoAdicionar();
            aoAdicionar(alvo);
          }}
          aoEscolherStatus={(...escolha) => {
            vibrarAoAdicionar();
            aoEscolherStatus(...escolha);
          }}
        />
      ))}
    </ul>
  );
}
