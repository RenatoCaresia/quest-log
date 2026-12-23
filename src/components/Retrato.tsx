"use client";

import type { Avatar } from "@/domain/conta/avatar";
import type { Enquadramento } from "@/domain/conta/imagem";
import type { Moldura } from "@/domain/conta/vestir";
import { DesenhoDoAvatar } from "./DesenhoDoAvatar";
import { estiloDaImagem } from "./estiloDaImagem";
import estilos from "./Retrato.module.css";
import { useImagemQueAbre } from "./useImagemQueAbre";

type Props = {
  avatar: Avatar | "imagem" | null;
  /** A imagem própria, com o endereço dela. Sem endereço, ou se ela não abrir, aparece a inicial. */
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
  const { abre, ref, onError } = useImagemQueAbre(imagem?.url);
  const daPessoa = avatar === "imagem" && abre && imagem ? imagem : null;
  const desenho = avatar === "imagem" ? null : avatar;
  return (
    <span aria-hidden="true" className={`${estilos.retrato} ${className}`} data-avatar={daPessoa ? "imagem" : (desenho ?? "inicial")} data-moldura={moldura}>
      <Anel moldura={moldura} />
      <span className={estilos.dentro}>
        {daPessoa ? (
          // A imagem é privada, com um endereço que expira ou que confere quem pede: o otimizador do Next não serve aqui.
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={ref} onError={onError} src={daPessoa.url} alt="" decoding="async" draggable={false} className={estilos.imagem} style={estiloDaImagem(daPessoa)} />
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
      {moldura === "carretel" && (
        <>
          <circle {...circulo} r="84" stroke="#2b2834" strokeWidth="24" />
          <circle {...circulo} r="96" stroke="#75698f" strokeWidth="2" />
          <circle {...circulo} r="73" stroke="#75698f" strokeWidth="2" />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x="95" y="6" width="10" height="17" rx="4" fill={i % 2 ? "#08060d" : "var(--color-creme)"} transform={`rotate(${i * 30} 100 100)`} />
          ))}
        </>
      )}
      {moldura === "pelicula" && (
        <>
          <circle {...circulo} r="84" stroke="#0a0810" strokeWidth="24" />
          <circle {...circulo} r="96" stroke="var(--color-creme)" strokeOpacity="0.55" strokeWidth="1.5" />
          <circle {...circulo} r="84" stroke="var(--color-creme)" strokeWidth="11" strokeDasharray="8.8 9.29" />
          <circle {...circulo} r="73.5" stroke="var(--color-filme)" strokeWidth="3" />
        </>
      )}
      {moldura === "neon" && (
        <>
          <circle {...circulo} r="80" stroke="var(--color-ametista)" strokeWidth="13" opacity="0.35" />
          <circle {...circulo} r="80" stroke="#e6d6ff" strokeWidth="4" />
          <circle {...circulo} r="89" stroke="var(--color-serie)" strokeWidth="2.5" opacity="0.9" />
        </>
      )}
      {moldura === "ouro" && (
        <>
          <circle {...circulo} r="80" stroke="var(--color-estrela)" strokeWidth="14" />
          <circle {...circulo} r="80" stroke="#7a5200" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}
