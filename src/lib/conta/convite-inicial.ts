import { midiaDe } from "@/lib/busca/midia-do-id";

// Só navegamos para a tela de revisão. A chave pública nunca autoriza uma amizade.
const CONVITE = "/inicio/amigos/convite/";
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function chaveDoConvite(proximo: unknown): string | null {
  if (typeof proximo !== "string" || !proximo.startsWith(CONVITE)) return null;
  const chave = proximo.slice(CONVITE.length);
  return UUID.test(chave) ? chave : null;
}

export function conviteDaConta(chave: unknown): string | null {
  return typeof chave === "string" && UUID.test(chave) ? CONVITE + chave : null;
}

// Os metadados da conta também são editáveis. Só aceite o caminho exato de uma ficha
// e, opcionalmente, uma das três telas públicas de origem. Não há ações automáticas.
export function obraDaConta(valor: unknown): string | null {
  if (typeof valor !== "string" || valor.length > 220) return null;
  const partes = /^\/obra\/([\w-]+)(?:\?(escrever|avaliacao|perfil)=([\w-]+))?$/.exec(valor);
  if (!partes || !midiaDe(partes[1])) return null;
  const [, id, tela, alvo] = partes;
  const ficha = "/obra/" + id;
  if (!tela) return ficha;
  if (tela === "escrever") return alvo === "1" ? ficha + "?escrever=1" : null;
  return UUID.test(alvo) ? ficha + "?" + tela + "=" + alvo : null;
}

export function sufixoDoCadastro(proximo: unknown): string {
  const destino = conviteDaConta(chaveDoConvite(proximo)) ?? obraDaConta(proximo);
  return destino ? "?proximo=" + encodeURIComponent(destino) : "";
}
