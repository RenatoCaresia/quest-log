// O avatar que a pessoa acabou de tocar, antes de o servidor gravar: a barra e o Perfil são do
// servidor, e sem isto só mudariam depois da resposta (docs/principios-de-design.md, "Regras de UX").
import { useSyncExternalStore } from "react";
import type { Avatar } from "@/domain/conta/avatar";

/** `null` quando não há nada a caminho; com a inicial escolhida, o avatar é null dentro dela. */
type Previa = { avatar: Avatar | null } | null;

let previa: Previa = null;
const ouvintes = new Set<() => void>();

/** Mostra uma escolha em todo lugar onde o avatar aparece, ou volta para o que o servidor diz. */
export function mostrarPrevia(nova: Previa) {
  previa = nova;
  for (const avisar of ouvintes) avisar();
}

/** O avatar para mostrar agora: o que está a caminho ou o do servidor. */
export function useAvatarDeAgora(doServidor: Avatar | null): Avatar | null {
  const agora = useSyncExternalStore(ouvir, () => previa, () => null);
  return agora ? agora.avatar : doServidor;
}

function ouvir(avisar: () => void) {
  ouvintes.add(avisar);
  return () => ouvintes.delete(avisar);
}
