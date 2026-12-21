"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import type { FiltrosDoBacklog as Filtros } from "@/domain/backlog/filtros";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";
import { proximoFiltro } from "@/lib/busca/tela";
import { FiltrosDaBusca } from "../busca/PecasDaBusca";
import { AnosDaFolha, MenuDoAno } from "./EscolherAno";
import "./filtros.css";

const SECOES: readonly StatusDoItem[] = ["quero", "em_andamento", "pausado", "abandonado", "concluido"];

type Props = {
  filtros: Filtros;
  /** Quantos itens cada mídia mostraria, com os outros filtros ligados. */
  contagemPorMidia: Record<Midia, number>;
  /** Quantos itens cada status mostraria, com os outros filtros ligados. */
  contagemPorStatus: Record<StatusDoItem | "todos", number>;
  /** Os anos de "Concluídos em", do mais novo ao mais antigo. */
  anos: readonly number[];
  /** Quantos itens estão na tela: "3 de 8 itens". */
  resumo: string;
  /** Só o que mudou: quem guarda os filtros junta com os que já estão ligados. */
  aoMudar: (mudanca: Partial<Filtros>) => void;
};

/** O nome de cada status no filtro: Em andamento vale para todas as mídias. */
const ROTULOS: Record<StatusDoItem, string> = {
  quero: "Na lista",
  em_andamento: "Em andamento",
  pausado: "Pausado",
  concluido: "Minha estante",
  abandonado: "Abandonado",
};

/**
 * Os filtros do Backlog (QL-04): mídia, status, favoritos e "Concluídos em", que se somam. No
 * computador, o status fica em abas (W-05); no celular, numa folha "Mostrar", com o ano
 * embaixo (celular 05 e decisão de 06/12/2026), e o botão que a abre diz os dois.
 */
export function FiltrosDoBacklog({ filtros, contagemPorMidia, contagemPorStatus, anos, resumo, aoMudar }: Props) {
  const folha = useRef<HTMLDialogElement>(null);
  const [aberta, setAberta] = useState(false);
  const idDoTitulo = useId();
  const mudar = aoMudar;
  const estante = filtros.status === "concluido";
  const statusAtual = [ROTULOS[filtros.status ?? "quero"], filtros.ano].filter((parte) => parte !== null).join(" · ");

  function abrirFolha() {
    folha.current?.showModal();
    setAberta(true);
  }

  function fecharFolha() {
    folha.current?.close();
  }

  return (
    <div className="filtros-do-backlog">
      <div className="secoes-do-celular flex md:hidden">
        <button
          type="button"
          className="botao-mostrar"
          aria-haspopup="dialog"
          aria-expanded={aberta}
          onClick={abrirFolha}
        >
          Mostrar: <strong>{statusAtual}</strong>
          <Icone nome="abrir" tamanho={18} />
        </button>
        <button type="button" className="atalho-estante" onClick={() => mudar({ status: estante ? "quero" : "concluido" })}>
          {estante ? "Na lista" : "Minha estante"}
        </button>
      </div>

      <div role="group" aria-label="Filtrar por status" className="abas-de-status hidden md:flex">
        {SECOES.map((status) => (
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

      <FiltrosDaBusca
        contagem={contagemPorMidia}
        foraDoAr={[]}
        filtro={filtros.midia}
        unidade={["item", "itens"]}
        aoEscolher={(midia) => mudar({ midia: midia && proximoFiltro(filtros.midia, midia) })}
      />
      {/* Com o nome escrito, para não se confundir com o coração de cada card. */}
      <button
        type="button"
        className="filtro-da-busca filtro-de-favoritos"
        aria-pressed={filtros.soFavoritos}
        style={{ "--cor-da-midia": "var(--color-ametista)" } as CSSProperties}
        onClick={() => mudar({ soFavoritos: !filtros.soFavoritos })}
      >
        <Icone nome="coracao" tamanho={18} className="filtro-da-busca-icone" />
        Só favoritos
      </button>
      {estante && <MenuDoAno ano={filtros.ano} anos={anos} aoEscolher={(ano) => mudar({ ano })} className="hidden md:block" />}
      <p role="status" className="resumo-do-backlog">
        {resumo}
      </p>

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
            {SECOES.map((status) => {
              const escolhido = filtros.status === status;
              const quantos = contagemPorStatus[status];
              const rotulo = ROTULOS[status];
              return (
                <li key={status}>
                  {/* O nome é o que se vê, "Na lista 3", mais o "itens" só para o leitor de tela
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
          {estante && <AnosDaFolha ano={filtros.ano} anos={anos} aoEscolher={(ano) => mudar({ ano })} />}
          <button type="button" className="botao botao-secundario" onClick={fecharFolha}>
            Fechar
          </button>
        </div>
      </dialog>
    </div>
  );
}
