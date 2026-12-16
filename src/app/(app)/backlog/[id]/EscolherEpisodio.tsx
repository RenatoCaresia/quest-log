"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icone } from "@/components/Icone";
import type { Episodio, EpisodiosPorTemporada } from "@/domain/progresso/serie";

type Props = {
  episodios: EpisodiosPorTemporada;
  /** O último episódio visto, o salvo ou o que a pessoa acabou de escolher. */
  escolha: Episodio | null;
  aoEscolher: (escolha: Episodio) => void;
};

/**
 * A grade de "Corrigir episódio" (decidida em 15/12/2026): as temporadas numa fileira e os
 * episódios da temporada aberta em quadrados, com os vistos marcados até o escolhido. Trocar de
 * temporada só mostra os episódios dela; quem escolhe é o toque no episódio.
 */
export function EscolherEpisodio({ episodios, escolha, aoEscolher }: Props) {
  const [aberta, setAberta] = useState(escolha?.temporada ?? 1);
  const temporadas = useRef<HTMLDivElement>(null);
  const grade = useRef<HTMLDivElement>(null);
  const grupo = useId();

  // Ao abrir, a temporada e o episódio de agora ficam à vista, sem rolar a página.
  useEffect(() => {
    const centralizar = (caixa: HTMLElement | null) => {
      const atual = caixa?.querySelector("input:checked")?.parentElement;
      if (!caixa || !atual) return;
      caixa.scrollLeft = atual.offsetLeft - (caixa.clientWidth - atual.offsetWidth) / 2;
      caixa.scrollTop = atual.offsetTop - (caixa.clientHeight - atual.offsetHeight) / 2;
    };
    centralizar(temporadas.current);
    centralizar(grade.current);
  }, []);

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
              <label key={`${aberta}-${episodio}`} data-visto={visto(episodio) || undefined}>
                <input
                  type="radio"
                  name={`${grupo}-episodio`}
                  aria-label={visto(episodio) ? `Episódio ${episodio}, visto` : `Episódio ${episodio}`}
                  checked={escolha?.temporada === aberta && escolha.episodio === episodio}
                  onChange={() => aoEscolher({ temporada: aberta, episodio })}
                />
                <span aria-hidden="true">
                  {episodio}
                  {visto(episodio) && <Icone nome="certo" tamanho={12} />}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
