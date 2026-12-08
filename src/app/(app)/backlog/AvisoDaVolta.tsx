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
  const [aviso] = useState(criarAviso);
  // O HTML do servidor vem sem o aviso (a sessão só existe no navegador), e o navegador o põe
  // logo depois de hidratar, sem diferença entre os dois.
  const concluido = useSyncExternalStore(aviso.assinar, aviso.ler, semAviso);
  return (
    <div role="status">
      {concluido && (
        <p className="aviso-da-volta">
          <span>{textoDoAvisoDaVolta(concluido.titulo)}</span>
          {/* No Backlog, o link só troca o filtro: o aviso sai, porque já levou ao lugar. */}
          <Link href={ENDERECO_DOS_CONCLUIDOS} className="aviso-da-volta-link" onClick={aviso.dispensar}>
            Ver nos concluídos
          </Link>
        </p>
      )}
    </div>
  );
}

const semAviso = () => null;

/**
 * O aviso de uma página. Com o cacheComponents, o Next não desmonta a página ao sair: ele a
 * guarda escondida (o <Activity> do React) e a mostra de novo na volta, com o mesmo estado. O
 * que roda de novo a cada volta é a assinatura, então é nela que a sessão é lida: o título
 * concluído desde a última vez, ou nada, e o aviso da visita anterior sai.
 */
function criarAviso() {
  let concluido: ConcluidoAgora | null = null;
  let avisar = () => {};
  return {
    assinar(novoAvisar: () => void) {
      avisar = novoAvisar;
      concluido = tirarNestaPassada();
      avisar();
      return () => {
        // A página saiu da tela: o aviso já foi visto.
        concluido = null;
        avisar = () => {};
      };
    },
    ler: () => concluido,
    dispensar() {
      concluido = null;
      avisar();
    },
  };
}

/**
 * O que saiu da sessão nesta mesma passada do React. No modo estrito do desenvolvimento, ele
 * assina, desfaz e assina de novo de uma vez só: a segunda assinatura precisa achar o mesmo aviso.
 */
let tiradoNestaPassada: ConcluidoAgora | null | undefined;

function tirarNestaPassada(): ConcluidoAgora | null {
  if (tiradoNestaPassada === undefined) {
    tiradoNestaPassada = tirarConcluido();
    queueMicrotask(() => {
      tiradoNestaPassada = undefined;
    });
  }
  return tiradoNestaPassada;
}
