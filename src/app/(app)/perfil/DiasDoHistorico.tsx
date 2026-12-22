import Link from "next/link";
import type { CSSProperties, MouseEvent } from "react";
import { EstrelaDaConquista } from "@/components/EstrelaDaConquista";
import { Icone } from "@/components/Icone";
import type { DiaDoHistorico, LinhaDoHistorico } from "@/lib/perfil/historico";
import { notaCurta } from "@/lib/perfil/tela";
import { CapaDoFavorito, daMidia } from "./CapaDoFavorito";
import estilos from "./DiasDoHistorico.module.css";

/**
 * As linhas do histórico, separadas por dia, no Perfil e no histórico completo (QL-13). A obra abre a ficha; o resto
 * é só para ler. Critérios em docs/features/ql-13-perfil.feature, fatia 8.
 */
export function DiasDoHistorico({
  dias,
  titulo: Titulo,
  fichaDe,
  aoAbrirAFicha,
}: {
  dias: readonly DiaDoHistorico[];
  /** O nível do título de cada dia: h3 no Perfil, h2 no histórico completo. */
  titulo: "h2" | "h3";
  fichaDe: (id: string) => string;
  /** Só no histórico completo: no Perfil, que é desenhado no servidor, não há o que ouvir. */
  aoAbrirAFicha?: (evento: MouseEvent<HTMLAnchorElement>, chave: string) => void;
}) {
  return (
    <div className={estilos.dias}>
      {dias.map(({ dia, nome, linhas }) => (
        <div key={dia}>
          <Titulo className={estilos.nomeDoDia}>{nome}</Titulo>
          <ul className={estilos.linhas} aria-label={nome}>
            {linhas.map((linha) => (
              <li key={linha.chave} data-linha>
                {"obra" in linha ? (
                  <Link href={fichaDe(linha.obra.id)} className={estilos.linha} data-card={linha.chave} onClick={aoAbrirAFicha && ((evento) => aoAbrirAFicha(evento, linha.chave))}>
                    <Conteudo linha={linha} />
                  </Link>
                ) : (
                  <span className={estilos.linha}>
                    <Conteudo linha={linha} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Conteudo({ linha }: { linha: LinhaDoHistorico }) {
  return (
    <>
      <span aria-hidden="true" className={estilos.figura}>
        <Figura linha={linha} />
      </span>
      <span className={estilos.textos}>
        {/* O espaço separa as partes para o leitor de tela. */}
        <strong>{linha.titulo}</strong> <span>{linha.detalhe}</span>
      </span>
      {"nota" in linha && linha.nota !== null && (
        <span className={estilos.nota}>
          <span className="sr-only">, nota {notaCurta(linha.nota)}</span>
          <span aria-hidden="true">
            <span className={estilos.estrela}>★</span>
            {notaCurta(linha.nota)}
          </span>
        </span>
      )}
    </>
  );
}

function Figura({ linha }: { linha: LinhaDoHistorico }) {
  switch (linha.tipo) {
    case "obra":
    case "de_novo":
    case "nota":
      return <CapaDoFavorito obra={linha.obra} />;
    case "conquista":
      return <EstrelaDaConquista raridade={linha.raridade} tamanho={32} />;
    case "nivel":
    case "entrada":
      return <span className={estilos.nivel}>{linha.nivel}</span>;
    case "quest":
    case "meta":
      return (
        <span className={estilos.meta} style={linha.midia ? daMidia({ midia: linha.midia }) : ({ "--cor-da-midia": "var(--color-creme)" } as CSSProperties)}>
          <Icone nome="quests" tamanho={20} />
        </span>
      );
  }
}
