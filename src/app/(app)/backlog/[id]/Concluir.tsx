"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { xpDeConcluir } from "@/domain/progressao/xp";
import { mudarStatusDoItem } from "@/lib/backlog/acoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import type { Midia } from "@/lib/busca/resultado";
import { useMostrarXp } from "./AvisoDeXp";

/** O botão de concluir de cada mídia: "Concluir série". */
export function rotuloDeConcluir(midia: Midia): string {
  return `Concluir ${NOME_DA_MIDIA[midia]}`;
}

/** O botão que confirma, com o XP que o item vale: "Concluir série · +1.500 XP". */
export function rotuloDeConfirmar(midia: Midia): string {
  return `${rotuloDeConcluir(midia)} · +${xpDeConcluir(midia).toLocaleString("pt-BR")} XP`;
}

const NOME_DA_MIDIA: Record<Midia, string> = { filme: "filme", serie: "série", jogo: "jogo", livro: "livro" };

type Props = {
  item: Pick<ItemDoBacklog, "id" | "midia" | "titulo">;
  /** No app, a Server Action; nos testes, de mentira. */
  concluir?: typeof mudarStatusDoItem;
};

/**
 * Concluir pela ficha, antes do fim (decidido em 08/12/2026): uma ação secundária, que pergunta
 * antes e mostra o XP que o item vale. O Início não conclui direto.
 */
export function Concluir({ item, concluir = mudarStatusDoItem }: Props) {
  const [perguntando, setPerguntando] = useState(false);
  const [erro, setErro] = useState("");
  const [concluindo, iniciar] = useTransition();
  const mostrarXp = useMostrarXp();
  const botao = useRef<HTMLButtonElement>(null);

  function confirmar() {
    setErro("");
    iniciar(async () => {
      const resposta = await concluir(item.id, "concluido");
      if (resposta.erro) {
        setErro(resposta.erro);
        return;
      }
      setPerguntando(false);
      if (resposta.xp) mostrarXp(resposta.xp);
    });
  }

  function cancelar() {
    setPerguntando(false);
    // A pergunta sai da tela: o foco volta ao botão que a abriu, quando ele volta.
    requestAnimationFrame(() => botao.current?.focus());
  }

  return (
    <div className="flex flex-col items-start gap-3">
      {!perguntando && (
        <button ref={botao} type="button" className="botao botao-secundario" onClick={() => setPerguntando(true)}>
          {rotuloDeConcluir(item.midia)}
        </button>
      )}
      {perguntando && (
        <PerguntaDeConcluir
          titulo={`Concluir ${item.titulo}?`}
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
 * Quando aparece, o foco vai para o título, e o leitor de tela lê a pergunta.
 */
export function PerguntaDeConcluir({
  titulo,
  children,
  sim,
  nao,
  ocupado,
  aoConfirmar,
  aoRecusar,
}: {
  titulo: string;
  children: ReactNode;
  sim: string;
  nao: string;
  ocupado: boolean;
  aoConfirmar: () => void;
  aoRecusar: () => void;
}) {
  const idDoTitulo = useId();
  const cabecalho = useRef<HTMLHeadingElement>(null);
  useEffect(() => cabecalho.current?.focus(), []);

  return (
    <section aria-labelledby={idDoTitulo} className="pergunta-de-concluir">
      <h3 ref={cabecalho} id={idDoTitulo} tabIndex={-1} className="m-0 text-subtitulo font-bold">
        {titulo}
      </h3>
      <p className="m-0 text-corpo text-texto-2">{children}</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="botao botao-principal" disabled={ocupado} onClick={aoConfirmar}>
          {sim}
        </button>
        <button type="button" className="botao botao-secundario" disabled={ocupado} onClick={aoRecusar}>
          {nao}
        </button>
      </div>
    </section>
  );
}
