import { caminhoDoIconeDaMidia } from "@/lib/icones-das-midias";
import type { Midia } from "@/lib/busca/resultado";

/**
 * O ícone cheio da mídia (a Linha D, Selo), decorativo: o leitor de tela o ignora, então o texto
 * ao lado diz a mídia. A cor vem do texto (currentColor).
 */
export function IconeDaMidia({ midia, tamanho = 16, className }: { midia: Midia; tamanho?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" className={className}>
      <path d={caminhoDoIconeDaMidia(midia, tamanho)} />
    </svg>
  );
}
