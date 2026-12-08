"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { StatusDoItem } from "@/domain/backlog/status";
import {
  ENDERECO_DOS_CONCLUIDOS,
  esquecerConcluido,
  guardarConcluido,
  textoDoAvisoDaVolta,
  tirarConcluido,
  type ConcluidoAgora,
} from "@/lib/backlog/aviso-da-volta";

/**
 * Na ficha: quando o item vai para Concluído, por qualquer caminho (o "Marcar como …", a
 * pergunta do fim do progresso ou a lista de status), guarda o título para o aviso da volta. Se
 * a conclusão é desfeita antes da volta, esquece. Só depois do servidor: o status vem do banco.
 */
export function LembrarConclusao({ id, titulo, status }: { id: string; titulo: string; status: StatusDoItem }) {
  const anterior = useRef(status);
  useEffect(() => {
    if (anterior.current === status) return;
    if (status === "concluido") guardarConcluido({ id, titulo });
    else if (anterior.current === "concluido") esquecerConcluido(id);
    anterior.current = status;
  }, [id, titulo, status]);
  return null;
}

/**
 * No Backlog e no Início: "Matrix foi para Concluídos", com "Ver nos concluídos", uma vez só
 * (docs/features/ql-04-concluir-e-avaliar.feature). A região de status existe sempre, para o
 * leitor de tela anunciar o aviso quando ele aparece.
 */
export function AvisoDaVolta() {
  // A sessão do navegador só existe nele: o HTML do servidor vem sem o aviso, e o navegador o
  // põe logo depois de hidratar, sem diferença entre os dois.
  const noNavegador = useSyncExternalStore(semMudancas, () => true, () => false);
  return <div role="status">{noNavegador && <AvisoTirado />}</div>;
}

const semMudancas = () => () => {};

function AvisoTirado() {
  // Tirar da sessão é o que faz o aviso aparecer uma vez só. O React guarda o primeiro valor.
  const [concluido, setConcluido] = useState<ConcluidoAgora | null>(tirarConcluido);
  return (
    <>
      {concluido && (
        <p className="aviso-da-volta">
          <span>{textoDoAvisoDaVolta(concluido.titulo)}</span>
          {/* No Backlog, o link só troca o filtro: o aviso sai, porque já levou ao lugar. */}
          <Link href={ENDERECO_DOS_CONCLUIDOS} className="aviso-da-volta-link" onClick={() => setConcluido(null)}>
            Ver nos concluídos
          </Link>
        </p>
      )}
    </>
  );
}
