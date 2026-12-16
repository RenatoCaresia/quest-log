"use client";

import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { contarPorRaridade, daRaridade, RARIDADES, type Raridade } from "@/domain/conquistas/descobertas";
import { enderecoDaColecao, raridadeDoEndereco, resumoDaColecao, type ConquistaNaTela } from "@/lib/conquistas/tela";
import { CartaoDaConquista } from "../CartaoDaConquista";
import { MarcaDaRaridade } from "../MarcaDaRaridade";

/**
 * A coleção (QL-06): tudo o que a pessoa descobriu, da mais recente à mais antiga, com o filtro por
 * raridade. O filtro fica no endereço e muda com replaceState, como no Backlog: a lista se refaz na
 * hora, e o voltar do navegador leva ao Perfil. Nada aqui diz que existem outras.
 */
export function Colecao({ conquistas }: { conquistas: readonly ConquistaNaTela[] }) {
  const raridade = raridadeDoEndereco(useSearchParams());
  const filtros = useRef<HTMLDivElement>(null);
  const visiveis = daRaridade(conquistas, raridade);
  const porRaridade = contarPorRaridade(conquistas);

  function escolher(nova: Raridade | null) {
    window.history.replaceState(null, "", enderecoDaColecao(nova));
  }

  function mostrarTodas() {
    // O botão some com o filtro: o foco vai para a raridade que estava escolhida.
    filtros.current?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus();
    escolher(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <div ref={filtros} role="group" aria-label="Filtrar por raridade" className="raridades">
        {RARIDADES.map((uma) => (
          <button
            key={uma}
            type="button"
            className="raridade"
            data-raridade={uma}
            data-vazia={porRaridade[uma] === 0 || undefined}
            aria-pressed={uma === raridade}
            onClick={() => escolher(uma === raridade ? null : uma)}
          >
            <MarcaDaRaridade raridade={uma} quantas={porRaridade[uma]} />
          </button>
        ))}
      </div>
      <div className="resumo-da-colecao">
        <p role="status" className="m-0 text-item font-bold">
          {resumoDaColecao(visiveis.length, raridade)}
        </p>
        {raridade !== null && (
          <button type="button" className="link-solto" onClick={mostrarTodas}>
            Mostrar todas
          </button>
        )}
      </div>
      {visiveis.length > 0 && (
        <ul className="colecao" aria-label="Conquistas descobertas">
          {visiveis.map((conquista) => (
            <li key={conquista.id}>
              <CartaoDaConquista conquista={conquista} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
