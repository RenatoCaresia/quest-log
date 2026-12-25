"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useRef, useState, type MouseEvent } from "react";
import { consultaDaSecao, filtrosDoEndereco } from "@/lib/backlog/filtros-no-endereco";
import { gravacoesDoBacklog } from "@/lib/backlog/gravacoes";
import { voltaDaFicha } from "@/lib/backlog/volta-da-ficha";
import { ANCORA_DO_CARD } from "@/lib/inicio/tela";
import { enderecoDoHistorico, recorteDoEndereco } from "@/lib/perfil/historico-no-endereco";

/** O que o link mostra enquanto espera uma gravação da ficha voltar do servidor. */
export const SALVANDO_ANTES_DE_VOLTAR = "Salvando antes de voltar…";

/**
 * O "← Backlog" da página do item. O card leva os filtros do Backlog no endereço, e a volta
 * os devolve, ligados como estavam (decisão de 06/12/2026), com a lista no mesmo ponto (15/12/2026).
 * Só passam os filtros que existem.
 * Quem veio do card do Início (`?de=inicio`, QL-08) volta para o Início, com o card na âncora,
 * para o foco voltar a ele (o Início em lista, 14/12/2026). Quem veio dos favoritos (`?de=perfil`, QL-13)
 * volta para o Perfil. Quem veio do histórico (`?de=historico`) volta ao mesmo filtro e ao mesmo ponto.
 */
export function VoltarAoBacklog() {
  const parametros = useSearchParams();
  const { id } = useParams<{ id: string }>();
  if (parametros.get("de") === "amigos") return <LinkDeVolta href="/inicio/amigos" destino="Amigos" scroll={false} />;
  if (parametros.get("de") === "inicio") return <LinkDeVolta href={`/inicio#${ANCORA_DO_CARD}${encodeURIComponent(id)}`} destino="Início" />;
  // A Busca guarda o termo, o filtro, a posição e o foco (BuscaDoApp): a volta não sobe a página.
  if (parametros.get("de") === "busca") return <VoltarABusca />;
  if (parametros.get("de") === "perfil") return <LinkDeVolta href="/perfil" destino="Perfil" />;
  if (parametros.get("de") === "historico") {
    return <LinkDeVolta href={enderecoDoHistorico(recorteDoEndereco(parametros))} destino="Histórico" scroll={!voltaDaFicha.temSaida()} aoVoltar={voltaDaFicha.voltar} />;
  }
  return <LinkDoBacklog consulta={consultaDaSecao(filtrosDoEndereco(parametros))} />;
}

/** O "← Busca" da ficha e da página de um título que não está no backlog. */
export function VoltarABusca() {
  return <LinkDeVolta href="/busca" destino="Busca" scroll={false} />;
}

export function LinkDoBacklog({ consulta = "" }: { consulta?: string }) {
  // Com um ponto para onde voltar, o Backlog rola até ele: o Next não sobe a página antes.
  return <LinkDeVolta href={`/backlog${consulta}`} destino="Backlog" scroll={!voltaDaFicha.temSaida()} aoVoltar={voltaDaFicha.voltar} />;
}

/**
 * Com uma gravação da ficha a caminho, a volta avisa "Salvando antes de voltar…" e só sai
 * quando ela termina; se falhar, fica na ficha, que mostra o erro (P3 da revisão integrada,
 * docs/features/ql-04-concluir-e-avaliar.feature). O que abre outra aba segue na hora.
 */
type PropsDaVolta = { href: string; destino: string; scroll?: boolean; /** A volta começou, nesta mesma aba. */ aoVoltar?: () => void };

function LinkDeVolta({ href, destino, scroll, aoVoltar }: PropsDaVolta) {
  const [esperando, setEsperando] = useState(false);
  // O segundo toque chega antes de a tela mudar: a ref já sabe que está esperando.
  const esperandoAgora = useRef(false);

  function aoClicar(evento: MouseEvent<HTMLAnchorElement>) {
    if (esperandoAgora.current) {
      evento.preventDefault();
      return;
    }
    if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    if (!gravacoesDoBacklog.pendente()) {
      aoVoltar?.();
      return;
    }
    evento.preventDefault();
    const link = evento.currentTarget;
    esperandoAgora.current = true;
    setEsperando(true);
    void gravacoesDoBacklog.esperar().then((deuCerto) => {
      esperandoAgora.current = false;
      setEsperando(false);
      // Já sem nada a caminho, o clique de novo navega como sempre.
      if (deuCerto) link.click();
    });
  }

  return (
    <>
      <Link href={href} scroll={scroll} className="voltar-ao-backlog" aria-busy={esperando || undefined} onClick={aoClicar}>
        {esperando ? (
          SALVANDO_ANTES_DE_VOLTAR
        ) : (
          <>
            <span aria-hidden="true">←</span> {destino}
          </>
        )}
      </Link>
      {/* O nome do link muda com o foco nele, e nem todo leitor de tela anuncia isso. */}
      <span role="status" className="sr-only">
        {esperando ? SALVANDO_ANTES_DE_VOLTAR : ""}
      </span>
    </>
  );
}
