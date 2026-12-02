import type { EmailOtpType } from "@supabase/supabase-js";

export type ComoAbrirASessao =
  | { metodo: "token"; tokenHash: string; tipo: EmailOtpType }
  | { metodo: "codigo"; codigo: string };

export function comoAbrirASessao(parametros: URLSearchParams): ComoAbrirASessao | null {
  const tokenHash = parametros.get("token_hash");
  const tipo = parametros.get("type") as EmailOtpType | null;
  if (tokenHash && tipo) return { metodo: "token", tokenHash, tipo };
  const codigo = parametros.get("code");
  if (codigo) return { metodo: "codigo", codigo };
  return null;
}
