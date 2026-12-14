"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type BuscaDoCelular = {
  /** O que foi digitado no campo da barra do celular. */
  termo: string;
  digitar: (termo: string) => void;
};

const ContextoDaBuscaDoCelular = createContext<BuscaDoCelular | null>(null);

/**
 * No celular, o campo de busca mora na barra de fitas (S2-02, 14/12/2026), que não muda quando a
 * tela muda: assim o teclado continua aberto quando a pessoa sai de outra tela para a Busca. O
 * que ela digita chega à tela da Busca por aqui.
 */
export function BuscaDoCelular({ children }: { children: ReactNode }) {
  const [termo, setTermo] = useState("");
  const valor = useMemo(() => ({ termo, digitar: setTermo }), [termo]);
  return <ContextoDaBuscaDoCelular value={valor}>{children}</ContextoDaBuscaDoCelular>;
}

/** O campo da barra do celular, ou null fora do app (no primeiro acesso e nos testes). */
export function useBuscaDoCelular() {
  return useContext(ContextoDaBuscaDoCelular);
}
