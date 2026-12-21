// O que uma mudança no backlog completou (QL-07), com tudo o que a comemoração mostra: os títulos que
// contaram, quanto antes do prazo e o próximo passo. Só roda no servidor, depois de o banco gravar e
// dar a recompensa. É só leitura: se uma parte não vier, a comemoração acontece sem ela.
import type { Midia } from "@/lib/busca/resultado";
import { osQueCompletaramAMeta } from "@/domain/quests/metas";
import { osQueCompletaramAQuest } from "@/domain/quests/side-quests";
import { fusoDaConta } from "@/lib/conta/servidor";
import { criarASeguinte, CRIAR_OUTRA_QUEST, fatoDaMeta, fatoDaQuest, mesDaConclusao, type ObraDoPremio, type PremioCompletado } from "./premio";
import { itensParaQuests, type Cliente, type ItemComId } from "./servidor";
import { paginasLidasNosAnos } from "./servidor-das-metas";
import { tituloDaQuest } from "./tela";
import { tituloDaMeta } from "./tela-das-metas";

/** O XP de cada quest e de cada meta que a mudança completou, pelo id dela. */
type XpPorId = { quests: ReadonlyMap<string, number>; metas: ReadonlyMap<string, number> };

/** As quests e as metas que a mudança em `idNaFonte` completou, na ordem em que foram criadas. */
export async function recompensasCompletadas(
  supabase: Cliente,
  xp: XpPorId,
  idNaFonte: string,
  agora = new Date(),
): Promise<{ quests: PremioCompletado[]; metas: PremioCompletado[] }> {
  if (xp.quests.size === 0 && xp.metas.size === 0) return { quests: [], metas: [] };
  const [quests, todasAsMetas, itens, fuso] = await Promise.all([
    lerQuests(supabase, [...xp.quests.keys()]),
    xp.metas.size === 0 ? [] : lerMetas(supabase),
    itensParaQuests(supabase),
    fusoDaConta(supabase),
  ]);
  const deAgora = itens?.find((item) => item.idNaFonte === idNaFonte);
  const dasQuests = quests.map((quest) => ({ quest, contaram: osQueCompletaramAQuest(quest, itens ?? [], deAgora) }));
  const dasMetas = todasAsMetas.filter(({ id }) => xp.metas.has(id)).map((meta) => ({ meta, contaram: osQueCompletaramAMeta(meta, itens ?? [], deAgora) }));

  const [obras, paginas] = await Promise.all([
    lerObras(supabase, [...dasQuests, ...dasMetas].flatMap(({ contaram }) => contaram)),
    paginasLidasNosAnos(supabase, dasMetas.filter(({ meta }) => meta.midia === "livro").map(({ meta }) => meta.ano), fuso),
  ]);
  const naTela = (contaram: ItemComId[]): ObraDoPremio[] =>
    contaram.flatMap(({ idNaFonte, primeiraConclusao }) => {
      const obra = obras.get(idNaFonte);
      return obra && primeiraConclusao ? [{ ...obra, mes: mesDaConclusao(primeiraConclusao, fuso) }] : [];
    });
  // Concluir de novo um título que já tinha contado completa no dia da última primeira conclusão, como na tela de Quests.
  const completadaEm = (contaram: ItemComId[]) => new Date(Math.max(...contaram.map(({ primeiraConclusao }) => Date.parse(primeiraConclusao!)), contaram.length === 0 ? agora.getTime() : 0));

  return {
    quests: dasQuests.map(({ quest, contaram }) => ({
      titulo: tituloDaQuest(quest),
      xp: xp.quests.get(quest.id)!,
      midia: quest.midia,
      quantidade: quest.quantidade,
      ano: null,
      obras: naTela(contaram),
      fato: fatoDaQuest(quest.terminaEm, completadaEm(contaram), fuso),
      proximo: CRIAR_OUTRA_QUEST,
    })),
    metas: dasMetas.map(({ meta, contaram }) => ({
      titulo: tituloDaMeta(meta),
      xp: xp.metas.get(meta.id)!,
      midia: meta.midia,
      quantidade: meta.quantidade,
      ano: meta.ano,
      obras: naTela(contaram),
      fato: fatoDaMeta(meta, paginas.get(meta.ano) ?? 0, completadaEm(contaram), fuso),
      proximo: criarASeguinte(meta, todasAsMetas, { agora, fuso }),
    })),
  };
}

async function lerQuests(supabase: Cliente, ids: string[]) {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from("side_quests").select("id, midia, quantidade, dias, criada_em, termina_em").in("id", ids).order("criada_em");
  if (error) console.error("[Quests] não deu para ler as quests completadas", { codigo: error.code });
  return (data ?? []).map(({ id, midia, quantidade, dias, criada_em, termina_em }) => ({
    id: String(id),
    midia: midia as Midia | null,
    quantidade: Number(quantidade),
    dias: Number(dias),
    criadaEm: String(criada_em),
    terminaEm: String(termina_em),
    desistidaEm: null,
  }));
}

/** Todas as metas de quem entrou: a completada e, para o convite, a do ano que vem. */
async function lerMetas(supabase: Cliente) {
  const { data, error } = await supabase.from("metas_anuais").select("id, midia, quantidade, ano, comeca_em, termina_em").order("ano");
  if (error) console.error("[Metas] não deu para ler as metas completadas", { codigo: error.code });
  return (data ?? []).map(({ id, midia, quantidade, ano, comeca_em, termina_em }) => ({
    id: String(id),
    midia: midia as Midia,
    quantidade: Number(quantidade),
    ano: Number(ano),
    comecaEm: String(comeca_em),
    terminaEm: String(termina_em),
  }));
}

/** O título e a capa de cada item, pelo id na fonte. */
async function lerObras(supabase: Cliente, itens: ItemComId[]): Promise<Map<string, Omit<ObraDoPremio, "mes">>> {
  if (itens.length === 0) return new Map();
  const ids = [...new Set(itens.map(({ idNaFonte }) => idNaFonte))];
  const { data, error } = await supabase.from("itens_do_backlog").select("id_na_fonte, midia, titulo, autoria, capa").in("id_na_fonte", ids);
  if (error) console.error("[Quests] não deu para ler os títulos que contaram", { codigo: error.code });
  return new Map(
    (data ?? []).map(({ id_na_fonte, midia, titulo, autoria, capa }) => [String(id_na_fonte), { id: String(id_na_fonte), midia: midia as Midia, titulo: String(titulo), autoria, capa }]),
  );
}
