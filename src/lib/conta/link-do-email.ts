import type { EmailOtpType } from "@supabase/supabase-js";

export type ComoAbrirASessao =
  | { metodo: "token"; tokenHash: string; tipo: EmailOtpType }
  | { metodo: "codigo"; codigo: string };

export function comoAbrirASessao(_parametros: URLSearchParams): ComoAbrirASessao | null {
  return null;
}
