"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { desistirDaSideQuest } from "@/lib/quests/acoes";
import { ERRO_DE_DESISTIR, ID_DO_TITULO_DAS_QUESTS } from "@/lib/quests/tela";

/**
 * O "Desistir" de uma quest ativa, que pergunta antes (docs/features/ql-07-quests-e-metas.feature,
 * "Desistir de uma quest"): a quest sai da tela, sem XP, e a vaga fica livre.
 */
export function Desistir({ id, titulo, desistir = desistirDaSideQuest }: { id: string; titulo: string; desistir?: typeof desistirDaSideQuest }) {
  const [perguntando, setPerguntando] = useState(false);
  const [erro, setErro] = useState("");
  const [desistindo, iniciar] = useTransition();
  const botao = useRef<HTMLButtonElement>(null);

  function confirmar() {
    setErro("");
    iniciar(async () => {
      // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
      const resposta = await desistir(id).catch(() => ({ erro: ERRO_DE_DESISTIR }));
      if (resposta.erro) {
        setErro(resposta.erro);
        return;
      }
      // A quest sai da lista: o foco vai para o título dela, que diz quantas ativas sobraram.
      document.getElementById(ID_DO_TITULO_DAS_QUESTS)?.focus();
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
        <Pergunta titulo={titulo} ocupado={desistindo} aoConfirmar={confirmar} aoRecusar={cancelar} />
      ) : (
        <button ref={botao} type="button" className="botao botao-secundario" onClick={() => setPerguntando(true)}>
          Desistir{" "}
          <span className="sr-only">de {titulo}</span>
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

/** A pergunta antes de desistir. Quando aparece, o foco vai para ela, e o leitor de tela a lê. */
function Pergunta({ titulo, ocupado, aoConfirmar, aoRecusar }: { titulo: string; ocupado: boolean; aoConfirmar: () => void; aoRecusar: () => void }) {
  const idDoTitulo = useId();
  const cabecalho = useRef<HTMLHeadingElement>(null);
  useEffect(() => cabecalho.current?.focus(), []);
  return (
    <section aria-labelledby={idDoTitulo} className="pergunta-de-concluir">
      <h4 ref={cabecalho} id={idDoTitulo} tabIndex={-1} className="m-0 text-corpo font-bold">
        Desistir de {titulo}?
      </h4>
      <p className="m-0 text-corpo text-texto-2">A quest sai da lista, sem XP, e a vaga fica livre para outra.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="botao botao-principal" disabled={ocupado} onClick={aoConfirmar}>
          Desistir da quest
        </button>
        <button type="button" className="botao botao-secundario" disabled={ocupado} onClick={aoRecusar}>
          Continuar nela
        </button>
      </div>
    </section>
  );
}
