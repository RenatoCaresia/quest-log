import { useEffect, useRef, type MouseEvent } from "react";
import { voltaDaFicha } from "@/lib/backlog/volta-da-ficha";

/**
 * A distância até o alto da página. Pelo offsetTop, e não pela caixa na tela: na volta, o card ainda
 * está no meio da animação de entrada, e a caixa dele vem deslocada.
 */
function alturaNaPagina(elemento: HTMLElement): number {
  let total = 0;
  for (let parte: Element | null = elemento; parte instanceof HTMLElement; parte = parte.offsetParent) total += parte.offsetTop;
  return total;
}

/**
 * A ida para a ficha e a volta ao mesmo ponto da lista. Devolve a ref da área da lista e o que o
 * link de cada card faz no clique.
 */
export function useVoltaDaFicha<T extends HTMLElement>() {
  const area = useRef<T>(null);

  // Roda quando a lista aparece, e de novo quando o Next mostra a que ele tinha guardado.
  useEffect(() => {
    const saida = voltaDaFicha.chegar();
    if (!saida) return;
    const cards = [...(area.current?.querySelectorAll<HTMLElement>("[data-card]") ?? [])];
    // A obra saiu do filtro: o foco vai para a que ficou no lugar dela.
    const card = cards.find((um) => um.dataset.card === saida.id) ?? cards[Math.min(saida.posicao, cards.length - 1)];
    const irAoPonto = () => window.scrollTo(0, card ? alturaNaPagina(card) - saida.altura : 0);
    card?.focus({ preventScroll: true });
    irAoPonto();
    // O aviso da volta ("Matrix foi para Concluídos") entra logo depois e empurra a lista.
    const quadro = requestAnimationFrame(irAoPonto);
    return () => cancelAnimationFrame(quadro);
  }, []);

  function aoAbrirAFicha(evento: MouseEvent<HTMLAnchorElement>, id: string, posicao: number) {
    // Em outra aba ou janela, esta tela não muda.
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    voltaDaFicha.sair({ id, posicao, altura: alturaNaPagina(evento.currentTarget) - window.scrollY });
  }

  return { area, aoAbrirAFicha };
}
