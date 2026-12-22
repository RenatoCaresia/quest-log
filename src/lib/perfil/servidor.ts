// A trajetória, as metas e quests e o histórico do Perfil no banco (QL-13, fatias 5, 6 e 8). Só roda no servidor, com a sessão dos cookies: o
// banco mostra a cada pessoa só os próprios itens e o próprio progresso. As contas são as regras de
// src/domain/perfil/.
import { diaNoFuso, type Relogio } from "@/domain/datas";
import { anosDaConta, type ProgressoLido } from "@/domain/perfil/numeros";
import { conclusoes, statusPorMidia, type StatusPorMidia } from "@/domain/perfil/trajetoria";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { listarBacklog } from "@/lib/backlog/servidor";
import type { Descoberta } from "@/lib/conquistas/servidor";
import { questsDeQuemEntrou, type Cliente } from "@/lib/quests/servidor";
import { metasDeQuemEntrou, paginasLidasNosAnos } from "@/lib/quests/servidor-das-metas";
import { historicoNaTela, type DiaDoHistorico, type ObraDoHistorico } from "./historico";
import { metasEQuestsNaTela, type MetasEQuestsNaTela } from "./metas-e-quests";

/**
 * As metas e as quests de quem entrou, prontas para o Perfil, no instante e no fuso dados: naTela é null quando não
 * há nenhuma para mostrar. null se o banco não respondeu.
 */
export async function metasEQuestsDeQuemEntrou(supabase: Cliente, relogio: Relogio): Promise<{ naTela: MetasEQuestsNaTela | null } | null> {
  const [quests, lido] = await Promise.all([questsDeQuemEntrou(supabase, relogio.agora), metasDeQuemEntrou(supabase, relogio.agora)]);
  if (quests === null || lido === null) return null;
  // As páginas lidas só aparecem na meta de livros.
  const anosDeLivros = lido.metas.filter((meta) => meta.midia === "livro").map((meta) => meta.ano);
  const paginasPorAno = await paginasLidasNosAnos(supabase, anosDeLivros, relogio.fuso);
  return { naTela: metasEQuestsNaTela({ quests, metas: lido.metas, paginasPorAno }, relogio) };
}

/** Uma obra concluída, com o dia em que terminou ("2024-03-03"). */
export type ObraDaTrajetoria = Pick<ItemDoBacklog, "id" | "midia" | "titulo" | "capa" | "nota"> & { dia: string };

/** O que a tela precisa para mostrar qualquer período e mídia sem voltar ao servidor. */
export type TrajetoriaDeQuemEntrou = {
  /** O dia de hoje no fuso da conta. */
  hoje: string;
  /** Da mais recente para a mais antiga. */
  obras: ObraDaTrajetoria[];
  /** O backlog de agora, com as que ainda não terminaram. */
  status: StatusPorMidia;
  /** As páginas e os episódios registrados em cada ano da conta. */
  progresso: ({ ano: number } & ProgressoLido)[];
};

/** As páginas lidas e os episódios vistos de um ano, no fuso da conta. null se o banco não respondeu. */
async function progressoDoAno(supabase: Cliente, ano: number, fuso: string): Promise<({ ano: number } & ProgressoLido) | null> {
  const { data, error } = await supabase.rpc("progresso_do_ano", { ano, fuso });
  if (error) {
    console.error("[Perfil] não deu para ler o progresso do ano", { ano, codigo: error.code });
    return null;
  }
  const linha = Array.isArray(data) ? data[0] : data;
  return { ano, paginas: Number(linha?.paginas ?? 0), episodios: Number(linha?.episodios ?? 0) };
}

/**
 * A trajetória de quem entrou, no instante e no fuso dados. null se o banco não respondeu alguma
 * parte: melhor avisar do que mostrar um total pela metade.
 */
