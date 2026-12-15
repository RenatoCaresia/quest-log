import Link from "next/link";
import type { CSSProperties, MouseEvent } from "react";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { barraDoProgresso } from "@/domain/progresso/progresso";
import { linhaDoProgressoNoCard, type ItemDoBacklog } from "@/lib/backlog/lista";
import { linhaQueSeVe } from "@/lib/inicio/tela";
import { progressoDoCard } from "@/lib/progresso/tela";
import { CapaVhs } from "../busca/CapaVhs";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { PrateleiraVazia } from "../busca/PecasDaBusca";
import { AtivarToque } from "./AtivarToque";
import { Coracao } from "./Coracao";
import { Estrelas } from "./Estrelas";
import { RotuloComData, StatusComData } from "./StatusComData";

type Props = {
  itens: readonly ItemDoBacklog[];
  consulta?: string;
  /** Guarda o ponto da lista, para a volta da ficha. */
  aoAbrirAFicha?: (evento: MouseEvent<HTMLAnchorElement>, id: string, posicao: number) => void;
};

/**
 * A lista do Backlog (QL-03): o que a pessoa adicionou, do mais recente para o mais antigo.
 * No celular, uma linha por item, como a da busca, com o status à direita; no computador, uma
 * grade de capas, com o título e o status embaixo. É um desenho só, que o CSS
 * arruma em cada tela. Cada card abre a página do item (QL-04), onde o status muda, levando
 * os filtros do endereço (`consulta`), para o "voltar" da página do item encontrá-los ligados.
 */
export function ListaDoBacklog({ itens, consulta = "", aoAbrirAFicha }: Props) {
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
              {/* O desenho é só visual; o link tem o nome do item, com o status, e cobre o card
                  inteiro pelo CSS. Assim o coração (QL-04) fica por cima, sem botão dentro de link. */}
              <Link
                href={`/backlog/${item.id}${consulta}`}
                className="item-do-backlog-link"
                data-card={item.id}
                onClick={(evento) => aoAbrirAFicha?.(evento, item.id, posicao)}
              >
                <span className="sr-only">
                  <RotuloComData item={item} />
                </span>
              </Link>
              <CapaVhs resultado={item} />
              <span aria-hidden="true" className="item-do-backlog-texto">
                <span className="item-do-backlog-titulo">{item.titulo}</span>
                <span className="item-do-backlog-meta">
                  <IconeDaMidia midia={item.midia} tamanho={18} />
                  {item.ano ? `${info.nome} · ${item.ano}` : info.nome}
                </span>
              </span>
              <span aria-hidden="true" className="item-do-backlog-status">
                <IconeDaMidia midia={item.midia} tamanho={16} />
                <StatusComData item={item} emDuasPartes />
              </span>
              <ProgressoNoCard item={item} />
              {item.nota !== null && (
                <span className="item-do-backlog-estrelas">
                  <Estrelas nota={item.nota} tamanho={14} />
                </span>
              )}
              <Coracao idNaFonte={item.id} titulo={item.titulo} favorito={item.favorito} className="item-do-backlog-coracao" />
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * O progresso no card (QL-10): "Página 120 de 352" ou "Próximo · T2 E6", com uma barra fina, nos
 * mesmos status da página do item e só depois do primeiro registro. É só visual: o nome do
 * link do card já diz o progresso ao leitor de tela.
 */
function ProgressoNoCard({ item }: { item: ItemDoBacklog }) {
  const progresso = progressoDoCard(item);
  const linha = linhaDoProgressoNoCard(item);
  if (progresso === null || linha === null) return null;
  const barra = barraDoProgresso(progresso);
  return (
    <span aria-hidden="true" className="item-do-backlog-progresso">
      <span>{linhaQueSeVe(linha)}</span>
      {barra !== null && (
        <span className="progresso-barra progresso-barra-fina">
          <span className="progresso-barra-cheia" style={{ width: `${barra}%` }} />
        </span>
      )}
    </span>
  );
}
