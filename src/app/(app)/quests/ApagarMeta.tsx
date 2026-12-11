"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { apagarMetaAnual } from "@/lib/quests/acoes";
import { ERRO_DE_APAGAR_META, idDoTituloDoAno } from "@/lib/quests/tela-das-metas";

type Props = { id: string; titulo: string; ano: number; apagar?: typeof apagarMetaAnual };

/**
 * O "Apagar" de uma meta ativa, que pergunta antes (docs/features/ql-07-quests-e-metas.feature,
 * "Apagar uma meta"): a meta sai, sem XP, e o lugar da mídia no ano fica livre para outra.
 */
export function ApagarMeta({ id, titulo, ano, apagar = apagarMetaAnual }: Props) {
  const [perguntando, setPerguntando] = useState(false);
  const [erro, setErro] = useState("");
  const [apagando, iniciar] = useTransition();
  const botao = useRef<HTMLButtonElement>(null);

  function confirmar() {
    setErro("");
    iniciar(async () => {
      // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
      const resposta = await apagar(id).catch(() => ({ erro: ERRO_DE_APAGAR_META }));
      if (resposta.erro) {
        setErro(resposta.erro);
        return;
      }
      // A meta sai do lugar: o foco vai para o título do ano, que segue para o "Criar meta".
      document.getElementById(idDoTituloDoAno(ano))?.focus();
    });
  }

  function cancelar() {
    setPerguntando(false);
    // A pergunta sai da tela: o foco volta ao botão que a abriu.
    requestAnimationFrame(() => botao.current?.focus());
  }

  return (
    <div className="flex flex-col items-start gap-3">
      {perguntando ? (
        <Pergunta titulo={titulo} ocupado={apagando} aoConfirmar={confirmar} aoRecusar={cancelar} />
      ) : (
        <button ref={botao} type="button" className="botao botao-secundario" onClick={() => setPerguntando(true)}>
          Apagar{" "}
          <span className="sr-only">a meta {titulo}</span>
        </button>
      )}
      {erro && (
        <p role="alert" className="m-0 text-detalhe text-filme">
          {erro}
        </p>
      )}
    </div>
  );
}

/** A pergunta antes de apagar. Quando aparece, o foco vai para ela, e o leitor de tela a lê. */
function Pergunta({ titulo, ocupado, aoConfirmar, aoRecusar }: { titulo: string; ocupado: boolean; aoConfirmar: () => void; aoRecusar: () => void }) {
  const idDoTitulo = useId();
  const cabecalho = useRef<HTMLHeadingElement>(null);
  useEffect(() => cabecalho.current?.focus(), []);
  return (
    <section aria-labelledby={idDoTitulo} className="pergunta-de-concluir">
      <h4 ref={cabecalho} id={idDoTitulo} tabIndex={-1} className="m-0 text-corpo font-bold">
        Apagar a meta {titulo}?
      </h4>
      <p className="m-0 text-corpo text-texto-2">A meta sai, sem XP, e o lugar fica livre para outra, que precisa pedir mais do que você já concluiu no ano.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="botao botao-principal" disabled={ocupado} onClick={aoConfirmar}>
          Apagar a meta
        </button>
        <button type="button" className="botao botao-secundario" disabled={ocupado} onClick={aoRecusar}>
          Manter a meta
        </button>
      </div>
    </section>
  );
}
