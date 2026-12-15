import { useSyncExternalStore } from "react";

/** A mesma largura do "md" do Tailwind, em que a barra do computador aparece (S2-02). */
const NO_COMPUTADOR = "(width >= 48rem)";

/**
 * Se a janela tem o tamanho do computador. No servidor, que não sabe o tamanho, é false: quem usa
 * só pode mudar com isso o que aparece depois de a página carregar, como os resultados da busca.
 */
export function useNoComputador(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const consulta = window.matchMedia?.(NO_COMPUTADOR);
      consulta?.addEventListener("change", avisar);
      return () => consulta?.removeEventListener("change", avisar);
    },
    () => window.matchMedia?.(NO_COMPUTADOR).matches ?? false,
    () => false,
  );
}
