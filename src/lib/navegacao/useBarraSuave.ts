import { useLayoutEffect, useRef } from "react";

// Limita a posição ao conteúdo. O efeito elástico do Safari nas pontas não é uma mudança de direção.
function posicao() {
  const raiz = document.documentElement;
  return Math.max(0, Math.min(window.scrollY, raiz.scrollHeight - raiz.clientHeight));
}

/** Só o desenho se recolhe. O primeiro toque ou arrasto continua chegando à fita ou à busca. */
export function useBarraSuave(caminho: string, ativa: boolean) {
  const barra = useRef<HTMLElement>(null);
  const anterior = useRef(caminho);

  useLayoutEffect(() => {
    const elemento = barra.current;
    if (!elemento) return;
    const mudouDePagina = anterior.current !== caminho;
    anterior.current = caminho;
    elemento.removeAttribute("data-menor");
    if (!ativa) return;

    const alvo = elemento;
    let marco = posicao();
    let quadro = 0;
    let tocando = false;
    // Ao voltar, a página pode restaurar a posição de leitura.
    let pausaAte = mudouDePagina ? performance.now() + 140 : 0;

    function medir() {
      quadro = 0;
      const y = posicao();
      if (
        y <= 20 || tocando || performance.now() < pausaAte ||
        document.querySelector("dialog[open], textarea:focus, input:focus") ||
        alvo.querySelector(":focus-visible")
      ) {
        marco = y;
        alvo.removeAttribute("data-menor");
        return;
      }

      // Acumula movimentos pequenos desde a última inversão. Subir exige menos esforço que descer.
      const menor = alvo.hasAttribute("data-menor");
      marco = menor ? Math.max(marco, y) : Math.min(marco, y);
      if (menor ? marco - y >= 5 : y >= 48 && y - marco >= 30) {
        alvo.toggleAttribute("data-menor", !menor);
        marco = y;
      }
    }

    function rolar() {
      if (!quadro) quadro = requestAnimationFrame(medir);
    }

    function expandir() {
      pausaAte = performance.now() + 240;
      alvo.removeAttribute("data-menor");
      marco = posicao();
    }

    function tocar() {
      tocando = true;
      expandir();
    }

    function soltar() {
      if (!tocando) return;
      tocando = false;
      expandir();
    }

    const eventos = new AbortController();
    const { signal } = eventos;
    window.addEventListener("scroll", rolar, { passive: true, signal });
    alvo.addEventListener("pointerdown", tocar, { capture: true, signal });
    alvo.addEventListener("focusin", expandir, { signal });
    alvo.addEventListener("click", expandir, { capture: true, signal });
    window.addEventListener("pointerup", soltar, { capture: true, signal });
    window.addEventListener("pointercancel", soltar, { capture: true, signal });
    return () => {
      eventos.abort();
      cancelAnimationFrame(quadro);
    };
  }, [ativa, caminho]);

  return barra;
}
