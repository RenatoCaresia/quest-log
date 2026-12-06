import { estrelasDaNota } from "@/domain/backlog/nota";

const PONTAS = "M13 1l3.5 7.6 8.3.9-6.2 5.6 1.8 8.2L13 19.1 5.6 23.3l1.8-8.2L1.2 9.5l8.3-.9z";

/**
 * As cinco estrelas da nota (QL-04), só o desenho: quem usa põe a nota em palavras no texto
 * ao lado ou no nome do item. A meia estrela é a metade esquerda acesa.
 */
export function Estrelas({ nota, tamanho = 16 }: { nota: number; tamanho?: number }) {
  return (
    <span aria-hidden="true" className="estrelas">
      {estrelasDaNota(nota).map((estrela, posicao) => (
        <svg key={posicao} className="estrela" data-estrela={estrela} width={tamanho} height={tamanho} viewBox="0 0 26 26">
          {/* A estrela acesa por cima da apagada; na meia, o CSS corta a metade direita. */}
          <path className="estrela-fundo" d={PONTAS} />
          {estrela !== "vazia" && <path className="estrela-acesa" d={PONTAS} />}
        </svg>
      ))}
    </span>
  );
}
