// O backlog no banco (QL-03). Só roda no servidor: usa a sessão dos cookies, e o RLS do
// banco garante que cada pessoa só mexe no próprio backlog (supabase/tests/database/).
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import type { NumerosDoProgresso } from "@/lib/progresso/numeros";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { itemParaGravar, resultadoDeAdicionar, type ResultadoDeAdicionar } from "./adicionar";
import { COLUNAS_DA_LISTA, itemDaLinha, type ItemDoBacklog, type LinhaDoBacklog } from "./lista";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

const TABELA = "itens_do_backlog";

/** Adiciona como "Quero". Se já estava lá (um toque duplo, outra aba), devolve o status de lá. */
export async function adicionar(
  supabase: Cliente,
  resultado: ResultadoDaBusca,
): Promise<{ resultado: ResultadoDeAdicionar; status?: StatusDoItem }> {
  const { error } = await supabase.from(TABELA).insert(itemParaGravar(resultado));
  const desfecho = resultadoDeAdicionar(error);
  if (desfecho === "falhou") {
    // Só o código do erro: nem o título nem quem adicionou vão para o log.
    console.error("[Backlog] não deu para adicionar", { codigo: error?.code });
    return { resultado: "falhou" };
  }
  if (desfecho === "ja_estava") {
    const { data } = await supabase.from(TABELA).select("status").eq("id_na_fonte", resultado.id).maybeSingle();
    return { resultado: "ja_estava", status: (data as { status: StatusDoItem } | null)?.status };
  }
  return { resultado: "adicionado" };
}

/** Tira do backlog (o "Desfazer"). Devolve se deu certo. */
export async function tirar(supabase: Cliente, idNaFonte: string): Promise<boolean> {
  const { error } = await supabase.from(TABELA).delete().eq("id_na_fonte", idNaFonte);
  if (error) console.error("[Backlog] não deu para tirar", { codigo: error.code });
  return !error;
}

/** O status de cada resultado da busca que já está no backlog de quem buscou. */
export async function statusNoBacklog(supabase: Cliente, ids: string[]): Promise<Record<string, StatusDoItem>> {
  const { data, error } = await supabase.from(TABELA).select("id_na_fonte, status").in("id_na_fonte", ids);
  if (error) throw new Error(`o backlog não respondeu (${error.code})`);
  const linhas = (data ?? []) as Pick<LinhaDoBacklog, "id_na_fonte" | "status">[];
  return Object.fromEntries(linhas.map((linha) => [linha.id_na_fonte, linha.status]));
}

/** O backlog de quem entrou, do mais recente para o mais antigo; null se o banco não respondeu. */
export async function listarBacklog(supabase: Cliente): Promise<ItemDoBacklog[] | null> {
  const { data, error } = await supabase.from(TABELA).select(COLUNAS_DA_LISTA).order("adicionado_em", { ascending: false });
  if (error) {
    console.error("[Backlog] não deu para listar", { codigo: error.code });
    return null;
  }
  return ((data ?? []) as LinhaDoBacklog[]).map(itemDaLinha);
}

/**
 * Os itens em andamento do Início (QL-08): do começado há mais tempo para o mais recente, até
 * `limite`. null se o banco não respondeu.
 */
export async function listarEmAndamento(supabase: Cliente, limite: number): Promise<ItemDoBacklog[] | null> {
  const { data, error } = await supabase
    .from(TABELA)
    .select(COLUNAS_DA_LISTA)
    .eq("status", "em_andamento")
    .order("status_desde", { ascending: true })
    .limit(limite);
  if (error) {
    console.error("[Backlog] não deu para listar o que está em andamento", { codigo: error.code });
    return null;
  }
  return ((data ?? []) as LinhaDoBacklog[]).map(itemDaLinha);
}

