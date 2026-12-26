// O que os amigos de quem entrou podem ver, como está em Privacidade. Só roda no servidor, com a sessão dos cookies.
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { AtividadeVisivel } from "./visibilidade";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** null se o banco não respondeu: aí a tela não diz o que os amigos veem. */
export async function atividadeVisivel(supabase: Cliente): Promise<AtividadeVisivel | null> {
  const { data, error } = await supabase.rpc("inicio_social", { pedido: { tipo: "feed", limite: 1, comentarios: 1 } });
  if (error) console.error("[Conta] não deu para ler a privacidade", { codigo: error.code });
  return (data as { preferencias?: AtividadeVisivel } | null)?.preferencias ?? null;
}
