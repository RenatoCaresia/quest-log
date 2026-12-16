"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";

/**
 * A janela de criar uma quest ou uma meta (decidido em 15/12/2026) e a do detalhe de uma conquista
 * (QL-06): no celular, uma folha que sobe
 * do pé da tela; no computador, uma caixa no meio. O <dialog> nativo prende o foco, fecha com Esc e
 * devolve o foco ao botão que a abriu; tocar fora dela também fecha. Quem a usa só a desenha
 * enquanto está aberta, para o formulário começar sempre do zero.
 */
export function Janela({
  ref: janela,
  titulo,
  topo,
  aoFechar,
  children,
}: {
  /** Quem abre também fecha: com "Cancelar" e depois de criar. */
  ref: RefObject<HTMLDialogElement | null>;
  titulo: string;
  /** O que vem antes do título, como a estrela da conquista. */
  topo?: ReactNode;
  aoFechar: () => void;
  children: ReactNode;
}) {
  const idDoTitulo = useId();
  const cabecalho = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const dialogo = janela.current;
    if (!dialogo || dialogo.open) return;
    dialogo.showModal();
    // O navegador pararia na primeira opção de mídia, mesmo com outra marcada. Sem formulário, o foco
    // começa no título, e não no "Fechar", lá embaixo.
    (dialogo.querySelector<HTMLElement>("input:checked") ?? dialogo.querySelector<HTMLElement>("input") ?? cabecalho.current)?.focus();
  }, [janela]);

  return (
    <dialog
      ref={janela}
      className="folha-mostrar folha-de-confirmar janela-de-criar"
      aria-labelledby={idDoTitulo}
      onClose={aoFechar}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) janela.current?.close();
      }}
    >
      <div className="folha-mostrar-conteudo">
        {topo}
        <h2 ref={cabecalho} id={idDoTitulo} tabIndex={-1} className="m-0 text-subtitulo font-bold [overflow-wrap:anywhere]">
          {titulo}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
