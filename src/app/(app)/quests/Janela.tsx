"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";

/**
 * A janela de criar uma quest ou uma meta (decidido em 15/12/2026), a do detalhe de uma conquista
 * (QL-06), as da conta (QL-12) e a de editar o perfil (QL-13): no celular, uma folha que sobe do pé da tela; no computador, uma caixa no meio. O <dialog> nativo prende o foco, fecha com Esc e
 * devolve o foco ao botão que a abriu; tocar fora dela também fecha. Quem a usa só a desenha
 * enquanto está aberta, para o formulário começar sempre do zero.
 */
export function Janela({
  ref: janela,
  titulo,
  topo,
  comecarPeloTitulo = false,
  className,
  aoFechar,
  children,
}: {
  /** Quem abre também fecha: com "Cancelar" e depois de criar. */
  ref: RefObject<HTMLDialogElement | null>;
  titulo: string;
  /** O que vem antes do título, como a estrela da conquista. */
  topo?: ReactNode;
  /** O foco começa no título, e não no primeiro campo, quando há algo para ler antes de preencher. */
  comecarPeloTitulo?: boolean;
  /** Para uma janela com outra medida, como a de editar o perfil. */
  className?: string;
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
    const campo = dialogo.querySelector<HTMLElement>("input:checked") ?? dialogo.querySelector<HTMLElement>("input");
    (comecarPeloTitulo ? cabecalho.current : (campo ?? cabecalho.current))?.focus();
  }, [janela, comecarPeloTitulo]);

  return (
    <dialog
      ref={janela}
      className={`folha-mostrar folha-de-confirmar janela-de-criar ${className ?? ""}`}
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
