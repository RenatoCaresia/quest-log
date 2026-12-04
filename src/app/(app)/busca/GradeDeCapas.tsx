"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { rotuloDaCapa } from "@/lib/busca/tela";
import { virouArrasto } from "@/lib/navegacao/barra";
import { AcaoDaCapa } from "./AcaoDaCapa";
import { CapaVhs } from "./CapaVhs";

/** Quanto tempo o dedo fica parado numa capa para começar a folhear. */
const SEGURAR_MS = 220;

type Gesto = { x0: number; y0: number; relogio: ReturnType<typeof setTimeout> };

/** Vibração curta no Android. O iPhone não deixa sites vibrarem, então lá não acontece nada. */
function vibrar(padrao: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(padrao);
}

/** O id da capa embaixo do dedo, ou null fora das capas. */
function capaEmbaixoDoDedo(x: number, y: number): string | null {
  const alvo = document.elementFromPoint(x, y);
  return alvo?.closest<HTMLElement>("[data-id]")?.dataset.id ?? null;
}

/**
 * A grade de capas em 2 colunas do celular (QL-02). Tocar numa capa a destaca; segurar e
 * passar o dedo folheia, destacando a capa embaixo dele. Arrastar sem segurar continua
 * rolando a tela. Embaixo de cada capa, o "Adicionar" ou o selo do backlog (QL-03).
 * Critérios em docs/features/ql-02-busca.feature e ql-03-adicionar.feature.
 */
type Props = {
  resultados: readonly ResultadoDaBusca[];
  /** O status de cada resultado no backlog, ou null (QL-03). */
  statusDe: (id: string) => StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
};

export function GradeDeCapas({ resultados, statusDe, aoAdicionar }: Props) {
  const [destacada, setDestacada] = useState<string | null>(null);
  const [folheando, setFolheando] = useState(false);
  const lista = useRef<HTMLUListElement>(null);
  const gesto = useRef<Gesto | null>(null);
  // Refs, e não estado, porque os eventos do dedo chegam mais rápido que a tela redesenha.
  const folheandoAgora = useRef(false);
  const ultimaNoDedo = useRef<string | null>(null);
  // Depois de folhear, o navegador ainda dispara um clique na capa onde o dedo saiu.
  const ignorarClique = useRef(false);

  // Enquanto folheia, o dedo mexe nas capas, e não na rolagem da tela. Só um ouvinte
  // "não passivo" pode impedir a rolagem, e o React não deixa declarar um assim.
  useEffect(() => {
    const ul = lista.current;
    if (!ul) return;
    const segurarRolagem = (evento: TouchEvent) => {
      if (folheandoAgora.current && evento.cancelable) evento.preventDefault();
    };
    ul.addEventListener("touchmove", segurarRolagem, { passive: false });
    return () => ul.removeEventListener("touchmove", segurarRolagem);
  }, []);

  function destacarNoDedo(id: string | null) {
    if (!id || id === ultimaNoDedo.current) return;
    if (ultimaNoDedo.current !== null) vibrar(5);
    ultimaNoDedo.current = id;
    setDestacada(id);
  }

  function soltar() {
    if (gesto.current) clearTimeout(gesto.current.relogio);
    gesto.current = null;
    ultimaNoDedo.current = null;
    if (!folheandoAgora.current) return;
    folheandoAgora.current = false;
    setFolheando(false);
    ignorarClique.current = true;
    setTimeout(() => {
      ignorarClique.current = false;
    }, 0);
  }

  function comecar(evento: PointerEvent<HTMLUListElement>) {
    // No computador, o mouse só passa por cima; folhear é coisa de dedo.
    if (evento.pointerType === "mouse") return;
    soltar();
    const { clientX: x, clientY: y, pointerId } = evento;
    const ul = evento.currentTarget;
    gesto.current = {
      x0: x,
      y0: y,
      relogio: setTimeout(() => {
        folheandoAgora.current = true;
        setFolheando(true);
        vibrar(12);
        // O dedo continua "preso" à grade mesmo se passar da borda dela.
        ul.setPointerCapture?.(pointerId);
        destacarNoDedo(capaEmbaixoDoDedo(x, y));
      }, SEGURAR_MS),
    };
  }

  function mover(evento: PointerEvent<HTMLUListElement>) {
    const atual = gesto.current;
    if (!atual) return;
    if (!folheandoAgora.current) {
      // Mexeu antes de completar o tempo de segurar: é rolagem, não folhear.
      if (virouArrasto(evento.clientX - atual.x0) || virouArrasto(evento.clientY - atual.y0)) soltar();
      return;
    }
    destacarNoDedo(capaEmbaixoDoDedo(evento.clientX, evento.clientY));
  }

  return (
    <ul
      ref={lista}
      aria-label="Fitas encontradas"
      className="grade-de-capas"
      data-folheando={folheando || undefined}
      onPointerDown={comecar}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onContextMenu={(evento) => {
        // Segurar o dedo abriria o menu do navegador por cima das capas.
        if (folheandoAgora.current || gesto.current) evento.preventDefault();
      }}
    >
      {resultados.map((resultado, posicao) => (
        <li
          key={resultado.id}
          data-id={resultado.id}
          data-destaque={resultado.id === destacada || undefined}
          className="grade-de-capas-item"
          style={{ animationDelay: `${Math.min(posicao, 12) * 50}ms` }}
        >
          <span className="capa-desenho">
            <CapaVhs resultado={resultado} />
            {/* O botão fica por cima do desenho, sem texto dentro: o nome dele diz tudo. */}
            <button
              type="button"
              className="capa-botao"
              aria-pressed={resultado.id === destacada}
              aria-label={rotuloDaCapa(resultado)}
              onClick={() => {
                if (ignorarClique.current) return;
                vibrar(5);
                setDestacada(resultado.id);
              }}
            />
          </span>
          <AcaoDaCapa
            resultado={resultado}
            status={statusDe(resultado.id)}
            aoAdicionar={(alvo) => {
              if (ignorarClique.current) return;
              // Um toque mais marcante que o do destaque: o item entrou no backlog.
              vibrar([10, 40, 18]);
              setDestacada(alvo.id);
              aoAdicionar(alvo);
            }}
          />
        </li>
      ))}
    </ul>
  );
}
