// Os números do Perfil no banco (QL-08). Só roda no servidor, com a sessão dos cookies: o banco
// mostra a cada pessoa só os próprios itens, eventos de XP e progresso. As contas são as regras
// de src/domain/perfil/numeros.ts.
import type { Relogio } from "@/domain/backlog/texto-do-status";
import {
  anosDaConta,
  numerosDoPerfil,
  progressoDesdeSempre,
  type NumerosDoPerfil,
  type ProgressoLido,
} from "@/domain/perfil/numeros";
import { itensParaQuests, type Cliente } from "@/lib/quests/servidor";

/** Os números do Perfil, com as páginas e os episódios do ano e de desde sempre. */
export type NumerosDeQuemEntrou = NumerosDoPerfil & { progresso: { noAno: ProgressoLido; desdeSempre: ProgressoLido } };

/** As páginas lidas e os episódios vistos de um ano, no fuso da conta. null se o banco não respondeu. */
async function progressoDoAno(supabase: Cliente, ano: number, fuso: string): Promise<ProgressoLido | null> {
  const { data, error } = await supabase.rpc("progresso_do_ano", { ano, fuso });
  if (error) {
    console.error("[Perfil] não deu para ler o progresso do ano", { ano, codigo: error.code });
    return null;
  }
  const linha = Array.isArray(data) ? data[0] : data;
  return { paginas: Number(linha?.paginas ?? 0), episodios: Number(linha?.episodios ?? 0) };
}

/**
 * Os números do Perfil de quem entrou, no instante e no fuso dados. null se o banco não
 * respondeu alguma parte: melhor avisar do que mostrar um total pela metade.
 */
export async function numerosDeQuemEntrou(supabase: Cliente, relogio: Relogio): Promise<NumerosDeQuemEntrou | null> {
  const [itens, notas, { data: usuario }] = await Promise.all([
    itensParaQuests(supabase),
    supabase.from("itens_do_backlog").select("id_na_fonte, nota").not("nota", "is", null),
    supabase.auth.getUser(),
  ]);
  if (itens === null || notas.error || !usuario.user) {
    if (notas.error) console.error("[Perfil] não deu para ler as notas", { codigo: notas.error.code });
    return null;
  }
  const notaDe = new Map((notas.data ?? []).map((item) => [item.id_na_fonte, item.nota as number]));
  const numeros = numerosDoPerfil(
    itens.map((item) => ({ ...item, nota: notaDe.get(item.idNaFonte) ?? null })),
    relogio,
  );

  // Desde sempre é a soma dos anos, desde o ano em que a conta foi criada (decidido em 14/12/2026).
  const anos = anosDaConta(new Date(usuario.user.created_at), relogio);
  const porAno = await Promise.all(anos.map((ano) => progressoDoAno(supabase, ano, relogio.fuso)));
  if (porAno.some((progresso) => progresso === null)) return null;
  const lidos = porAno as ProgressoLido[];
  return { ...numeros, progresso: { noAno: lidos[lidos.length - 1], desdeSempre: progressoDesdeSempre(lidos) } };
}
