import Link from "next/link";
import type { CSSProperties } from "react";
import { nomeDoStatus } from "@/domain/backlog/status";
import { rotuloDoItem, type ItemDoBacklog } from "@/lib/backlog/lista";
import { CapaVhs } from "../busca/CapaVhs";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { PrateleiraVazia } from "../busca/PecasDaBusca";

/**
 * A lista do Backlog (QL-03): as capas do que a pessoa adicionou, do mais recente para o
 * mais antigo, com o status embaixo. Os filtros e a mudança de status vêm na QL-04.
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
    <ul aria-label="Seu backlog" className="grade-de-capas lista-do-backlog">
      {itens.map((item) => (
        <li key={item.id} className="grade-de-capas-item">
          {/* O desenho é só visual; o leitor de tela lê o nome do item, com o status. */}
          <span className="sr-only">{rotuloDoItem(item)}</span>
          <span className="capa-desenho">
            <CapaVhs resultado={item} mostrarNota={false} />
          </span>
          <span
            aria-hidden="true"
            className="capa-acao"
            style={{ "--cor-da-midia": INFO_DAS_MIDIAS[item.midia].cor } as CSSProperties}
          >
            <span className="capa-acao-selo">{nomeDoStatus(item.status, item.midia)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
