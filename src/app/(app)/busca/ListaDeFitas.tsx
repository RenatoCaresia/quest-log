import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { LinhaDaFita } from "./LinhaDaFita";

type Props = {
  resultados: readonly ResultadoDaBusca[];
  /** O status de cada resultado no backlog, ou null (QL-03). */
  statusDe: (id: string) => StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
};

/**
 * Um toque marcante quando um item entra no backlog (QL-03): vibração curta no Android. O
 * iPhone não deixa sites vibrarem, então lá não acontece nada.
 */
export function vibrarAoAdicionar() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([10, 40, 18]);
}

/**
 * A lista compacta da página de Busca (QL-02): uma linha por resultado, para caberem mais
 * opções na tela do celular. Critérios em docs/features/ql-02-busca.feature.
 */
export function ListaDeFitas({ resultados, statusDe, aoAdicionar }: Props) {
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
        />
      ))}
    </ul>
  );
}
