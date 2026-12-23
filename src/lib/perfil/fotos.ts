// Quem vê as fotos do cartão de quem entrou (QL-13, 23/12/2026). Só roda no servidor, com a sessão dos cookies.
import { ehQuemVe, type QuemVe } from "@/domain/conta/fotos";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** A escolha da pessoa. quem é null para quem já tinha uma foto e ainda não escolheu. */
export type EscolhaDasFotos = { quem: QuemVe | null };

/** null se o banco não respondeu: aí o Perfil não pergunta nem diz quem vê. */
export async function escolhaDasFotos(supabase: Cliente): Promise<EscolhaDasFotos | null> {
  const { data, error } = await supabase.rpc("inicio_social", { pedido: { tipo: "quem_ve_fotos" } });
  if (error || (data !== null && !ehQuemVe(data))) {
    console.error("[Perfil] não deu para saber quem vê as fotos", { codigo: error?.code });
    return null;
  }
  return { quem: data };
}

export async function gravarQuemVeAsFotos(supabase: Cliente, quem: QuemVe): Promise<boolean> {
  const { data, error } = await supabase.rpc("inicio_social", { pedido: { tipo: "quem_ve_fotos", quem } });
  if (error) console.error("[Perfil] não deu para guardar quem vê as fotos", { codigo: error.code });
  return !error && data === true;
}
