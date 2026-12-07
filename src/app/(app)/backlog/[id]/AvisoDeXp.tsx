"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { avisoDeXp, type AvisoDeXp } from "@/lib/progressao/tela";

const MostrarXp = createContext<(xp: MudancaDeXp) => void>(() => {});

/** Mostra no aviso da página o XP de antes e de depois de uma mudança no item. */
export function useMostrarXp() {
  return useContext(MostrarXp);
}

/**
 * O aviso de XP da página do item (QL-05): "+1.500 XP" e, se o nível mudou, "Você chegou ao
 * nível 2". A mudança de status e a nota usam o mesmo aviso, que mostra sempre a última: uma
 * mudança que não mexe no XP (trocar a nota, ir de Quero para Lendo) o apaga. Fica parado, sem
 * som nem animação: a comemoração completa está em docs/acabamento.md. A região de status
 * existe sempre, para o leitor de tela anunciar cada aviso novo.
 */
export function AvisoDeXpDaPagina({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<AvisoDeXp | null>(null);
  const mostrar = useCallback((xp: MudancaDeXp) => setAviso(avisoDeXp(xp.antes, xp.depois)), []);

  return (
    <MostrarXp value={mostrar}>
      {children}
      <div role="status">
        {aviso && (
          <p className="aviso-de-xp" data-sinal={aviso.xp.startsWith("+") ? "ganhou" : "perdeu"}>
            <strong className="aviso-de-xp-numero">{aviso.xp}</strong>
            {/* A vírgula escondida separa as duas partes para o leitor de tela. */}
            {aviso.nivel && (
              <span>
                <span className="sr-only">, </span>
                {aviso.nivel}
              </span>
            )}
          </p>
        )}
      </div>
    </MostrarXp>
  );
}
