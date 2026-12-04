"use client";

import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { statusNaTela, type AcoesDoBacklog } from "@/lib/backlog/na-busca";
import { useBacklogDaBusca } from "@/lib/backlog/useBacklogDaBusca";
import type { PedirBusca } from "@/lib/busca/espera";
import { useBusca } from "@/lib/busca/useBusca";
import { AvisoDoBacklog } from "./AvisoDoBacklog";
import { LupaComEco } from "./PecasDaBusca";
import { PrateleiraDeCapas } from "./PrateleiraDeCapas";

const NOME_DO_CAMPO = "Buscar filme, série, jogo ou livro";

type Props = {
  /** Na página de Busca, o campo fica destacado, como a lombada da página atual. */
  atual: boolean;
  /** Nos testes, uma busca de mentira; no app, a rota /api/busca. */
  pedir?: PedirBusca;
  /** Nos testes, um backlog de mentira; no app, as Server Actions (QL-03). */
  acoes?: AcoesDoBacklog;
};

/**
 * O campo de busca da estante, no computador (QL-02). Digitar abre a prateleira de capas
 * embaixo da barra; a seta para baixo leva o foco para a primeira capa, e o Esc fecha.
 * Sair do campo e da prateleira (com o Tab ou clicando fora) também fecha.
 */
export function CampoDaEstante({ atual, pedir, acoes }: Props) {
  const [termo, setTermo] = useState("");
  const [aberta, setAberta] = useState(false);
  const { estado, resposta, digitar, tentarDeNovo } = useBusca({ pedir });
  const backlog = useBacklogDaBusca(acoes);
  const campo = useRef<HTMLInputElement>(null);
  const idDaPrateleira = useId();

  function fechar() {
    setAberta(false);
    campo.current?.focus();
  }

  function teclaNoCampo(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === "Escape" && aberta) {
      // Sem isso, o Esc do campo de busca também apagaria o que foi digitado.
      evento.preventDefault();
      setAberta(false);
      return;
    }
    if (evento.key === "ArrowDown") {
      const prateleira = document.getElementById(idDaPrateleira);
      const primeira = prateleira?.querySelector<HTMLElement>("[data-capa]");
      if (!primeira) return;
      evento.preventDefault();
      primeira.focus();
    }
  }

  function saiu(evento: FocusEvent<HTMLDivElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) setAberta(false);
  }

  return (
    <div className="contents" onBlur={saiu}>
      <label className="campo-de-busca" data-atual={atual || undefined}>
        <LupaComEco />
        <input
          ref={campo}
          type="search"
          role="combobox"
          aria-label={NOME_DO_CAMPO}
          aria-haspopup="dialog"
          aria-expanded={aberta}
          aria-controls={idDaPrateleira}
          placeholder={NOME_DO_CAMPO}
          autoComplete="off"
          value={termo}
          onChange={(evento) => {
            setTermo(evento.target.value);
            setAberta(true);
            digitar(evento.target.value);
          }}
          onClick={() => {
            // Voltar ao campo com o mouse reabre a prateleira da última busca.
            if (termo.trim()) setAberta(true);
          }}
          onKeyDown={teclaNoCampo}
        />
      </label>
      {aberta && (
        <>
          {/* Clicar fora da prateleira fecha a busca. */}
          <div aria-hidden="true" className="prateleira-fundo" onClick={() => setAberta(false)} />
          <PrateleiraDeCapas
            id={idDaPrateleira}
            termo={termo}
            estado={estado}
            resposta={resposta}
            aoTentarDeNovo={tentarDeNovo}
            aoFechar={fechar}
            aoVerTodas={() => setAberta(false)}
            statusDe={(id) => statusNaTela(id, resposta?.noBacklog, backlog.estado.marcas)}
            aoAdicionar={backlog.adicionar}
          />
        </>
      )}
      {/* Fora da prateleira: o aviso continua na tela se a prateleira fechar. */}
      <AvisoDoBacklog
        aviso={backlog.estado.aviso}
        aoDesfazer={backlog.desfazer}
        aoTentarDeNovo={backlog.adicionar}
        aoFechar={backlog.fecharAviso}
        aoSegurar={backlog.segurarAviso}
        aoSoltar={backlog.soltarAviso}
      />
    </div>
  );
}
