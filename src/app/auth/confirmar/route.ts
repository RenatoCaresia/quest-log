import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * Para onde os links dos e-mails de conta apontam (modelos em supabase/templates).
 * Confere o token do link e já deixa a pessoa logada, neste navegador ou em outro.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && tipo) {
    const supabase = await criarClienteDoServidor();
    const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash });
    // Destinos fixos: o link nunca decide para onde a pessoa vai (evita redirecionamento aberto).
    if (!error) return NextResponse.redirect(new URL(tipo === "recovery" ? "/senha-nova" : "/", origin));
  }

  return NextResponse.redirect(new URL("/entrar?link=invalido", origin));
}
