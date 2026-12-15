// O som da comemoração vem ligado, e o botão da caixa o desliga (decidido em 15/12/2026). A escolha
// fica no aparelho, e não na conta: quem tira o som no celular pode querer no computador.
import { useSyncExternalStore } from "react";

const CHAVE = "quest-log:som";

/** Onde a escolha fica guardada: o navegador, ou outra no teste. */
export type Guarda = Pick<Storage, "getItem" | "setItem">;

/** Quem mostra o botão do som, para ele mudar junto com a escolha. */
const avisados = new Set<() => void>();
/** A escolha desta visita, para o botão funcionar mesmo quando o navegador não deixa guardar. */
let escolha: boolean | null = null;

function guardaDoNavegador(): Guarda | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Se a comemoração toca: sim, até alguém desligar. */
export function somLigado(guarda = guardaDoNavegador()): boolean {
  if (escolha !== null) return escolha;
  try {
    return guarda?.getItem(CHAVE) !== "desligado";
  } catch {
    return true;
  }
}

/** Liga ou desliga o som, e guarda para a próxima vez. */
export function escolherSom(ligado: boolean, guarda = guardaDoNavegador()): void {
  escolha = ligado;
  try {
    guarda?.setItem(CHAVE, ligado ? "ligado" : "desligado");
  } catch {
    // Navegador cheio ou bloqueado: a escolha vale só nesta visita.
  }
  for (const avisar of avisados) avisar();
}

/** Esquece a escolha desta visita, como ao abrir o app de novo. Só para os testes. */
export function esquecerEscolha(): void {
  escolha = null;
}

/** A escolha do som, para o botão. */
export function useSomLigado(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      avisados.add(avisar);
      return () => avisados.delete(avisar);
    },
    () => somLigado(),
    () => true,
  );
}
