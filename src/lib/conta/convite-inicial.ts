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

export function sufixoDoConvite(proximo: unknown): string {
  const convite = conviteDaConta(chaveDoConvite(proximo));
  return convite ? "?proximo=" + encodeURIComponent(convite) : "";
}
