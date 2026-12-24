"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { xpDeConcluir } from "@/domain/progressao/xp";
import { darNotaAoItem, mudarStatusDoItem, type verDeNovoOItem } from "@/lib/backlog/acoes";
import { gravarNaFicha } from "@/lib/backlog/gravacoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import type { Midia } from "@/lib/busca/resultado";
import { calcularAsNotas, liberarOSom } from "@/lib/som/som";
import { useXpDaFicha } from "./AvisoDeXp";
import { BotaoDoSom } from "./BotaoDoSom";
import { Comemoracao } from "./Comemoracao";
import { CompartilharNosStories } from "./CompartilharNosStories";
import { DarNota } from "./DarNota";
import { VerDeNovo } from "./VerDeNovo";

// O verbo de cada mídia (decidido em 08/12/2026, docs/features/ql-04-concluir-e-avaliar.feature).
const PARTICIPIO: Record<Midia, string> = { filme: "assistido", serie: "assistida", livro: "lido", jogo: "jogado" };
const CONCLUIDO: Record<Midia, string> = { filme: "Filme concluído", serie: "Série concluída", livro: "Livro concluído", jogo: "Jogo concluído" };

/** O botão de concluir de cada mídia: "Marcar como assistido". */
export function rotuloDeConcluir(midia: Midia): string {
  return `Marcar como ${PARTICIPIO[midia]}`;
}

/** O botão que confirma, com o XP que o item vale: "Confirmar +500 XP". O verbo está na pergunta, logo acima. */
export function rotuloDeConfirmar(midia: Midia): string {
  return `Confirmar +${xpDeConcluir(midia).toLocaleString("pt-BR")} XP`;
}

/** A pergunta antes de concluir: "Marcar Matrix como assistido?". */
export function perguntaDeConcluir(titulo: string, midia: Midia): string {
  return `Marcar ${titulo} como ${PARTICIPIO[midia]}?`;
}

/** O que a ficha mostra depois de concluir: "Filme concluído". */
export function textoDeConcluido(midia: Midia): string {
  return CONCLUIDO[midia];
}

/** No filme e no jogo, que não têm progresso, concluir é a ação principal da ficha. */
export function concluirEhOPrincipal(midia: Midia): boolean {
  return midia === "filme" || midia === "jogo";
}

/** Quando a conclusão não grava, nada muda, e a ficha diz isso. */
export const ERRO_DE_CONCLUIR = "Não deu para concluir agora. Tente de novo.";

type Acoes = {
  /** No app, as Server Actions; nos testes, de mentira. */
  concluir?: typeof mudarStatusDoItem;
  dar?: typeof darNotaAoItem;
  rever?: typeof verDeNovoOItem;
};

/**
 * O fim do item na ficha (docs/features/ql-04-concluir-e-avaliar.feature): em andamento, o
 * "Marcar como …", que pergunta antes; concluído, a nota, opcional, o "Assisti de novo" (QL-06) e o
 * card de story (QL-09). Logo
 * depois de concluir, a comemoração aparece no lugar do botão, acima da nota. A primeira nota dada
 * mais tarde tem a dela, logo abaixo, para as estrelas não saírem do lugar. É um componente só nos
 * dois status, para a conclusão de agora continuar na tela quando o item vira concluído.
 */
export function ConcluirEAvaliar({ item, concluir, dar, rever }: Acoes & { item: Pick<ItemDoBacklog, "id" | "midia" | "titulo" | "status" | "nota"> }) {
  const { conclusao, daNota, deNovo } = useXpDaFicha();
  if (item.status === "em_andamento") return <Concluir item={item} concluir={concluir} />;
  if (item.status !== "concluido") return null;
  return (
    <div className="concluir-e-avaliar">
      {conclusao && <Comemoracao midia={item.midia} titulo={textoDeConcluido(item.midia)} conclusao={conclusao} />}
      <div className="relative">
        <DarNota idNaFonte={item.id} nota={item.nota} dar={dar} />
        {!conclusao && !daNota && !deNovo && <BotaoDoSom />}
      </div>
      {daNota && <Comemoracao midia={item.midia} titulo="Primeira nota" conclusao={{ xp: daNota, nota: null }} daNota comBotaoDoSom={!conclusao} />}
      <VerDeNovo item={item} rever={rever} />
      <CompartilharNosStories key={item.id} idNaFonte={item.id} titulo={item.titulo} nota={item.nota} />
    </div>
  );
}

