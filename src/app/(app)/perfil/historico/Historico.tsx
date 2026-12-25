"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { FILTROS_DO_HISTORICO, LINHAS_NO_HISTORICO, passaNoFiltro, recortar, type FiltroDoHistorico } from "@/domain/perfil/historico";
import type { DiaDoHistorico } from "@/lib/perfil/historico";
import { enderecoDoHistorico, fichaDoHistorico, recorteDoEndereco, type RecorteDoHistorico } from "@/lib/perfil/historico-no-endereco";
import { useVoltaDaFicha } from "../../backlog/useVoltaDaFicha";
import { DiasDoHistorico } from "../DiasDoHistorico";
import trajetoria from "../Trajetoria.module.css";
import estilos from "./Historico.module.css";

const NOME_DO_FILTRO: Record<FiltroDoHistorico, string> = {
  tudo: "Tudo",
  obras: "Obras",
  notas: "Notas",
  conquistas: "Conquistas",
  niveis: "Níveis",
  metas: "Metas e quests",
};

/**
 * O histórico completo (QL-13): tudo por dia, com os filtros e 24 linhas de cada vez. O filtro e a quantidade ficam no
 * endereço e mudam com replaceState, como no Backlog: a lista se refaz na hora, e a ficha volta ao mesmo ponto. Sem
 * nenhuma conquista descoberta, o filtro delas não existe. Critérios em docs/features/ql-13-perfil.feature, fatia 8.
 */
export function Historico({ dias }: { dias: readonly DiaDoHistorico[] }) {
  const pedido = recorteDoEndereco(useSearchParams());
  const temConquistas = dias.some(({ linhas }) => linhas.some((linha) => passaNoFiltro(linha, "conquistas")));
  const filtros = FILTROS_DO_HISTORICO.filter((filtro) => filtro !== "conquistas" || temConquistas);
  const recorte: RecorteDoHistorico = filtros.includes(pedido.filtro) ? pedido : { ...pedido, filtro: "tudo" };
  const { dias: visiveis, resto } = recortar(dias, recorte.filtro, recorte.quantas);
  const quantas = visiveis.reduce((soma, { linhas }) => soma + linhas.length, 0);
  const { area, aoAbrirAFicha } = useVoltaDaFicha<HTMLDivElement>();
  const irPara = useRef<number | null>(null);

  // O botão pode sumir depois do toque: o foco segue para a primeira linha que apareceu.
  useEffect(() => {
    if (irPara.current === null) return;
    const linha = area.current?.querySelectorAll<HTMLElement>("[data-linha]")[irPara.current];
    irPara.current = null;
    const alvo = linha?.querySelector("a") ?? linha;
    if (alvo === linha) alvo?.setAttribute("tabindex", "-1");
    alvo?.focus();
  }, [area, recorte.quantas]);

  const ir = (novo: RecorteDoHistorico) => window.history.replaceState(null, "", enderecoDoHistorico(novo));
  const chaves = visiveis.flatMap(({ linhas }) => linhas.filter((linha) => "obra" in linha).map(({ chave }) => chave));

  return (
    <div className={estilos.historico}>
      <div role="group" aria-label="Mostrar" className={`${trajetoria.periodos} ${estilos.filtros}`}>
        {filtros.map((filtro) => (
          <button key={filtro} type="button" aria-pressed={filtro === recorte.filtro} onClick={() => ir({ filtro, quantas: LINHAS_NO_HISTORICO })}>
            {NOME_DO_FILTRO[filtro]}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {quantas === 0 ? "" : `${quantas} de ${quantas + resto}`}
      </p>
      <div ref={area}>
        {quantas === 0 ? (
          <p className={estilos.vazio}>Nada aqui ainda.</p>
        ) : (
          <DiasDoHistorico
            dias={visiveis}
            titulo="h2"
            fichaDe={(id) => fichaDoHistorico(id, recorte)}
            aoAbrirAFicha={(evento, chave) => aoAbrirAFicha(evento, chave, chaves.indexOf(chave))}
          />
        )}
      </div>
      {resto > 0 && (
        <button
          type="button"
          className="botao botao-secundario self-start"
          onClick={() => {
            irPara.current = quantas;
            ir({ ...recorte, quantas: recorte.quantas + LINHAS_NO_HISTORICO });
          }}
        >
          Ver mais antigos
        </button>
      )}
    </div>
  );
}
