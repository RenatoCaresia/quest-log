"use client";

import { useEffect } from "react";

/**
 * O Safari do iPhone só aplica o :active quando a página escuta algum toque. Sem isto, a capa do
 * Backlog e o resultado da Busca não responderiam ao dedo no iPhone (no Android, respondem de qualquer
 * jeito). Fica no layout, para valer em todas as telas do app.
 * O ouvinte não faz nada e é passivo, então não atrapalha a rolagem.
 */
export function AtivarToque() {
  useEffect(() => {
    const nada = () => {};
    document.addEventListener("touchstart", nada, { passive: true });
    return () => document.removeEventListener("touchstart", nada);
  }, []);

  return null;
}
