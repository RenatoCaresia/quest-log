"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import type { FiltrosDoBacklog as Filtros } from "@/domain/backlog/filtros";
import { STATUS, type StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";
import { proximoFiltro } from "@/lib/busca/tela";
import { FiltrosDeMidia } from "../busca/PecasDaBusca";

type Props = {
  filtros: Filtros;
  /** Quantos itens cada mídia mostraria, com os outros filtros ligados. */
  contagemPorMidia: Record<Midia, number>;
  /** Quantos itens cada status mostraria, com os outros filtros ligados. */
  contagemPorStatus: Record<StatusDoItem | "todos", number>;
  /** Os anos de "Concluídos em", do mais novo ao mais antigo. */
  anos: readonly number[];
  /** Só o que mudou: quem guarda os filtros junta com os que já estão ligados. */
  aoMudar: (mudanca: Partial<Filtros>) => void;
};

/** O nome de cada status no filtro: Em andamento vale para todas as mídias. */
const ROTULOS: Record<StatusDoItem, string> = {
  quero: "Quero",
  em_andamento: "Em andamento",
  pausado: "Pausado",
  concluido: "Concluído",
  abandonado: "Abandonado",
};

/**
 * Os filtros do Backlog (QL-04): mídia, status, favoritos e "Concluídos em", que se somam. No
 * computador, o status fica em abas (W-05); no celular, numa folha "Mostrar", com o ano
 * embaixo (celular 05 e decisão de 06/12/2026).
 */
export function FiltrosDoBacklog({ filtros, contagemPorMidia, contagemPorStatus, anos, aoMudar }: Props) {
  const folha = useRef<HTMLDialogElement>(null);
  const [aberta, setAberta] = useState(false);
  const idDoTitulo = useId();
  const mudar = aoMudar;
  const statusAtual = filtros.status ? ROTULOS[filtros.status] : "Todos os itens";

  function abrirFolha() {
    folha.current?.showModal();
    setAberta(true);
  }

  function fecharFolha() {
    folha.current?.close();
  }

  return (
    <div className="filtros-do-backlog">
      <button
        type="button"
        className="botao-mostrar md:hidden"
        aria-haspopup="dialog"
        aria-expanded={aberta}
        onClick={abrirFolha}
      >
        Mostrar: <strong>{statusAtual}</strong>
        <Icone nome="abrir" tamanho={18} />
      </button>

      <div role="group" aria-label="Filtrar por status" className="abas-de-status hidden md:flex">
        <button type="button" className="aba-de-status" aria-pressed={filtros.status === null} onClick={() => mudar({ status: null })}>
          Todos
        </button>
        {STATUS.map((status) => (
          <button
            key={status}
            type="button"
            className="aba-de-status"
            aria-pressed={filtros.status === status}
            onClick={() => mudar({ status })}
          >
            {ROTULOS[status]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <FiltrosDeMidia
          contagem={contagemPorMidia}
          foraDoAr={[]}
          filtro={filtros.midia}
          unidade={["item", "itens"]}
          aoEscolher={(midia) => mudar({ midia: proximoFiltro(filtros.midia, midia) })}
        />
        <button
          type="button"
          className="filtro-de-midia filtro-de-favoritos"
          aria-pressed={filtros.soFavoritos}
          aria-label="Só favoritos"
          style={{ "--cor-da-midia": "var(--color-ametista)" } as CSSProperties}
          onClick={() => mudar({ soFavoritos: !filtros.soFavoritos })}
        >
          <Icone nome="coracao" tamanho={22} />
        </button>
        <CampoDoAno ano={filtros.ano} anos={anos} aoEscolher={(ano) => mudar({ ano })} className="ml-auto hidden md:flex" />
      </div>

      {/* A folha do celular. O <dialog> nativo prende o foco, fecha com Esc e devolve o foco
          ao botão que abriu. Tocar fora dela também fecha. */}
      <dialog
        ref={folha}
        className="folha-mostrar"
        aria-labelledby={idDoTitulo}
        onClose={() => setAberta(false)}
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) fecharFolha();
        }}
      >
        <div className="folha-mostrar-conteudo">
          <h2 id={idDoTitulo} className="folha-mostrar-titulo">
            Mostrar
          </h2>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {[null, ...STATUS].map((status) => {
              const escolhido = filtros.status === status;
              const quantos = contagemPorStatus[status ?? "todos"];
              const rotulo = status ? ROTULOS[status] : "Todos os itens";
              return (
                <li key={status ?? "todos"}>
                  {/* O nome é o que se vê, "Quero 3", mais o "itens" só para o leitor de tela
                      (WCAG 2.5.3): um aria-label diferente do texto quebraria o comando de voz. */}
                  <button
                    type="button"
                    className="opcao-da-folha"
                    aria-pressed={escolhido}
                    onClick={() => {
                      mudar({ status });
                      fecharFolha();
                    }}
                  >
                    <span className="flex-1 text-left font-bold">{rotulo}</span>{" "}
                    <span className="text-detalhe text-texto-2">
                      {quantos}{" "}
                      <span className="sr-only">{quantos === 1 ? "item" : "itens"}</span>
                    </span>
                    <Icone nome="certo" tamanho={20} className={escolhido ? "text-jogo" : "invisible"} />
                  </button>
                </li>
              );
            })}
          </ul>
          <CampoDoAno ano={filtros.ano} anos={anos} aoEscolher={(ano) => mudar({ ano })} className="flex" />
          <button type="button" className="botao botao-secundario" onClick={fecharFolha}>
            Fechar
          </button>
        </div>
      </dialog>
    </div>
  );
}

type PropsDoAno = { ano: number | null; anos: readonly number[]; aoEscolher: (ano: number | null) => void; className: string };

/** "Concluídos em": qualquer ano ou um dos anos com conclusões (e o do endereço, se for outro). */
function CampoDoAno({ ano, anos, aoEscolher, className }: PropsDoAno) {
  const opcoes = ano === null || anos.includes(ano) ? anos : [...anos, ano].sort((a, b) => b - a);
  return (
    <label className={`campo-do-ano ${className}`}>
      Concluídos em
      <select value={ano ?? ""} onChange={(evento) => aoEscolher(evento.target.value ? Number(evento.target.value) : null)}>
        <option value="">Qualquer ano</option>
        {opcoes.map((cada) => (
          <option key={cada} value={cada}>
            {cada}
          </option>
        ))}
      </select>
    </label>
  );
}
