import type { Avatar } from "@/domain/conta/avatar";
import type { Moldura } from "@/domain/conta/vestir";
import { DesenhoDoAvatar } from "./DesenhoDoAvatar";
import estilos from "./Retrato.module.css";

type Props = { avatar: Avatar | null; inicial: string; moldura: Moldura; className?: string };

/**
 * Quem entrou, num círculo, com a moldura em volta (QL-13): o desenho escolhido ou a inicial. É só visual.
 * Quem usa dá o tamanho, em --retrato.
 */
export function Retrato({ avatar, inicial, moldura, className = "" }: Props) {
  return (
    <span aria-hidden="true" className={`${estilos.retrato} ${className}`} data-avatar={avatar ?? "inicial"} data-moldura={moldura}>
      <Anel moldura={moldura} />
      <span className={estilos.dentro}>{avatar ? <DesenhoDoAvatar avatar={avatar} tamanho={24} /> : <span className={estilos.inicial}>{inicial}</span>}</span>
    </span>
  );
}

const CORES_DA_FITA = ["filme", "serie", "jogo", "livro"];

function Anel({ moldura }: { moldura: Moldura }) {
  const circulo = { cx: 100, cy: 100, fill: "none" };
  return (
    <svg viewBox="0 0 200 200" className={estilos.anel}>
      {moldura === "simples" && <circle {...circulo} r="74" stroke="var(--color-creme)" strokeWidth="4" />}
      {moldura === "quatro-cores" &&
        CORES_DA_FITA.map((cor, i) => <circle key={cor} {...circulo} r={76 + i * 5} stroke={`var(--color-${cor})`} strokeWidth="5" />)}
    </svg>
  );
}
