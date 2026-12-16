// As metas anuais no banco (QL-07). Só roda no servidor, com a sessão dos cookies: o banco mostra a
// cada pessoa só as próprias metas, itens e eventos de XP. Quem dá e estorna a recompensa é o
// próprio banco, num gatilho (supabase/migrations/20261211120000_metas_anuais.sql); a tela faz a
// mesma conta do andamento, pelas regras de src/domain/quests/metas.ts.
import { andamentoDaMeta, xpQueAMetaPerde, type MetaAnual } from "@/domain/quests/metas";
import { itensParaQuests, type Cliente, type ItemComId } from "./servidor";
import { tituloDaMeta, type MetaCompletada, type MetaDeQuemEntrou } from "./tela-das-metas";

type MetaDoBanco = Omit<MetaDeQuemEntrou, "andamento"> & { meta: MetaAnual };

/** As metas e os itens de quem entrou, como as regras pedem. null se o banco não respondeu. */
async function lerMetasEItens(supabase: Cliente): Promise<{ metas: MetaDoBanco[]; itens: ItemComId[] } | null> {
  const [metas, itens] = await Promise.all([
    supabase.from("metas_anuais").select("id, midia, ano, quantidade, comeca_em, termina_em").order("ano"),
    itensParaQuests(supabase),
  ]);
  if (metas.error || itens === null) {
    if (metas.error) console.error("[Metas] não deu para ler as metas", { codigo: metas.error.code });
    return null;
  }
  return {
    metas: (metas.data ?? []).map((meta) => ({
      id: meta.id,
      midia: meta.midia,
      ano: meta.ano,
      quantidade: meta.quantidade,
      terminaEm: String(meta.termina_em),
      meta: { midia: meta.midia, quantidade: meta.quantidade, comecaEm: String(meta.comeca_em), terminaEm: String(meta.termina_em) },
    })),
    itens,
  };
}

/**
 * As metas de quem entrou, com o andamento no instante dado, e os itens, para a tela contar o que
 * cada nova meta precisa pedir. null se o banco não respondeu.
 */
export async function metasDeQuemEntrou(supabase: Cliente, agora: Date): Promise<{ metas: MetaDeQuemEntrou[]; itens: ItemComId[] } | null> {
  const lido = await lerMetasEItens(supabase);
  if (lido === null) return null;
  return {
    metas: lido.metas.map(({ meta, ...resto }) => ({ ...resto, andamento: andamentoDaMeta(meta, lido.itens, agora) })),
    itens: lido.itens,
  };
}

/**
 * As páginas lidas em cada ano pedido, no fuso da conta, para a meta de livros. Um ano que o
 * banco não respondeu fica de fora, e a meta mostra 0.
 */
export async function paginasLidasNosAnos(supabase: Cliente, anos: readonly number[], fuso: string): Promise<Map<number, number>> {
  const respostas = await Promise.all(anos.map((ano) => supabase.rpc("progresso_do_ano", { ano, fuso })));
  const porAno = new Map<number, number>();
  respostas.forEach(({ data, error }, indice) => {
    if (error) {
      console.error("[Metas] não deu para ler as páginas do ano", { codigo: error.code });
      return;
    }
    const linha = Array.isArray(data) ? data[0] : data;
    porAno.set(anos[indice], Number(linha?.paginas ?? 0));
  });
  return porAno;
}

/**
 * A meta que desmarcar a conclusão do item desfaria, com o XP que ela perde, para a pergunta
 * antes de desmarcar (decidido em 11/12/2026). Um item conta para uma meta só, a do ano da
 * primeira conclusão. Sem resposta do banco, nenhuma: a pergunta fica sem a meta.
 */
export async function metaDesfeitaAoDesmarcar(supabase: Cliente, idNaFonte: string, agora: Date): Promise<MetaCompletada | null> {
  const lido = await lerMetasEItens(supabase);
  if (lido === null) return null;
  const depois = lido.itens.map((item) => (item.idNaFonte === idNaFonte ? { ...item, status: "em_andamento" as const } : item));
  return (
    lido.metas
      .map(({ meta, ...resto }) => ({ titulo: tituloDaMeta(resto), xp: xpQueAMetaPerde(meta, lido.itens, depois, agora) }))
      .find((meta) => meta.xp > 0) ?? null
  );
}

/** As metas que a mudança completou, com o título e o XP de cada uma. Sem os títulos, o aviso fica sem elas. */
export async function metasCompletadas(supabase: Cliente, xpPorMeta: ReadonlyMap<string, number>): Promise<MetaCompletada[]> {
  if (xpPorMeta.size === 0) return [];
  const { data, error } = await supabase.from("metas_anuais").select("id, midia, quantidade, ano").in("id", [...xpPorMeta.keys()]).order("ano");
  if (error) {
    console.error("[Metas] não deu para ler as metas completadas", { codigo: error.code });
    return [];
  }
  return (data ?? []).map((meta) => ({ titulo: tituloDaMeta(meta), xp: xpPorMeta.get(meta.id) ?? 0 }));
}
