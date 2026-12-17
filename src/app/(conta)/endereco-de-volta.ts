import { headers } from "next/headers";

// Fica fora dos arquivos "use server": toda função exportada de lá vira um endereço
// que o navegador pode chamar, e esta só serve para as ações do servidor.

/**
 * Para onde o link do e-mail volta: o mesmo endereço em que a pessoa está
 * (local, prévia ou produção), na rota que abre a sessão.
 */
export async function enderecoDeVolta(rota: "/auth/confirmar" | "/auth/recuperar" | "/auth/trocar-email") {
  const cabecalhos = await headers();
  const origem = cabecalhos.get("origin") ?? `https://${cabecalhos.get("host")}`;
  return `${origem}${rota}`;
}
