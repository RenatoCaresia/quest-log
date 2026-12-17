// As conquistas descobertas, no banco (QL-06). Só roda no servidor, com a sessão dos cookies: o
// banco mostra a cada pessoa só as próprias, e só as colunas que a tela pode conhecer. Quem descobre
// é o próprio banco, junto com a gravação (supabase/migrations/20261216120000_descobertas.sql); as
// condições, e quantas conquistas existem, nunca saem de lá.
import type { DescobertaNaColecao, Raridade } from "@/domain/conquistas/descobertas";
import type { Midia } from "@/lib/busca/resultado";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** Uma obra que explica uma descoberta: com a temporada, se a conquista pedia só ela. */
export type ObraDaDescoberta = { midia: Midia; titulo: string; temporada?: number };

export type Descoberta = DescobertaNaColecao & {
  nome: string;
  frase: string;
  /** As obras que a explicam, como estavam no dia. */
  obras: ObraDaDescoberta[];
};

/** O que a pessoa que entrou já descobriu. null se o banco não respondeu. */
export async function descobertasDeQuemEntrou(supabase: Cliente): Promise<Descoberta[] | null> {
  const { data, error } = await supabase.from("descobertas").select("id, nome, frase, raridade, xp, obras, descoberta_em");
  if (error) {
    console.error("[Conquistas] não deu para ler as descobertas", { codigo: error.code });
    return null;
  }
  return (data ?? []).map((linha) => ({
    id: String(linha.id),
    nome: String(linha.nome),
    frase: String(linha.frase),
    raridade: linha.raridade as Raridade,
    xp: Number(linha.xp),
    // O id da obra fica no servidor: a tela só mostra o título e a mídia.
    obras: (linha.obras as { midia: Midia; titulo: string }[]).map(({ midia, titulo }) => ({ midia, titulo })),
    em: String(linha.descoberta_em),
  }));
}
