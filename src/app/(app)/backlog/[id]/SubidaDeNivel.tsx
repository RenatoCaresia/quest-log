"use client";

import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { animar, espera } from "@/lib/animacao";
import { CORES_DO_ECO, ecoDoNumero } from "./eco-do-numero";

type Props = {
  nivel: number;
  /** A cor da mídia, para a luz do fundo. */
  cor: string;
  /** O quadrado do nível na caixa, para onde o número vai. */
  destino: RefObject<HTMLElement | null>;
  aoPousar: () => void;
  /** A telinha da conquista, se já está aberta: ela cobre a página, e o número passa por dentro dela. */
  dentro?: HTMLElement;
};

/**
 * O nível novo por cima da tela (QL-05, decidido em 15/12/2026): as listras das quatro mídias
 * passam, o número chega fora de sintonia, o eco dele se abre, e ele pousa no quadrado do nível. É
 * só desenho e não recebe toque: dá para dar a nota ou sair da tela no meio. O leitor de tela ouve
 * o nível no resultado.
 */
export function SubidaDeNivel({ nivel, cor, destino, aoPousar, dentro }: Props) {
  const camada = useRef<HTMLDivElement>(null);
  const pousar = useRef(aoPousar);

  useEffect(() => {
    const parar = new AbortController();
    const elemento = camada.current!;
    elemento.hidden = false;
    subir(elemento, destino, parar.signal).then(
      () => pousar.current(),
      () => {},
    );
    return () => {
      parar.abort();
      // Saiu da ficha no meio: some na hora, sem esperar o React tirar a página escondida.
      elemento.hidden = true;
    };
  }, [destino]);

  return createPortal(
    <div ref={camada} aria-hidden="true" className="subida-de-nivel" style={{ "--cor-da-midia": cor, "--cor-da-tela": cor } as CSSProperties}>
      <div className="subida-de-nivel-fundo" />
      <div className="subida-de-nivel-listras">
        {CORES_DO_ECO.map((listra) => (
          <i key={listra} style={{ background: listra }} />
        ))}
      </div>
      <div className="subida-de-nivel-meio">
        <span className="subida-de-nivel-rotulo">Nível</span>
        <span className="subida-de-nivel-numero">{nivel}</span>
      </div>
      <div className="faixa-de-tracking" />
    </div>,
    dentro ?? document.body,
  );
}

async function subir(camada: HTMLElement, destino: RefObject<HTMLElement | null>, sinal: AbortSignal) {
  const fundo = camada.querySelector(".subida-de-nivel-fundo");
  const rotulo = camada.querySelector(".subida-de-nivel-rotulo");
  const numero = camada.querySelector<HTMLElement>(".subida-de-nivel-numero")!;
  const fica = { fill: "both" } as const;

  animar(fundo, [{ opacity: 0 }, { opacity: 1 }], { ...fica, duration: 140 });
  camada.querySelectorAll(".subida-de-nivel-listras i").forEach((listra, i) =>
    animar(
      listra,
      [
        { transform: "scaleX(0)", transformOrigin: "0 50%" },
        { transform: "scaleX(1)", transformOrigin: "0 50%", offset: 0.36 },
        { transform: "scaleX(1)", transformOrigin: "100% 50%", offset: 0.6 },
        { transform: "scaleX(0)", transformOrigin: "100% 50%" },
      ],
      { ...fica, duration: 820, delay: i * 45, easing: "cubic-bezier(.5,0,.2,1)" },
    ),
  );
  animar(rotulo, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { ...fica, duration: 200, delay: 240 });
  // O número chega fora de sintonia e, parado, as quatro cores do eco saem de baixo dele.
  numero.style.textShadow = "6px 0 0 var(--color-filme), -6px 0 0 var(--color-jogo)";
  animar(
    numero,
    [
      { opacity: 0, transform: "translateX(-46px) scale(1.2)" },
      { opacity: 1, transform: "translateX(8px) scale(1)", offset: 0.7 },
      { opacity: 1, transform: "none" },
    ],
    { ...fica, duration: 260, delay: 130 },
  );
  await espera(390, sinal);
  for (let cores = 1; cores <= CORES_DO_ECO.length; cores++) {
    numero.style.textShadow = ecoDoNumero(cores, 7);
    await espera(70, sinal);
  }
  await espera(330, sinal);

  // E vai para o quadrado do nível, na caixa; se ele não está à vista, só se apaga.
  const daqui = numero.getBoundingClientRect();
  const ate = destino.current?.getBoundingClientRect();
  const aVista = ate && ate.top >= 0 && ate.bottom <= window.innerHeight;
  animar(rotulo, [{ opacity: 1 }, { opacity: 0 }], { ...fica, duration: 120 });
  animar(fundo, [{ opacity: 1 }, { opacity: 0 }], { ...fica, duration: 340, easing: "ease-in" });
  animar(
    numero,
    aVista
      ? [
          { transform: "none", opacity: 1 },
          { opacity: 1, offset: 0.85 },
          {
            transform: `translate(${ate.left + ate.width / 2 - daqui.left - daqui.width / 2}px, ${ate.top + ate.height / 2 - daqui.top - daqui.height / 2}px) scale(${(ate.height / daqui.height) * 0.62})`,
            opacity: 0.2,
          },
        ]
      : [{ opacity: 1 }, { opacity: 0 }],
    { ...fica, duration: 340, easing: "cubic-bezier(.6,0,.3,1)" },
  );
  await espera(320, sinal);
}
