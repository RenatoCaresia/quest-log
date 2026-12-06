"use client";

import { useId, useState, useTransition } from "react";
import { nomeDoStatus, rotuloDaMudanca, statusPossiveis } from "@/domain/backlog/status";
import { mudarStatusDoItem } from "@/lib/backlog/acoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";

type Props = {
  item: Pick<ItemDoBacklog, "id" | "status" | "midia">;
  /** No app, a Server Action; nos testes, de mentira. */
  mudar?: typeof mudarStatusDoItem;
};

/**
 * A lista de status da página do item (QL-04): só as transições da tabela das regras do
 * jogo aparecem. Quem decide de verdade é o banco; a tela só não oferece o que ele recusaria.
 */
export function MudarStatus({ item, mudar = mudarStatusDoItem }: Props) {
  const [aberta, setAberta] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [mudando, iniciar] = useTransition();
  const idDaLista = useId();

  function escolher(para: (typeof item)["status"]) {
    setErro(null);
    iniciar(async () => {
      const resposta = await mudar(item.id, para);
      if (resposta.erro) {
        setErro(resposta.erro);
        return;
      }
      setAberta(false);
      setAviso(`Status mudado para ${nomeDoStatus(para, item.midia)}.`);
    });
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <button
        type="button"
        className="botao botao-secundario"
        aria-expanded={aberta}
        aria-controls={idDaLista}
        onClick={() => setAberta((antes) => !antes)}
      >
        Mudar status
      </button>
      {aberta && (
        <ul id={idDaLista} aria-label="Mudar para" className="opcoes-de-status">
          {statusPossiveis(item.status).map((para) => (
            <li key={para}>
              <button type="button" className="opcao-de-status" disabled={mudando} onClick={() => escolher(para)}>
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
    </div>
  );
}
