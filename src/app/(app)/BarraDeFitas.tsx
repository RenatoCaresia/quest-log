"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { Icone } from "@/components/Icone";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import { fitaEmbaixoDoDedo, TELAS, telaDaRota, virouArrasto, type Tela } from "@/lib/navegacao/barra";
import { INFO_DAS_TELAS } from "./telas";

type Gesto = { x0: number; arrastando: boolean };

/** Vibração curta no Android. O iPhone não deixa sites vibrarem, então lá não acontece nada. */
function vibrar(padrao: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(padrao);
}

/** Um carretel visto pela janela da fita. Gira quando a fita está no aparelho. */
function Carretel() {
  return (
    <svg className="fita-carretel" width="11" height="11" viewBox="0 0 14 14">
      <circle cx="7" cy="7" r="6.8" fill="#241e2e" />
      <circle className="fita-cubo" cx="7" cy="7" r="4.2" />
      <circle cx="7" cy="7" r="4.2" fill="none" stroke="#241e2e" strokeWidth="1.6" strokeDasharray="1.4 2" />
      <circle cx="7" cy="7" r="1.3" fill="#241e2e" />
    </svg>
  );
}

/**
 * A barra do celular (S2-02): uma fita VHS por tela, e a da tela atual fica inserida no
 * aparelho. Tocar numa fita troca de tela; arrastar o dedo ergue a fita embaixo dele, e
 * soltar insere essa fita. Critérios em docs/features/s2-02-barra-do-app.feature.
 */
export function BarraDeFitas() {
  const caminho = usePathname();
  const router = useRouter();
  const atual = telaDaRota(caminho);
  const [erguida, setErguida] = useState<Tela | null>(null);
  const gesto = useRef<Gesto | null>(null);
  // Depois de um arrasto, o navegador ainda dispara um clique: ele não pode trocar de tela de novo.
  const ignorarClique = useRef(false);

  function comecar(evento: PointerEvent<HTMLDivElement>) {
    gesto.current = { x0: evento.clientX, arrastando: false };
    ignorarClique.current = false;
  }

  function mover(evento: PointerEvent<HTMLDivElement>) {
    const atualGesto = gesto.current;
    if (!atualGesto) return;
    if (!atualGesto.arrastando) {
      if (!virouArrasto(evento.clientX - atualGesto.x0)) return;
      atualGesto.arrastando = true;
      // O dedo continua "preso" à barra mesmo se sair dela durante o arrasto.
      evento.currentTarget.setPointerCapture?.(evento.pointerId);
    }
    const caixa = evento.currentTarget.getBoundingClientRect();
    const tela = TELAS[fitaEmbaixoDoDedo(evento.clientX - caixa.left, caixa.width)];
    if (tela !== erguida) {
      if (erguida !== null) vibrar(5);
      setErguida(tela);
    }
  }

  function terminar() {
    const atualGesto = gesto.current;
    gesto.current = null;
    if (!atualGesto?.arrastando) return;
    // Só o clique que vem logo depois de soltar é do arrasto: no próximo instante a trava
    // sai, para um Enter do teclado (que não começa com toque) não ser cancelado.
    ignorarClique.current = true;
    setTimeout(() => {
      ignorarClique.current = false;
    }, 0);
    const destino = erguida;
    setErguida(null);
    if (destino && destino !== atual) {
      vibrar([8, 50, 16]);
      router.push(INFO_DAS_TELAS[destino].href);
    }
  }

  function cancelar() {
    gesto.current = null;
    setErguida(null);
  }

  function escolher(evento: MouseEvent<HTMLAnchorElement>, tela: Tela) {
    if (ignorarClique.current || tela === atual) {
      ignorarClique.current = false;
      evento.preventDefault();
      return;
    }
    // Com um item da busca ainda a caminho do servidor, o Backlog espera ele chegar; a fita
    // vibra no clique de verdade, depois da espera.
    if (tela === "backlog") esperarGravarAntesDeIr(evento);
    if (evento.defaultPrevented) return;
    vibrar([8, 50, 16]);
  }

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 bg-[linear-gradient(180deg,transparent_0%,var(--color-fundo)_30%)] px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden"
    >
      <div
        className="aparelho"
        onPointerDown={comecar}
        onPointerMove={mover}
        onPointerUp={terminar}
        onPointerCancel={cancelar}
      >
        <span aria-hidden="true" className="aparelho-frente" />
        {TELAS.map((tela) => {
          const info = INFO_DAS_TELAS[tela];
          return (
            <Link
              key={tela}
              href={info.href}
              aria-current={tela === atual ? "page" : undefined}
              onClick={(evento) => escolher(evento, tela)}
              draggable={false}
              className="fita-link"
              style={{ "--cor-da-fita": info.cor } as CSSProperties}
            >
              <span aria-hidden="true" className="fita" data-erguida={tela === erguida && tela !== atual}>
                <span className="fita-listras fita-listras-cima" />
                <span className="fita-aba" />
                <span className="fita-janela fita-janela-esquerda">
                  <Carretel />
                </span>
                <span className="fita-etiqueta">
                  <span className="fita-faixa" />
                  <span className="fita-simbolo">
                    <Icone nome={info.icone} tamanho={11} />
                  </span>
                </span>
                <span className="fita-janela fita-janela-direita">
                  <Carretel />
                </span>
                <span className="fita-listras fita-listras-baixo" />
              </span>
              {/* A frente do aparelho: a luz da fita que está tocando e a tecla com o nome da tela. */}
              <span className="fita-painel">
                <span aria-hidden="true" className="fita-luz" />
                <span className="fita-tecla">{info.nome}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