/** O botão "Marcar como …" e a pergunta antes, com o XP que o item vale. */
export function Concluir({ item, concluir = mudarStatusDoItem }: { item: Pick<ItemDoBacklog, "id" | "midia" | "titulo">; concluir?: typeof mudarStatusDoItem }) {
  const [erro, setErro] = useState("");
  const [concluindo, iniciar] = useTransition();
  const { anunciarDestino, mostrarConclusao, pergunta, perguntar, fecharPergunta } = useXpDaFicha();
  const perguntando = pergunta === "concluir";
  const botao = useRef<HTMLButtonElement>(null);
  // Sair de "em andamento" com a pergunta aberta: ela não reaparece sozinha na volta.
  useEffect(() => () => fecharPergunta("concluir"), [fecharPergunta]);

  function confirmar() {
    setErro("");
    iniciar(async () => {
      anunciarDestino("concluido");
      await gravarNaFicha(async () => {
        // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
        const resposta = await concluir(item.id, "concluido").catch(() => ({ erro: ERRO_DE_CONCLUIR, xp: undefined }));
        if (resposta.erro) {
          setErro(ERRO_DE_CONCLUIR);
          return false;
        }
        fecharPergunta("concluir");
        mostrarConclusao(resposta.xp);
        return true;
      });
    });
  }

  function cancelar() {
    fecharPergunta("concluir");
    // A pergunta sai da tela: o foco volta ao botão que a abriu, quando ele volta.
    requestAnimationFrame(() => botao.current?.focus());
  }

  // A pergunta do fim do progresso já conclui: o botão espera por ela (24/12/2026).
  if (pergunta === "fim") return null;

  const classe = concluirEhOPrincipal(item.midia) ? "botao botao-principal" : "botao botao-secundario";
  return (
    <div className="flex flex-col items-start gap-3">
      {!perguntando && (
        <button ref={botao} type="button" className={classe} onClick={() => perguntar("concluir")}>
          {rotuloDeConcluir(item.midia)}
        </button>
      )}
      {perguntando && (
        <PerguntaDeConcluir
          nivel={2}
          titulo={perguntaDeConcluir(item.titulo, item.midia)}
          sim={rotuloDeConfirmar(item.midia)}
          nao="Cancelar"
          ocupado={concluindo}
          aoConfirmar={confirmar}
          aoRecusar={cancelar}
        >
          Você ganha +{xpDeConcluir(item.midia).toLocaleString("pt-BR")} XP. Se mudar de ideia, dá para desmarcar a conclusão
          depois.
        </PerguntaDeConcluir>
      )}
      {erro && (
        <p role="alert" className="m-0 text-detalhe text-filme">
          {erro}
        </p>
      )}
    </div>
  );
}

/**
 * A pergunta antes de concluir, dentro da ficha: o título, o que acontece e os dois botões.
 * Quando aparece, o foco vai para o título, e o leitor de tela lê a pergunta. O título é h3
 * dentro da caixa do progresso, que tem o seu h2, e h2 fora dela: no filme e no jogo, sem
 * progresso, um h3 viria logo depois do h1 do título.
 */
export function PerguntaDeConcluir({
  nivel = 3,
  titulo,
  children,
  sim,
  nao,
  ocupado,
  aoConfirmar,
  aoRecusar,
}: {
  nivel?: 2 | 3;
  titulo: string;
  children: ReactNode;
  sim: string;
  nao: string;
  ocupado: boolean;
  aoConfirmar: () => void;
  aoRecusar: () => void;
}) {
  const idDoTitulo = useId();
  const caixa = useRef<HTMLElement>(null);
  const cabecalho = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    cabecalho.current?.focus();
    // O foco só rola até o título: no celular, os dois botões ficariam atrás da barra de fitas.
    caixa.current?.scrollIntoView({ block: "nearest" });
    // As notas do piano são calculadas enquanto a pessoa lê a pergunta.
    calcularAsNotas();
  }, []);

  function confirmar() {
    // O navegador só libera o som dentro de um toque; a comemoração vem depois, com a resposta.
    liberarOSom();
    aoConfirmar();
  }

  const Titulo = nivel === 2 ? "h2" : "h3";

  return (
    <section ref={caixa} aria-labelledby={idDoTitulo} className="pergunta-de-concluir">
      <Titulo ref={cabecalho} id={idDoTitulo} tabIndex={-1} className="m-0 text-subtitulo font-bold">
        {titulo}
      </Titulo>
      <p className="m-0 text-corpo text-texto-2">{children}</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="botao botao-principal" disabled={ocupado} onClick={confirmar}>
          {sim}
        </button>
        <button type="button" className="botao botao-secundario" disabled={ocupado} onClick={aoRecusar}>
          {nao}
        </button>
      </div>
    </section>
  );
}