export async function trajetoriaDeQuemEntrou(supabase: Cliente, relogio: Relogio): Promise<TrajetoriaDeQuemEntrou | null> {
  const [itens, { data: usuario }] = await Promise.all([listarBacklog(supabase), supabase.auth.getUser()]);
  if (itens === null || !usuario.user) return null;

  // Desde sempre é a soma dos anos, desde o ano em que a conta foi criada (decidido em 14/12/2026).
  const anos = anosDaConta(new Date(usuario.user.created_at), relogio);
  const progresso = await Promise.all(anos.map((ano) => progressoDoAno(supabase, ano, relogio.fuso)));
  if (progresso.some((ano) => ano === null)) return null;

  return {
    hoje: diaNoFuso(relogio.agora, relogio.fuso),
    obras: conclusoes(itens, relogio.fuso).map(({ id, midia, titulo, capa, nota, dia }) => ({ id, midia, titulo, capa, nota, dia })),
    status: statusPorMidia(itens),
    progresso: progresso as ({ ano: number } & ProgressoLido)[],
  };
}

/** A API corta respostas grandes: cada leitura vai em páginas, até uma vir incompleta. null se o banco não respondeu. */
async function emPaginas<L>(
  oQue: string,
  pagina: (de: number, ate: number) => PromiseLike<{ data: unknown; error: { code: string } | null }>,
): Promise<L[] | null> {
  const tamanho = 500;
  const linhas: L[] = [];
  for (;;) {
    const { data, error } = await pagina(linhas.length, linhas.length + tamanho - 1);
    if (error) {
      console.error("[Perfil] não deu para ler o histórico", { oQue, codigo: error.code });
      return null;
    }
    const lidas = (data ?? []) as L[];
    linhas.push(...lidas);
    if (lidas.length < tamanho) return linhas;
  }
}

type LinhaDaObra = Pick<ObraDoHistorico, "midia" | "titulo" | "capa" | "nota" | "status"> & {
  id_na_fonte: string;
  status_desde: string;
  data_do_status: string | null;
  avaliado_em: string | null;
};

/**
 * O histórico de quem entrou, por dia, no instante e no fuso dados. As descobertas vêm de quem chama, que já as leu
 * para as conquistas. null se o banco não respondeu alguma parte: um histórico pela metade contaria outra história.
 */
export async function historicoDeQuemEntrou(supabase: Cliente, descobertas: readonly Descoberta[] | null, relogio: Relogio): Promise<DiaDoHistorico[] | null> {
  const [obras, deNovo, xp, quests, metas, { data: usuario }] = await Promise.all([
    emPaginas<LinhaDaObra>("obras", (de, ate) =>
      supabase
        .from("itens_do_backlog")
        .select("id_na_fonte, midia, titulo, capa, nota, status, status_desde, data_do_status, avaliado_em")
        .eq("status", "concluido")
        .order("id_na_fonte")
        .range(de, ate),
    ),
    emPaginas<{ id_na_fonte: string; dia: string; em: string }>("de novo", (de, ate) => supabase.rpc("vezes_de_novo").range(de, ate)),
    emPaginas<{ xp: number; criado_em: string }>("xp", (de, ate) => supabase.from("eventos_de_xp").select("xp, criado_em").order("id").range(de, ate)),
    questsDeQuemEntrou(supabase, relogio.agora),
    metasDeQuemEntrou(supabase, relogio.agora),
    supabase.auth.getUser(),
  ]);
  if (!obras || !deNovo || !xp || !descobertas || !quests || !metas || !usuario.user) return null;
  return historicoNaTela(
    {
      obras: obras.map(({ id_na_fonte, status_desde, data_do_status, avaliado_em, ...obra }) => ({
        ...obra, id: id_na_fonte, statusDesde: status_desde, dataDoStatus: data_do_status, avaliadoEm: avaliado_em,
      })),
      deNovo: deNovo.map(({ id_na_fonte, dia, em }) => ({ id: id_na_fonte, dia, em })),
      xp: xp.map((parcela) => ({ xp: parcela.xp, em: parcela.criado_em })),
      descobertas,
      quests,
      metas: metas.metas,
      criadaEm: usuario.user.created_at,
    },
    relogio,
  );
}
