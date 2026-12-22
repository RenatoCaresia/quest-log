import type { Avatar } from "@/domain/conta/avatar";
import type { Enquadramento } from "@/domain/conta/imagem";
import type { Moldura } from "@/domain/conta/vestir";
import { DesenhoDoAvatar } from "./DesenhoDoAvatar";
import { estiloDaImagem } from "./estiloDaImagem";
import estilos from "./Retrato.module.css";

type Props = {
  avatar: Avatar | "imagem" | null;
  /** A imagem própria, com o endereço dela. Sem endereço, aparece a inicial. */
  imagem?: (Enquadramento & { url: string }) | null;
  inicial: string;
  moldura: Moldura;
  className?: string;
};

/**
 * Quem entrou, num círculo, com a moldura em volta (QL-13): a imagem própria, o desenho escolhido ou a inicial. É só visual.
 * Quem usa dá o tamanho, em --retrato.
 */
export function Retrato({ avatar, imagem, inicial, moldura, className = "" }: Props) {
  const daPessoa = avatar === "imagem" && imagem?.url ? imagem : null;
  const desenho = avatar === "imagem" ? null : avatar;
  return (
    <span aria-hidden="true" className={`${estilos.retrato} ${className}`} data-avatar={daPessoa ? "imagem" : (desenho ?? "inicial")} data-moldura={moldura}>
      <Anel moldura={moldura} />
      <span className={estilos.dentro}>
        {daPessoa ? (
          // A imagem vem do Storage, com um endereço que expira: o otimizador do Next não serve aqui.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={daPessoa.url} alt="" decoding="async" draggable={false} className={estilos.imagem} style={estiloDaImagem(daPessoa)} />
        ) : desenho ? (
          <DesenhoDoAvatar avatar={desenho} tamanho={24} />
        ) : (
          <span className={estilos.inicial}>{inicial}</span>
        )}
      </span>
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
