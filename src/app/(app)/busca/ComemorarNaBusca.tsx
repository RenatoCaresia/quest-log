"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, type CSSProperties, type MouseEvent } from "react";
import { nomeDoStatus } from "@/domain/backlog/status";
import type { ComemoracaoNaBusca } from "@/lib/backlog/na-busca";
import { Comemoracao } from "../backlog/[id]/Comemoracao";
import { textoDeConcluido } from "../backlog/[id]/Concluir";
import { INFO_DAS_MIDIAS } from "./midias";

type Props = {
  comemoracao: Omit<ComemoracaoNaBusca, "resultado"> & { resultado: Pick<ComemoracaoNaBusca["resultado"], "id" | "midia" | "titulo"> };
  /** A ficha do título, para dar a nota, e o que guardar antes de ir. Sem ela, fechar já leva à ficha. */
  ficha?: string;
  aoAbrirFicha?: (evento: MouseEvent<HTMLAnchorElement>, id: string) => void;
  aoFechar: () => void;
  voltar?: string;
  /** O que aconteceu, quando não foi uma mudança de status: "Temporada terminada". */
  momento?: string;
};

/**
 * A comemoração da ficha por cima da Busca (QL-03, decidido em 17/12/2026), quando adicionar ou trocar
 * o status deu mais que o XP do título. Ao fechar, a Busca continua no mesmo ponto, com o foco de onde
 * a pessoa saiu: o <dialog> nativo cuida disso.
 */
export function ComemorarNaBusca({ comemoracao: { resultado, status, xp }, ficha, aoAbrirFicha, aoFechar, voltar = "Voltar à Busca", momento }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const conclusao = useMemo(() => ({ xp, nota: null }), [xp]);
  const concluiu = status === "concluido";
  const titulo = momento ?? (concluiu ? textoDeConcluido(resultado.midia) : nomeDoStatus(status, resultado.midia));

  // Abre antes de a comemoração pôr o foco no título dela. Saiu para outra tela com ela aberta: fecha,
  // porque o Next guarda a Busca escondida, e um <dialog> aberto ainda travaria a página.
  useLayoutEffect(() => {
    const este = dialogo.current!;
    este.showModal();
    return () => este.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-label={`${resultado.titulo}: ${titulo}`}
      className="folha-mostrar folha-de-confirmar janela-de-criar"
      style={{ "--cor-da-midia": INFO_DAS_MIDIAS[resultado.midia].cor } as CSSProperties}
      // Para o React, o "close" da telinha da conquista, que abre por cima, também passa por aqui.
      onClose={(evento) => {
        if (evento.target === dialogo.current && !dialogo.current.open) aoFechar();
      }}
      onClick={(evento) => {
        if (evento.target === dialogo.current) dialogo.current.close();
      }}
    >
      <div className="folha-mostrar-conteudo">
        <p className="m-0 text-item font-bold [overflow-wrap:anywhere]">{resultado.titulo}</p>
        <Comemoracao midia={resultado.midia} titulo={titulo} conclusao={conclusao} />
        <div className="flex flex-wrap gap-3">
          <button type="button" className="botao botao-principal" onClick={() => dialogo.current?.close()}>
            {voltar}
          </button>
          {concluiu && ficha && (
            <Link href={ficha} prefetch={false} className="botao botao-secundario" onClick={(evento) => aoAbrirFicha?.(evento, resultado.id)}>
              Dar nota
            </Link>
          )}
        </div>
      </div>
    </dialog>
  );
}
