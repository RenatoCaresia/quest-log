import { NextResponse, type NextRequest } from "next/server";
import { abrirSessaoDoLink } from "@/lib/supabase/abrir-sessao-do-link";

/** Link do e-mail de confirmação do cadastro: abre a sessão e leva para o app. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  // Destinos fixos: o link nunca decide para onde a pessoa vai (evita redirecionamento aberto).
  const destino = (await abrirSessaoDoLink(searchParams)) ? "/inicio" : "/entrar?link=invalido";
  return NextResponse.redirect(new URL(destino, origin));
}
