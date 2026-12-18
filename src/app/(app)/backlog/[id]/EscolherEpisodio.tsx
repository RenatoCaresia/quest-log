"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icone } from "@/components/Icone";
import type { Episodio, EpisodiosPorTemporada } from "@/domain/progresso/serie";

type Props = {
  episodios: EpisodiosPorTemporada;
  /** O último episódio visto. */
  escolha: Episodio | null;
  gravando: boolean;
  aoEscolher: (escolha: Episodio) => void;
};

/**
 * A grade de "Corrigir episódio" (decidida em 15/12/2026): as temporadas numa fileira e os
 * episódios da temporada aberta em quadrados, com os vistos marcados até o escolhido. Trocar de
 * temporada só mostra os episódios dela; quem escolhe é o toque no episódio.
 */
export function EscolherEpisodio({ episodios, escolha, gravando, aoEscolher }: Props) {
  const [aberta, setAberta] = useState(escolha?.temporada ?? 1);
  const temporadas = useRef<HTMLDivElement>(null);
  const grade = useRef<HTMLDivElement>(null);
  const grupo = useId();

  // Ao abrir, a temporada e o episódio de agora ficam à vista, sem rolar a página.
  useEffect(() => {
    const centralizar = (caixa: HTMLElement | null) => {
      const atual = caixa?.querySelector<HTMLElement>('label:has(input:checked), button[aria-current]');
      if (!caixa || !atual) return;
      caixa.scrollLeft = atual.offsetLeft - (caixa.clientWidth - atual.offsetWidth) / 2;
      caixa.scrollTop = atual.offsetTop - (caixa.clientHeight - atual.offsetHeight) / 2;
    };
    centralizar(temporadas.current);
    centralizar(grade.current);
  }, []);

  // As setas só movem o foco. Enter e espaço ativam o botão nativo.
  function navegar(evento: KeyboardEvent<HTMLButtonElement>, posicao: number) {
    const caixa = grade.current;
    if (!caixa || !evento.key.startsWith("Arrow")) return;
    const colunas = getComputedStyle(caixa).gridTemplateColumns.split(" ").length;
    const passos: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: colunas, ArrowUp: -colunas };
    evento.preventDefault();
    const destino = caixa.children[posicao + passos[evento.key]];
    if (destino instanceof HTMLButtonElement) destino.focus();
  }

  const visto = (episodio: number) =>
    escolha !== null && (aberta < escolha.temporada || (aberta === escolha.temporada && episodio <= escolha.episodio));

  return (
    <>
      {episodios.length > 1 && (
        <fieldset className="escolher-episodio">
          <legend className="campo-rotulo">Temporada</legend>
          <div ref={temporadas} className="temporadas-da-serie">
            {episodios.map((_, posicao) => (
              <label key={posicao}>
                <input
                  type="radio"
                  name={`${grupo}-temporada`}
                  aria-label={`Temporada ${posicao + 1}`}
                  checked={aberta === posicao + 1}
                  onChange={() => setAberta(posicao + 1)}
                />
                <span aria-hidden="true">T{posicao + 1}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset className="escolher-episodio">
        <legend className="campo-rotulo">Episódio</legend>
        <div ref={grade} className="episodios-da-temporada">
          {Array.from({ length: episodios[aberta - 1] ?? 0 }, (_, posicao) => {
            const episodio = posicao + 1;
            return (
              <button
                key={`${aberta}-${episodio}`}
                type="button"
                disabled={gravando}
                data-visto={visto(episodio) || undefined}
                aria-label={visto(episodio) ? `Episódio ${episodio}, visto` : `Episódio ${episodio}`}
                aria-current={escolha?.temporada === aberta && escolha.episodio === episodio ? "true" : undefined}
                onKeyDown={(evento) => navegar(evento, posicao)}
                onClick={() => aoEscolher({ temporada: aberta, episodio })}
              >
                <span aria-hidden="true">
                  {episodio}
                  {visto(episodio) && <Icone nome="certo" tamanho={12} />}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
