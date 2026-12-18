"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { createPortal, flushSync } from "react-dom";
import { Icone } from "@/components/Icone";
import { nomeDoStatus, statusPossiveis, type StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { rotuloDaSeta } from "@/lib/busca/tela";
import { calcularAsNotas, liberarOSom } from "@/lib/som/som";

/** Escolher um status para um título: ele entra com ele (de null) ou troca o que já tinha. */
export type AoEscolherStatus = (resultado: ResultadoDaBusca, de: StatusDoItem | null, para: StatusDoItem) => void;

type Props = {
  resultado: ResultadoDaBusca;
  /** O status no backlog, ou null se o título ainda não está lá. */
  status: StatusDoItem | null;
  aoEscolher: AoEscolherStatus;
  className?: string;
  tabIndex?: number;
};

/**
 * A seta ao lado do "Adicionar" e do selo (QL-03, decidido em 17/12/2026): adicionar já com outro
 * status, ou trocar o de agora, sem sair da Busca. Só aparecem as mudanças das regras do jogo. Um
 * concluído não tem seta: desmarcar tira XP, e a ficha pergunta antes.
 */
export function EscolherStatus({ resultado, status, aoEscolher, className = "", tabIndex }: Props) {
  const [aberto, setAberto] = useState(false);
  const idDoMenu = useId();
  const seta = useRef<HTMLButtonElement>(null);
  if (status === "concluido") return null;

  function escolher(para: StatusDoItem) {
    // O navegador só libera o som dentro de um toque; a comemoração vem depois, com a resposta.
    liberarOSom();
    const linha = seta.current?.closest("li, section");
    flushSync(() => {
      setAberto(false);
      aoEscolher(resultado, status, para);
    });
    // O menu saiu da tela com o foco: ele volta para a linha do título, que já mostra o status novo.
    linha?.querySelector<HTMLElement>("a[href], button")?.focus();
  }

  return (
    <>
      <button
        ref={seta}
        type="button"
        className={`seta-do-status ${className}`}
        aria-label={rotuloDaSeta(resultado, status)}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? idDoMenu : undefined}
        tabIndex={tabIndex}
        onClick={() => {
          calcularAsNotas();
          setAberto((antes) => !antes);
        }}
      >
        <Icone nome="abrir" tamanho={16} />
      </button>
      {aberto && (
        <Menu id={idDoMenu} seta={seta} titulo={status ? "Mudar para" : "Adicionar como"} rotulo={rotuloDaSeta(resultado, status)} aoFechar={() => setAberto(false)}>
          {statusPossiveis(status ?? "quero").map((para) => (
            <button key={para} type="button" role="menuitem" tabIndex={-1} className="menu-do-status-opcao" onClick={() => escolher(para)}>
              {nomeDoStatus(para, resultado.midia)}
            </button>
          ))}
        </Menu>
      )}
    </>
  );
}

type PropsDoMenu = {
  id: string;
  seta: RefObject<HTMLButtonElement | null>;
  titulo: string;
  rotulo: string;
  aoFechar: () => void;
  children: React.ReactNode;
};

/** Quanto o menu fica longe da seta e das beiradas da tela. */
const FOLGA = 8;

/**
 * O menu fica por cima da página, e não dentro da linha: as fileiras do "Em alta" e a prévia cortam o
 * que passa delas. As setas andam, Enter escolhe, e Esc fecha e volta para a seta.
 */
function Menu({ id, seta, titulo, rotulo, aoFechar, children }: PropsDoMenu) {
  const caixa = useRef<HTMLDivElement>(null);
  const fechar = useRef(aoFechar);
  useEffect(() => {
    fechar.current = aoFechar;
  });

  useLayoutEffect(() => {
    const menu = caixa.current!;
    function posicionar() {
      const daSeta = seta.current?.getBoundingClientRect();
      if (!daSeta) return;
      const { offsetWidth: largura, offsetHeight: altura } = menu;
      const cabeEmbaixo = daSeta.bottom + FOLGA + altura <= window.innerHeight - FOLGA;
      const topo = cabeEmbaixo ? daSeta.bottom + FOLGA : daSeta.top - FOLGA - altura;
      const maisADireita = document.documentElement.clientWidth - largura - FOLGA;
      menu.style.top = `${Math.max(FOLGA, topo)}px`;
      menu.style.left = `${Math.max(FOLGA, Math.min(daSeta.right - largura, maisADireita))}px`;
    }
    posicionar();
    menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    // Rolar a página leva o menu junto com a linha.
    window.addEventListener("scroll", posicionar, { capture: true, passive: true });
    window.addEventListener("resize", posicionar);
    return () => {
      window.removeEventListener("scroll", posicionar, { capture: true });
      window.removeEventListener("resize", posicionar);
    };
  }, [seta]);

  useEffect(() => {
    function aoApertarFora({ target }: PointerEvent) {
      if (!caixa.current?.contains(target as Node) && !seta.current?.contains(target as Node)) fechar.current();
    }
    document.addEventListener("pointerdown", aoApertarFora);
    return () => document.removeEventListener("pointerdown", aoApertarFora);
  }, [seta]);

  function tecla(evento: KeyboardEvent<HTMLDivElement>) {
    // O menu é desenhado na linha da lista, que também anda com as setas e volta ao campo com o Esc.
    evento.stopPropagation();
    const opcoes = [...evento.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    const atual = opcoes.indexOf(document.activeElement as HTMLElement);
    const destinos: Record<string, number> = {
      ArrowDown: (atual + 1) % opcoes.length,
      ArrowUp: (atual - 1 + opcoes.length) % opcoes.length,
      Home: 0,
      End: opcoes.length - 1,
    };
    if (evento.key in destinos) opcoes[destinos[evento.key]].focus();
    else if (evento.key === "Escape" || evento.key === "Tab") {
      aoFechar();
      seta.current?.focus();
    } else return;
    evento.preventDefault();
  }

  return createPortal(
    <div ref={caixa} className="menu-do-status" onKeyDown={tecla}>
      <p aria-hidden="true" className="menu-do-status-titulo">
        {titulo}
      </p>
      <div id={id} role="menu" aria-label={rotulo}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
