import Link from "next/link";
import type { CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { MetasEQuestsNaTela } from "@/lib/perfil/metas-e-quests";
import type { CartaoDaQuest } from "@/lib/quests/tela";
import type { CartaoDaMeta } from "@/lib/quests/tela-das-metas";
import { daMidia } from "./CapaDoFavorito";
import estilos from "./MetasEQuests.module.css";

/**
 * "Metas e quests" (QL-13): as metas do ano, as quests ativas e as três últimas completadas, só para ver. Criar,
 * editar, desistir e apagar continuam na tela de Quests. Uma parte sem nada não aparece; sem nenhuma, o convite.
 * Critérios em docs/features/ql-13-perfil.feature.
 */
export function MetasEQuests({ naTela }: { naTela: MetasEQuestsNaTela | null }) {
  return (
    <section aria-labelledby="metas-e-quests" className="flex flex-col gap-4">
      <div className={estilos.cabecalho}>
        <h2 id="metas-e-quests" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Metas e quests
        </h2>
        {naTela && (
          <Link href="/quests" className={estilos.gerenciar}>
            Gerenciar <span className="sr-only">as metas e as quests</span>
            <Icone nome="avancar" tamanho={14} />
          </Link>
        )}
      </div>
      {naTela ? (
        <div className={estilos.partes}>
          {naTela.anos.map(({ titulo, metas }) => (
            <Parte key={titulo} titulo={titulo} andamentos={metas} />
          ))}
          {(naTela.ativas.length > 0 || naTela.completadas.length > 0) && (
            <div className={estilos.lado}>
              {naTela.ativas.length > 0 && <Parte titulo="Side quests ativas" andamentos={naTela.ativas} />}
              {naTela.completadas.length > 0 && (
                <div>
                  <h3 className={estilos.titulo}>Já completadas</h3>
                  <ul className={estilos.completadas}>
                    {naTela.completadas.map(({ id, titulo, dia, xp }) => (
                      <li key={id}>
                        <Icone nome="certo" tamanho={16} />
                        <span>
                          {titulo} <small>{dia}</small>
                        </span>
                        <strong>{xp}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className={estilos.convite}>
          <p className="m-0">Uma meta para o ano ou uma quest de poucos dias: as duas valem XP quando você completa.</p>
          <Link href="/quests" className="botao botao-secundario no-underline">
            Criar a primeira
          </Link>
        </div>
      )}
    </section>
  );
}

function Parte({ titulo, andamentos }: { titulo: string; andamentos: readonly (CartaoDaMeta | CartaoDaQuest)[] }) {
  return (
    <div>
      <h3 className={estilos.titulo}>{titulo}</h3>
      <ul className={estilos.andamentos}>
        {andamentos.map((andamento) => (
          <Andamento key={andamento.id} andamento={andamento} />
        ))}
      </ul>
    </div>
  );
}

/** Uma meta ou uma quest. O desenho é só visual: o leitor de tela ouve a mesma frase da tela de Quests. */
function Andamento({ andamento }: { andamento: CartaoDaMeta | CartaoDaQuest }) {
  const { midia, titulo, placar, fracao, estado, prazo, ate, recompensa, andamentoFalado } = andamento;
  const paginas = "paginas" in andamento ? andamento.paginas : null;
  const completada = estado === "completada";
  return (
    <li style={midia ? daMidia({ midia }) : ({ "--cor-da-midia": "var(--color-creme)" } as CSSProperties)} data-completada={completada || undefined}>
      <span className="sr-only">{`${titulo}, ${andamentoFalado}`}</span>
      <span aria-hidden="true" className={estilos.topo}>
        {midia && <IconeDaMidia midia={midia} tamanho={18} />}
        <strong>{titulo}</strong>
        <span className={estilos.placar}>{placar}</span>
      </span>
      <span aria-hidden="true" className={estilos.barra}>
        <span style={{ width: `${fracao * 100}%` }} />
      </span>
      <span aria-hidden="true" className={estilos.pe}>
        <span>{[completada ? null : `${Math.floor(fracao * 100)}%`, ate ? `${prazo}, ${ate}` : prazo].filter(Boolean).join(" · ")}</span>
        <span className={estilos.recompensa}>
          {completada && <Icone nome="certo" tamanho={14} />}
          {recompensa}
        </span>
        {paginas && <span className={estilos.paginas}>{paginas}</span>}
      </span>
    </li>
  );
}
