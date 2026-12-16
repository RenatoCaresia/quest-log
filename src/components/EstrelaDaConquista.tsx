import type { Raridade } from "@/domain/conquistas/descobertas";

/**
 * A estrela de uma conquista (QL-06): uma cor só, a da raridade, e o desenho fino, em curvas lisas
 * (Renato, 16/12/2026). É decorativa: quem a usa sempre escreve a raridade ao lado.
 */
export function EstrelaDaConquista({ raridade, tamanho }: { raridade: Raridade; tamanho: number }) {
  return (
    <svg aria-hidden="true" className="estrela-da-conquista" data-raridade={raridade} width={tamanho} height={tamanho} viewBox="0 0 100 100">
      <path d="M50 3C56 33 67 44 97 50C67 56 56 67 50 97C44 67 33 56 3 50C33 44 44 33 50 3Z" />
    </svg>
  );
}
