import { useLayoutEffect, useRef } from "react";
import { recolherComARolagem, seguirComMola, terminarDeRecolher, type Mola } from "./recolher";

/** Sem rolar por este tempo, e sem o dedo na tela, a rolagem parou. */
const PAROU_DE_ROLAR = 120;

/** Um quadro muito atrasado anda só isto, em segundos, para a barra não pular. */
const QUADRO_MAIS_LONGO = 1 / 30;

/**
 * Limita a posição ao conteúdo: o efeito elástico do Safari nas pontas não é uma mudança de direção.
 * Com a barra do Safari recolhida, a janela cresce, e o clientHeight continua o de antes.
 */
function lerPosicao() {
  const raiz = document.documentElement;
  const janela = Math.max(raiz.clientHeight, window.innerHeight);
  return Math.max(0, Math.min(window.scrollY, raiz.scrollHeight - janela));
}

/**
 * A barra do celular se recolhe junto com a rolagem. O quanto, de 0 a 1, vai para o CSS em
 * --recolhida (BarraDeFitas.css). Só o desenho muda: o primeiro toque ou arrasto continua chegando à
 * fita ou à busca.
 */
export function useBarraSuave(caminho: string, ativa: boolean) {
  const barra = useRef<HTMLElement>(null);
  const anterior = useRef(caminho);
  // A mola atravessa a troca de página e a abertura da busca, e a barra cresce de onde está.
  const mola = useRef<Mola>({ valor: 0, velocidade: 0 });

  useLayoutEffect(() => {
    const elemento = barra.current;
    if (!elemento) return;
    const nav = elemento;
    const mudouDePagina = anterior.current !== caminho;
    anterior.current = caminho;

    const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");
    const eventos = new AbortController();
    const { signal } = eventos;
    let destino = 0;
    let posicao = lerPosicao();
    let rolou = false;
    let tocandoNaBarra = false;
    let dedoNaTela = false;
    // Ao voltar, a página pode restaurar a posição de leitura.
    let pausaAte = mudouDePagina ? performance.now() + 140 : 0;
    let quadro = 0;
    let quadroAnterior: number | null = null;
    let parada: ReturnType<typeof setTimeout> | undefined;

    function medir() {
      const agora = lerPosicao();
      const deslocou = agora - posicao;
      posicao = agora;
      const inteira =
        tocandoNaBarra ||
        performance.now() < pausaAte ||
        document.querySelector("dialog[open], textarea:focus, input:focus") ||
        nav.querySelector(":focus-visible");
      destino = inteira ? 0 : recolherComARolagem(destino, deslocou, posicao);
    }

    function desenhar(agora: number) {
      quadro = 0;
      if (rolou) medir();
      rolou = false;

      const segundos = quadroAnterior === null ? 1 / 60 : (agora - quadroAnterior) / 1000;
      quadroAnterior = agora;
      if (!menosMovimento.matches) {
        mola.current = seguirComMola(mola.current, destino, Math.min(segundos, QUADRO_MAIS_LONGO));
      } else if (destino === 0 || destino === 1) {
        // Sem animação, só os dois tamanhos, e nenhum no meio.
        mola.current = { valor: destino, velocidade: 0 };
      }

      const { valor, velocidade } = mola.current;
      const andando = !menosMovimento.matches && (valor !== destino || velocidade !== 0);
      nav.style.setProperty("--recolhida", String(valor));
      nav.toggleAttribute("data-movendo", andando);
      if (andando) pedirQuadro();
      else quadroAnterior = null;
    }

    function pedirQuadro() {
      if (!quadro) quadro = requestAnimationFrame(desenhar);
    }

    function esperarParar() {
      clearTimeout(parada);
      parada = setTimeout(() => {
        if (dedoNaTela) return;
        destino = terminarDeRecolher(destino);
        pedirQuadro();
      }, PAROU_DE_ROLAR);
    }

    function rolar() {
      rolou = true;
      pedirQuadro();
      esperarParar();
    }

    function encostar() {
      dedoNaTela = true;
    }

    function levantar(evento: TouchEvent) {
      dedoNaTela = evento.touches.length > 0;
      esperarParar();
    }

    function expandir() {
      pausaAte = performance.now() + 240;
      destino = 0;
      posicao = lerPosicao();
      pedirQuadro();
    }

    function tocar() {
      tocandoNaBarra = true;
      expandir();
    }

    function soltar() {
      if (!tocandoNaBarra) return;
      tocandoNaBarra = false;
      expandir();
    }

    if (mola.current.valor !== 0) pedirQuadro();
    if (ativa) {
      window.addEventListener("scroll", rolar, { passive: true, signal });
      window.addEventListener("touchstart", encostar, { passive: true, signal });
      window.addEventListener("touchend", levantar, { passive: true, signal });
      window.addEventListener("touchcancel", levantar, { passive: true, signal });
      nav.addEventListener("pointerdown", tocar, { capture: true, signal });
      nav.addEventListener("focusin", expandir, { signal });
      nav.addEventListener("click", expandir, { capture: true, signal });
      window.addEventListener("pointerup", soltar, { capture: true, signal });
      window.addEventListener("pointercancel", soltar, { capture: true, signal });
    }
    return () => {
      eventos.abort();
      clearTimeout(parada);
      cancelAnimationFrame(quadro);
    };
  }, [ativa, caminho]);

  return barra;
}
