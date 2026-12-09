"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { statusNaTela, type AcoesDoBacklog } from "@/lib/backlog/na-busca";
import { useBacklogDaBusca } from "@/lib/backlog/useBacklogDaBusca";
import type { PedirBusca } from "@/lib/busca/espera";
import { useBusca } from "@/lib/busca/useBusca";
import { AvisoDoBacklog } from "./AvisoDoBacklog";
import { LupaComEco } from "./PecasDaBusca";
import { PainelDaBusca } from "./PainelDaBusca";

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
 * O campo de busca da estante, no computador (QL-02). Digitar abre o painel de resultados
 * embaixo da barra; a seta para baixo leva o foco para o primeiro resultado, e o Esc fecha.
 * Sair do campo e do painel (com o Tab ou clicando fora) também fecha.
 */
export function CampoDaEstante({ atual, pedir, acoes }: Props) {
  const [termo, setTermo] = useState("");
  // O painel lembra em que página foi aberto: se o endereço muda (um link de dentro dele,
  // como o "Ver o backlog", leva a outra página sem tirar o foco da busca), ele fecha.
  const caminho = usePathname() ?? "";
  const [abertaEm, setAbertaEm] = useState<string | null>(null);
  const aberta = abertaEm !== null && abertaEm === caminho;
  const setAberta = (abrir: boolean) => setAbertaEm(abrir ? caminho : null);
  const { estado, resposta, digitar, tentarDeNovo } = useBusca({ pedir });
  const backlog = useBacklogDaBusca(acoes);
  const campo = useRef<HTMLInputElement>(null);
  const idDoPainel = useId();
  // A seta para baixo com o painel fechado abre o painel e, quando ele aparece, leva o foco
  // para a primeira ação dele (com o campo vazio, o "Ver o que está em alta").
  const focarAoAbrir = useRef(false);

  useEffect(() => {
    if (!aberta || !focarAoAbrir.current) return;
    focarAoAbrir.current = false;
    primeiraAcaoDoPainel()?.focus();
  });

  function primeiraAcaoDoPainel() {
    return document.getElementById(idDoPainel)?.querySelector<HTMLElement>("[data-capa]") ?? null;
  }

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
      if (!aberta) {
        evento.preventDefault();
        focarAoAbrir.current = true;
        setAberta(true);
        return;
      }
      const primeira = primeiraAcaoDoPainel();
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
          aria-controls={idDoPainel}
          placeholder={NOME_DO_CAMPO}
          autoComplete="off"
          value={termo}
          onChange={(evento) => {
            setTermo(evento.target.value);
            setAberta(true);
            digitar(evento.target.value);
          }}
          onClick={() => {
            // Voltar ao campo com o mouse reabre o painel da última busca; com o campo vazio,
            // o painel mostra o atalho para o "Em alta" (QL-11).
            setAberta(true);
          }}
          onKeyDown={teclaNoCampo}
        />
      </label>
      {aberta && (
        <>
          {/* Clicar fora do painel fecha a busca. */}
          <div aria-hidden="true" className="painel-fundo" onClick={() => setAberta(false)} />
          <PainelDaBusca
            id={idDoPainel}
            termo={termo}
            estado={estado}
            resposta={resposta}
            aoTentarDeNovo={tentarDeNovo}
            aoFechar={fechar}
            aoVoltarAoCampo={() => campo.current?.focus()}
            aoVerTodas={() => setAberta(false)}
            statusDe={(id) => statusNaTela(id, resposta?.noBacklog, backlog.estado.marcas)}
            aoAdicionar={backlog.adicionar}
          />
        </>
      )}
      {/* Fora do painel: o aviso continua na tela se o painel fechar. */}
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
