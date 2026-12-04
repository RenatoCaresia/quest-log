import Link from "next/link";
import type { CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import { nomeDoStatus } from "@/domain/backlog/status";
import { rotuloDoItem, type ItemDoBacklog } from "@/lib/backlog/lista";
import { CapaVhs } from "../busca/CapaVhs";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { PrateleiraVazia } from "../busca/PecasDaBusca";
import { AtivarToque } from "./AtivarToque";

/**
 * A lista do Backlog (QL-03): o que a pessoa adicionou, do mais recente para o mais antigo.
 * No celular, uma linha por item, como a da busca, com o status à direita; no computador, uma
 * grade de capas VHS pequenas, com o título e o status embaixo. É um desenho só, que o CSS
 * arruma em cada tela. Os filtros e a mudança de status vêm na QL-04.
 */
export function ListaDoBacklog({ itens }: { itens: readonly ItemDoBacklog[] }) {
  if (itens.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2">
        <PrateleiraVazia
          titulo="Prateleira vazia"
          texto="Busque um filme, uma série, um jogo ou um livro e toque em Adicionar."
        />
        <Link href="/busca" className="aviso-da-busca-botao">
          Ir para a Busca
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* Para a capa responder ao dedo também no iPhone. */}
      <AtivarToque />
      <ul aria-label="Seu backlog" className="lista-do-backlog">
        {itens.map((item, posicao) => {
          const info = INFO_DAS_MIDIAS[item.midia];
          const estilo = { "--cor-da-midia": info.cor, animationDelay: `${Math.min(posicao, 12) * 30}ms` } as CSSProperties;
          return (
            <li key={item.id} className="item-do-backlog" data-em-andamento={item.status === "em_andamento" || undefined} style={estilo}>
              {/* O desenho é só visual; o leitor de tela lê o nome do item, com o status. */}
              <span className="sr-only">{rotuloDoItem(item)}</span>
              <CapaVhs resultado={item} />
              <span aria-hidden="true" className="item-do-backlog-texto">
                <span className="item-do-backlog-titulo">{item.titulo}</span>
                <span className="item-do-backlog-meta">
                  <Icone nome={info.icone} tamanho={18} />
                  {item.ano ? `${info.nome} · ${item.ano}` : info.nome}
                </span>
              </span>
              <span aria-hidden="true" className="item-do-backlog-status">
                <Icone nome={info.icone} tamanho={16} />
                {nomeDoStatus(item.status, item.midia)}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
