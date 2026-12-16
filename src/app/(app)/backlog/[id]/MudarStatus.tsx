"use client";

import { useId, useRef, useState, useTransition } from "react";
import { nomeDoStatus, rotuloDaMudanca, statusPossiveis, type StatusDoItem } from "@/domain/backlog/status";
import { mudarStatusDoItem } from "@/lib/backlog/acoes";
import { gravarNaFicha } from "@/lib/backlog/gravacoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import type { Midia } from "@/lib/busca/resultado";
import { perguntaDeDesmarcar } from "@/lib/progressao/tela";
import type { QuestCompletada } from "@/lib/quests/tela";
import type { MetaCompletada } from "@/lib/quests/tela-das-metas";
import { calcularAsNotas, liberarOSom } from "@/lib/som/som";
import { useXpDaFicha } from "./AvisoDeXp";

type Props = {
  item: Pick<ItemDoBacklog, "id" | "status" | "midia" | "nota">;
  /** As quests que desmarcar a conclusão desfaria, com o XP de cada uma (QL-07). */
  questsDesfeitas?: QuestCompletada[];
  /** A meta do ano que desmarcar a conclusão desfaria, com o XP dela (QL-07). */
  metaDesfeita?: MetaCompletada | null;
  /** No app, a Server Action; nos testes, de mentira. */
  mudar?: typeof mudarStatusDoItem;
};

const ABANDONADO: Record<Midia, string> = { filme: "Filme abandonado", serie: "Série abandonada", livro: "Livro abandonado", jogo: "Jogo abandonado" };

/** O título da comemoração quando a mudança dá XP, como a primeira vez que a pessoa abandona um item. */
function tituloDaMudanca(para: StatusDoItem, midia: Midia): string {
  return para === "abandonado" ? ABANDONADO[midia] : nomeDoStatus(para, midia);
}

/**
 * A lista de status da página do item (QL-04): só as transições da tabela das regras do
 * jogo aparecem. Quem decide de verdade é o banco; a tela só não oferece o que ele recusaria.
 * Desmarcar a conclusão pede confirmação antes, com o XP que sai (QL-05). Se a mudança dá XP, a ficha
 * comemora como em qualquer outro caminho (decidido em 16/12/2026).
 */
export function MudarStatus({ item, questsDesfeitas = [], metaDesfeita = null, mudar = mudarStatusDoItem }: Props) {
  const [aberta, setAberta] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [mudando, iniciar] = useTransition();
  const { mostrarConclusao, mostrarMudanca } = useXpDaFicha();
  const idDaLista = useId();
  const idDoTitulo = useId();
  const idDaPergunta = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const confirmacao = useRef<HTMLDialogElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);
  // Em andamento, concluir é pelo botão próprio, que pergunta antes (decidido em 08/12/2026).
  const opcoes = statusPossiveis(item.status).filter((para) => !(item.status === "em_andamento" && para === "concluido"));

  function escolher(para: (typeof item)["status"]) {
    setErro(null);
    // O navegador só libera o som dentro de um toque; o XP vem depois, com a resposta.
    liberarOSom();
    iniciar(async () => {
      await gravarNaFicha(async () => {
        const resposta = await mudar(item.id, para);
        if (resposta.erro) {
          setErro(resposta.erro);
          return false;
        }
        setAberta(false);
        // A opção escolhida sai da tela com a lista: o foco volta ao botão que a abriu.
        botao.current?.focus();
        setAviso(`Status mudado para ${nomeDoStatus(para, item.midia)}.`);
        if (para === "concluido") mostrarConclusao(resposta.xp);
        else if (resposta.xp) mostrarMudanca(resposta.xp, { midia: item.midia, titulo: tituloDaMudanca(para, item.midia) });
        return true;
      });
    });
  }

  function perguntar() {
    confirmacao.current?.showModal();
    // Começa no Cancelar: um Enter sem querer não tira o XP.
    cancelar.current?.focus();
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <button
        ref={botao}
        type="button"
        className="botao botao-secundario"
        aria-expanded={aberta}
        aria-controls={idDaLista}
        onClick={() => {
          calcularAsNotas();
          setAberta((antes) => !antes);
        }}
      >
        Mudar status
      </button>
      {aberta && (
        <ul id={idDaLista} aria-label="Mudar para" className="opcoes-de-status">
          {opcoes.map((para) => (
            <li key={para}>
              <button
                type="button"
                className="opcao-de-status"
                disabled={mudando}
                // De Concluído, a única saída é desmarcar, que pergunta antes.
                onClick={() => (item.status === "concluido" ? perguntar() : escolher(para))}
              >
                {rotuloDaMudanca(item.status, para, item.midia)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {erro && (
        <p role="alert" className="m-0 text-detalhe text-filme">
          {erro}
        </p>
      )}
      <p role="status" className="sr-only">
        {aviso}
      </p>

      {/* O <dialog> nativo prende o foco, fecha com Esc e devolve o foco a quem abriu.
          Tocar fora dele também cancela. */}
      {item.status === "concluido" && (
        <dialog
          ref={confirmacao}
          className="folha-mostrar folha-de-confirmar"
          aria-labelledby={idDoTitulo}
          aria-describedby={idDaPergunta}
          onClick={(evento) => {
            if (evento.target === evento.currentTarget) confirmacao.current?.close();
          }}
        >
          <div className="folha-mostrar-conteudo">
            <h2 id={idDoTitulo} className="folha-mostrar-titulo">
              Desmarcar conclusão
            </h2>
            <p id={idDaPergunta} className="m-0 px-2 text-corpo">
              {perguntaDeDesmarcar(item, questsDesfeitas, metaDesfeita)}
            </p>
            <div className="flex flex-wrap gap-3 px-2 pt-2">
              <button
                type="button"
                className="botao botao-principal"
                onClick={() => {
                  confirmacao.current?.close();
                  escolher("em_andamento");
                }}
              >
                Desmarcar
              </button>
              <button ref={cancelar} type="button" className="botao botao-secundario" onClick={() => confirmacao.current?.close()}>
                Cancelar
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