/** Quantos itens há no backlog de quem entrou, sem trazer os itens; null se o banco não respondeu. */
export async function contarBacklog(supabase: Cliente): Promise<number | null> {
  const { count, error } = await supabase.from(TABELA).select("id_na_fonte", { count: "exact", head: true });
  if (error) {
    console.error("[Backlog] não deu para contar", { codigo: error.code });
    return null;
  }
  return count ?? 0;
}

/** Quantos itens de quem entrou estão concluídos agora (S2-01, decisão de 09/12/2026); null se o banco falhou. */
export async function contarConcluidos(supabase: Cliente): Promise<number | null> {
  const { count, error } = await supabase
    .from(TABELA)
    .select("id_na_fonte", { count: "exact", head: true })
    .eq("status", "concluido");
  if (error) {
    console.error("[Backlog] não deu para contar os concluídos", { codigo: error.code });
    return null;
  }
  return count ?? 0;
}

/** Um item do backlog de quem entrou, pelo id da fonte; null se não existe (ou é de outra pessoa). */
export async function buscarItem(supabase: Cliente, idNaFonte: string): Promise<ItemDoBacklog | null | "falhou"> {
  const { data, error } = await supabase.from(TABELA).select(COLUNAS_DA_LISTA).eq("id_na_fonte", idNaFonte).maybeSingle();
  if (error) {
    console.error("[Backlog] não deu para abrir o item", { codigo: error.code });
    return "falhou";
  }
  return data ? itemDaLinha(data as LinhaDoBacklog) : null;
}

/** O progresso como vai para o banco, com os nomes das colunas (QL-10). null apaga, no Desfazer. */
export type CamposDoProgresso = {
  pagina?: number | null;
  total_de_paginas?: number | null;
  temporada?: number | null;
  episodio?: number | null;
  episodios_por_temporada?: readonly number[];
};

/** Grava o que mudou num item de quem entrou. Devolve se deu certo. */
async function atualizar(
  supabase: Cliente,
  idNaFonte: string,
  campos: ({ status: StatusDoItem } & Partial<NumerosDoProgresso>) | { nota: number } | { favorito: boolean } | CamposDoProgresso,
  oQue: string,
): Promise<boolean> {
  const { data, error } = await supabase.from(TABELA).update(campos).eq("id_na_fonte", idNaFonte).select("id_na_fonte");
  if (error) console.error(`[Backlog] não deu para mudar ${oQue}`, { codigo: error.code });
  // Sem erro e sem linha: o item não é de quem pediu (o RLS não deixa nem achar).
  return !error && (data ?? []).length === 1;
}

/**
 * Muda o status (QL-04). O banco confere a tabela de transições, grava desde quando e apaga a
 * nota ao desmarcar a conclusão. Ao começar, os números do progresso que vieram da fonte vão
 * junto (QL-10). Devolve se deu certo.
 */
export async function mudarStatus(
  supabase: Cliente,
  idNaFonte: string,
  para: StatusDoItem,
  numeros: NumerosDoProgresso | null = null,
): Promise<boolean> {
  return atualizar(supabase, idNaFonte, { status: para, ...numeros }, "o status");
}

/**
 * Grava o progresso (QL-10). O banco confere os limites, a mídia e o status, e grava junto
 * quanto o progresso avançou no ano. Devolve se deu certo.
 */
export async function registrarProgresso(supabase: Cliente, idNaFonte: string, campos: CamposDoProgresso): Promise<boolean> {
  return atualizar(supabase, idNaFonte, campos, "o progresso");
}

/** Dá ou troca a nota (QL-04). O banco aceita só de 1 a 10, e só em item concluído. */
export async function darNota(supabase: Cliente, idNaFonte: string, nota: number): Promise<boolean> {
  return atualizar(supabase, idNaFonte, { nota }, "a nota");
}

/** Marca ou desmarca o favorito (QL-04), em qualquer status. */
export async function marcarFavorito(supabase: Cliente, idNaFonte: string, favorito: boolean): Promise<boolean> {
  return atualizar(supabase, idNaFonte, { favorito }, "o favorito");
}
