"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Icone } from "@/components/Icone";
import { nomeDoStatus, rotuloDaMudanca, STATUS, statusPossiveis, type StatusDoItem } from "@/domain/backlog/status";
import { mudarStatusDoItem } from "@/lib/backlog/acoes";
import { gravarNaFicha } from "@/lib/backlog/gravacoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { perguntaDeDesmarcar } from "@/lib/progressao/tela";
import type { QuestCompletada } from "@/lib/quests/tela";
import type { MetaCompletada } from "@/lib/quests/tela-das-metas";
import { calcularAsNotas, liberarOSom } from "@/lib/som/som";
import { vibrar } from "@/lib/vibrar";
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

/** O status de agora e para onde ele pode ir, na ordem da tabela das regras do jogo. */
function fileiraDeStatus(atual: StatusDoItem): StatusDoItem[] {
  // Em andamento, concluir é pelo botão próprio, que pergunta antes (decidido em 08/12/2026).
  const destinos = statusPossiveis(atual).filter((para) => !(atual === "em_andamento" && para === "concluido"));
  // Concluído, a outra opção é desmarcar: ela vem depois.
  if (atual === "concluido") return [atual, ...destinos];
  return STATUS.filter((status) => status === atual || destinos.includes(status));
}

/**
 * A fileira de status da ficha (QL-04), sempre à vista, com o status de agora destacado: só as
 * transições da tabela das regras do jogo aparecem. Antes, ela abria num botão "Mudar status", um
 * toque a mais para quatro opções (documento de ajustes de UX, 17/12/2026). Quem decide de verdade é
 * o banco; a tela só não oferece o que ele recusaria. A escolha aparece na hora, e volta se o banco
 * recusar. Desmarcar a conclusão pede confirmação antes, com o XP que sai (QL-05). Se a mudança dá XP,
 * a ficha comemora como em qualquer outro caminho (decidido em 16/12/2026).
 */
export function MudarStatus({ item, questsDesfeitas = [], metaDesfeita = null, mudar = mudarStatusDoItem }: Props) {
  const [escolhido, setEscolhido] = useState<StatusDoItem | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [mudando, iniciar] = useTransition();
  const { destino, anunciarDestino, mostrarConclusao, mostrarMudanca } = useXpDaFicha();
  const idDoTitulo = useId();
  const idDaPergunta = useId();
  const confirmacao = useRef<HTMLDialogElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);
  const atual = destino ?? item.status;
  // A gravação pode ser daqui, do "Marcar como …" ou da pergunta do fim do progresso.
  const gravando = mudando || destino !== null;

  // Com as opções sempre à vista, um toque já pode concluir: as notas da comemoração ficam prontas
  // quando a ficha abre, fora da linha principal.
  useEffect(calcularAsNotas, []);

  function rotulo(status: StatusDoItem) {
    if (status === "quero") return "Na lista";
    return status === atual ? nomeDoStatus(status, item.midia) : rotuloDaMudanca(atual, status, item.midia);
  }

  function escolher(para: StatusDoItem) {
    setErro(null);
    setEscolhido(para);
    vibrar(8);
    // O navegador só libera o som dentro de um toque; o XP vem depois, com a resposta.
    liberarOSom();
    iniciar(async () => {
      anunciarDestino(para);
      await gravarNaFicha(async () => {
        const resposta = await mudar(item.id, para);
        if (resposta.erro) {
          setErro(resposta.erro);
          return false;
        }
        setAviso(`Status mudado para ${para === "quero" ? "Na lista" : nomeDoStatus(para, item.midia)}.`);
        if (para === "concluido") mostrarConclusao(resposta.xp);
        else if (resposta.xp) mostrarMudanca(resposta.xp, { midia: item.midia, titulo: nomeDoStatus(para, item.midia) });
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
      <ul aria-label="Status" className="opcoes-de-status">
        {fileiraDeStatus(atual).map((status) => {
          const ehOAtual = status === atual;
          return (
            <li key={status}>
              <button
                type="button"
                className="opcao-de-status"
                aria-pressed={ehOAtual}
                // Enquanto grava, o botão continua com o foco: um disabled o perderia.
                aria-disabled={gravando || undefined}
                data-escolhido={(ehOAtual && escolhido === status) || undefined}
                onClick={() => {
                  if (ehOAtual || gravando) return;
                  // De Concluído, a única saída é desmarcar, que pergunta antes.
                  if (item.status === "concluido") perguntar();
                  else escolher(status);
                }}
              >
                {ehOAtual && <Icone nome="certo" tamanho={16} />}
                {rotulo(status)}
              </button>
            </li>
          );
        })}
      </ul>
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
