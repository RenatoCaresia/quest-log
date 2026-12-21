import { useEffect, type RefObject } from "react";

/**
 * Quem chega pelo convite de uma comemoração ("Criar outra quest", "Criar a meta de 2027") já encontra
 * a janela aberta (decidido em 21/12/2026). O endereço perde a âncora na hora: voltar ou recarregar não
 * abre a janela de novo. O foco passa pelo botão, que o recebe de volta quando ela fecha.
 */
export function useAbrirPeloEndereco(ancora: string, botao: RefObject<HTMLButtonElement | null>) {
  useEffect(() => {
    if (window.location.hash !== `#${ancora}` || !botao.current) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    botao.current.focus();
    botao.current.click();
  }, [ancora, botao]);
}
