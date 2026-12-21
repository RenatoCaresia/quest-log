"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icone } from "@/components/Icone";
import type { StatusDoItem } from "@/domain/backlog/status";
import { avisoDaVolta, guardarMudanca, tirarMudanca, type AvisoDaVolta as Aviso, type MudancaDeStatus } from "@/lib/backlog/aviso-da-volta";
import { filtrosDoEndereco } from "@/lib/backlog/filtros-no-endereco";

/**
 * Na ficha: quando o item muda de status, por qualquer caminho (o "Marcar como …", a pergunta do
 * fim do progresso ou a lista de status), guarda a mudança para o aviso da volta. A última vale:
 * desmarcar a conclusão antes da volta põe o status novo no lugar. Só depois do servidor: o status
 * vem do banco.
 */
export function LembrarMudanca({ titulo, status }: MudancaDeStatus) {
  const anterior = useRef<StatusDoItem>(status);
  useEffect(() => {
    if (anterior.current === status) return;
    anterior.current = status;
    guardarMudanca({ titulo, status });
  }, [titulo, status]);
  return null;
}

/**
 * No Backlog e no Início: "Matrix foi para Minha estante", com "Ver na estante", uma vez só
 * (docs/features/ql-04-concluir-e-avaliar.feature). Fica à vista na rolagem até a pessoa fechar ou
 * sair, porque a lista volta no ponto em que ela estava. A região de status existe sempre, para o
 * leitor de tela anunciar o aviso quando ele aparece.
 */
export function AvisoDaVolta() {
  const [aviso] = useState(criarAviso);
  // O HTML do servidor vem sem o aviso (a sessão só existe no navegador), e o navegador o põe
  // logo depois de hidratar, sem diferença entre os dois.
  const mostrado = useSyncExternalStore(aviso.assinar, aviso.ler, semAviso);
  return (
    <div role="status" className="aviso-da-volta-lugar">
      {mostrado && (
        <p className="aviso-da-volta">
          <span>{mostrado.texto}</span>
          {/* No Backlog, o link só troca o filtro: o aviso sai, porque já levou ao lugar. */}
          <Link href={mostrado.href} className="aviso-da-volta-link" onClick={aviso.dispensar}>
            {mostrado.link}
          </Link>
          <button type="button" aria-label="Fechar o aviso" className="aviso-da-volta-fechar" onClick={aviso.dispensar}>
            <Icone nome="fechar" tamanho={18} />
          </button>
        </p>
      )}
    </div>
  );
}

const semAviso = () => null;

/**
 * O aviso de uma página. Com o cacheComponents, o Next não desmonta a página ao sair: ele a
 * guarda escondida (o <Activity> do React) e a mostra de novo na volta, com o mesmo estado. O
 * que roda de novo a cada volta é a assinatura, então é nela que a sessão é lida: a mudança de
 * status desde a última vez, ou nada, e o aviso da visita anterior sai.
 */
function criarAviso() {
  let mostrado: Aviso | null = null;
  let avisar = () => {};
  return {
    assinar(novoAvisar: () => void) {
      avisar = novoAvisar;
      const mudanca = tirarNestaPassada();
      const filtro = window.location.pathname === "/backlog" ? filtrosDoEndereco(new URLSearchParams(window.location.search)).status : null;
      mostrado = mudanca && avisoDaVolta(mudanca, filtro);
      avisar();
      return () => {
        // A página saiu da tela: o aviso já foi visto.
        mostrado = null;
        avisar = () => {};
      };
    },
    ler: () => mostrado,
    dispensar() {
      mostrado = null;
      avisar();
    },
  };
}

/**
 * O que saiu da sessão nesta mesma passada do React. No modo estrito do desenvolvimento, ele
 * assina, desfaz e assina de novo de uma vez só: a segunda assinatura precisa achar o mesmo aviso.
 */
let tiradoNestaPassada: MudancaDeStatus | null | undefined;

function tirarNestaPassada(): MudancaDeStatus | null {
  if (tiradoNestaPassada === undefined) {
    tiradoNestaPassada = tirarMudanca();
    queueMicrotask(() => {
      tiradoNestaPassada = undefined;
    });
  }
  return tiradoNestaPassada;
}
