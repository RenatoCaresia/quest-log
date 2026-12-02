import { NextResponse, type NextRequest } from "next/server";
import { abrirSessaoDoLink } from "@/lib/supabase/abrir-sessao-do-link";

/** Link do e-mail de senha nova: abre a sessão e leva para criar a senha. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const destino = (await abrirSessaoDoLink(searchParams)) ? "/senha-nova" : "/entrar?link=invalido";
  return NextResponse.redirect(new URL(destino, origin));
}
