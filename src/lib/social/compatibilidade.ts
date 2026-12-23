// A comparação das minhas notas com as de um amigo (QL-14). Só roda no servidor, com a sessão dos cookies: o banco
// confere a amizade e a privacidade dos dois lados, e a conta é a de src/domain/social/compatibilidade.ts.
import type { StatusDoItem } from "@/domain/backlog/status";
import { compararPorMidia, naOrdemDoGosto, type Comparacao, type ParDeNotas } from "@/domain/social/compatibilidade";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** Uma obra que os dois concluíram e avaliaram, com o título e o status do meu backlog. */
export type TituloEmComum = ResultadoDaBusca & ParDeNotas & { status: StatusDoItem };

type Resposta =
  /** Quem esconde as obras ou as notas em Privacidade: eu ou, se eu mostro as minhas, o amigo. */
  | { situacao: "eu" | "amigo" }
  | { situacao: "comparacao"; titulos: TituloEmComum[] };

export type Compatibilidade =
  | { situacao: "eu" | "amigo" }
  | { situacao: "comparacao"; geral: Comparacao; porMidia: Record<Midia, Comparacao>; titulos: TituloEmComum[] };

/** null se o banco não respondeu ou se a pessoa não é minha amiga: os dois casos chegam iguais à tela. */
export async function lerCompatibilidade(supabase: Cliente, chave: string): Promise<Compatibilidade | null> {
  const { data, error } = await supabase.rpc("comparar_notas", { chave });
  if (error) console.error("[Amigos] não deu para comparar as notas", { codigo: error.code });
  if (error || !data) return null;
  const resposta = data as Resposta;
  if (resposta.situacao !== "comparacao") return resposta;
  return { situacao: "comparacao", ...compararPorMidia(resposta.titulos), titulos: naOrdemDoGosto(resposta.titulos) };
}
