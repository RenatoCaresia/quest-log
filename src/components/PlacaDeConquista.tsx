import type { Conquista } from "@/domain/conquistas/conquistas";
import type { Midia } from "@/lib/busca/resultado";
import { CONQUISTAS_NA_TELA } from "@/lib/conquistas/tela";
import { icones, type NomeDoIcone } from "@/lib/icones";
import { Icone, TRACO_DOS_ICONES } from "./Icone";
import { IconeDaMidia } from "./IconeDaMidia";

type PlacaProps = {
  conquista: Conquista;
  desbloqueada: boolean;
  /** A placa pequena, do aviso de XP; a grande é a do Perfil. */
  pequena?: boolean;
};

const ehDeTraco = (icone: NomeDoIcone | Midia): icone is NomeDoIcone => icone in icones;

/**
 * A placa de uma conquista (QL-06, formato A do wireframe do Perfil): o quadrado com o desenho
 * da conquista, na cor dela e com a sombra no tom escuro quando desbloqueada; trancada, a borda
 * apagada e o desenho em Texto 2. É só desenho: o nome e a situação estão no texto ao lado.
 */
export function PlacaDeConquista({ conquista, desbloqueada, pequena = false }: PlacaProps) {
  const { cor, icone, nivel } = CONQUISTAS_NA_TELA[conquista];
  const tamanho = pequena ? 20 : 34;
  return (
    <span
      aria-hidden="true"
      className="placa"
      data-cor={icone === "multiverso" ? "multiverso" : cor}
      data-desbloqueada={desbloqueada || undefined}
      data-pequena={pequena || undefined}
    >
      <span className="placa-quadro">
        {icone === "multiverso" ? (
          // Os quatro quadrados, um por mídia: coloridos quando desbloqueada.
          <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={TRACO_DOS_ICONES} strokeLinejoin="round">
            <path className="placa-multiverso-filme" d="M4 4h7v7H4z" />
            <path className="placa-multiverso-serie" d="M13 4h7v7h-7z" />
            <path className="placa-multiverso-jogo" d="M4 13h7v7H4z" />
            <path className="placa-multiverso-livro" d="M13 13h7v7h-7z" />
          </svg>
        ) : ehDeTraco(icone) ? (
          <Icone nome={icone} tamanho={tamanho} />
        ) : (
          <IconeDaMidia midia={icone} tamanho={tamanho} />
        )}
      </span>
      {nivel && desbloqueada && !pequena && <span className="placa-nivel">{nivel}</span>}
    </span>
  );
}
