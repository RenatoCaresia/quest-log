// O fuso de quem usa, para as datas aparecerem no dia certo (QL-04). O servidor da Vercel fica
// em UTC: uma conclusão às 22h de 31/12 em São Paulo já é 1º/1 lá.
import { useSyncExternalStore } from "react";
import { FUSO_PADRAO } from "./conta/fuso";

/** O fuso do HTML que vem do servidor; o navegador troca pelo de quem usa logo depois. */
export const FUSO_DO_SERVIDOR = FUSO_PADRAO;

const semMudancas = () => () => {};
const fusoDoNavegador = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** O fuso do navegador, sem diferença entre o HTML do servidor e o do navegador ao hidratar. */
export function useFuso(): string {
  return useSyncExternalStore(semMudancas, fusoDoNavegador, () => FUSO_DO_SERVIDOR);
}
