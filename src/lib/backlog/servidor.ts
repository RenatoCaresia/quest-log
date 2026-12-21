// O backlog no banco (QL-03). Só roda no servidor: usa a sessão dos cookies, e o RLS do
// banco garante que cada pessoa só mexe no próprio backlog (supabase/tests/database/).
import { ordemDaRetomada } from "@/domain/backlog/retomada";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import type { NoBacklogDaBusca } from "@/lib/busca/rota";
import { adicionarMedindoOXp, mudarItemMedindoOXp, type MudancaDeXp } from "@/lib/progressao/servidor";
import type { NumerosDoProgresso } from "@/lib/progresso/numeros";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { itemParaGravar, resultadoDeAdicionar, type RespostaDeAdicionar } from "./adicionar";
import { backlogDaBusca } from "./na-busca";
import { COLUNAS_DA_LISTA, itemDaLinha, type ItemDoBacklog, type LinhaDoBacklog } from "./lista";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

const TABELA = "itens_do_backlog";

/**
 * Adiciona como "Quero" ou já com outro status (17/12/2026), com os números do progresso que vieram da
 * fonte e o XP que isso deu. Se já estava lá (um toque duplo, outra aba), devolve o status de lá.
 */
export async function adicionar(
  supabase: Cliente,
  resultado: ResultadoDaBusca,
  status: StatusDoItem = "quero",
  numeros: NumerosDoProgresso | null = null,
): Promise<RespostaDeAdicionar> {
  const item = itemParaGravar(resultado);
  const { erro: error, xp } =
    status === "quero"
      ? { erro: (await supabase.from(TABELA).insert(item)).error, xp: undefined }
      : await adicionarMedindoOXp(supabase, item, { status, ...numeros });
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
  return { resultado: "adicionado", xp };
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

/** O status e o progresso de cada resultado da busca que já está no backlog, numa consulta só. */
export async function consultarBacklogDaBusca(supabase: Cliente, ids: string[]): Promise<NoBacklogDaBusca> {
  const { data, error } = await supabase.from(TABELA).select(COLUNAS_DA_LISTA).in("id_na_fonte", ids);
  if (error) throw new Error(`o backlog não respondeu (${error.code})`);
  return backlogDaBusca(((data ?? []) as LinhaDoBacklog[]).map(itemDaLinha));
}

/** O backlog de quem entrou, do mais recente para o mais antigo; null se o banco não respondeu. */
export async function listarBacklog(supabase: Cliente): Promise<ItemDoBacklog[] | null> {
  // A API corta respostas grandes. A data pode empatar, por isso cada página
  // usa também o identificador único por pessoa. Só a primeira pede o total.
  const tamanho = 500;
  const itens: ItemDoBacklog[] = [];
  let total: number | null = null;
  do {
    const inicio = itens.length;
    const { data, error, count } = await supabase
      .from(TABELA)
      .select(COLUNAS_DA_LISTA, inicio === 0 ? { count: "exact" } : {})
      .order("adicionado_em", { ascending: false })
      .order("id_na_fonte", { ascending: true })
      .range(inicio, inicio + tamanho - 1);
    if (error) {
      console.error("[Backlog] não deu para listar", { codigo: error.code });
      return null;
    }
    if (!data?.length) break;
    total ??= count;
    itens.push(...(data as LinhaDoBacklog[]).map(itemDaLinha));
    if (total === null && data.length < tamanho) break;
  } while (total === null || itens.length < total);
  return itens;
}

/**
 * Quantos eventos de progresso o Início lê para achar o último avanço de cada item em andamento.
 * Os mais recentes vêm primeiro: um item que não aparece neles avançou antes de todos esses, e
 * vale a data do início ou da retomada dele.
 */
const EVENTOS_PARA_A_RETOMADA = 500;

/**
 * Os itens em andamento do Início (QL-08, o Início em lista de 14/12/2026): do começado, retomado
 * ou avançado por último para o mais antigo, até `limite`. A ordem vem de todos os que estão em
 * andamento, antes do limite. O avanço é o último progresso salvo (eventos_de_progresso): abrir a
 * ficha, favoritar ou dar nota não mudam a ordem. null se o banco não respondeu.
 */
export async function listarEmAndamento(supabase: Cliente, limite: number): Promise<ItemDoBacklog[] | null> {
  const { data, error } = await supabase.from(TABELA).select(COLUNAS_DA_LISTA).eq("status", "em_andamento");
  if (error) {
    console.error("[Backlog] não deu para listar o que está em andamento", { codigo: error.code });
    return null;
  }
  const itens = ((data ?? []) as LinhaDoBacklog[]).map(itemDaLinha);
  if (itens.length <= 1) return itens;

  const eventos = await supabase
    .from("eventos_de_progresso")
    .select("id_na_fonte, criado_em")
    .in(
      "id_na_fonte",
      itens.map((item) => item.id),
    )
    .order("criado_em", { ascending: false })
    .limit(EVENTOS_PARA_A_RETOMADA);
  // Sem os eventos, o Início abre na ordem do início ou da retomada, em vez de falhar.
  if (eventos.error) console.error("[Backlog] não deu para ler os avanços do que está em andamento", { codigo: eventos.error.code });
  const ultimosAvancos: Record<string, string> = {};
  for (const evento of (eventos.data ?? []) as { id_na_fonte: string; criado_em: string }[]) {
    ultimosAvancos[evento.id_na_fonte] ??= evento.criado_em;
  }
  return ordemDaRetomada(itens, ultimosAvancos).slice(0, limite);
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

/** Quantos itens de quem entrou estão em Quero: o Início sem nada em andamento convida a começar um; null se o banco falhou. */
export async function contarQuero(supabase: Cliente): Promise<number | null> {
  const { count, error } = await supabase
    .from(TABELA)
    .select("id_na_fonte", { count: "exact", head: true })
    .eq("status", "quero");
  if (error) {
    console.error("[Backlog] não deu para contar o que está em Quero", { codigo: error.code });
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

/**
 * Muda o status (QL-04). O banco confere a tabela de transições, grava desde quando e apaga a
 * nota ao desmarcar a conclusão. Ao começar, os números do progresso que vieram da fonte vão
 * junto (QL-10). Devolve o XP que a mudança deu (QL-05), ou null se ela não gravou.
 */
export async function mudarStatus(
  supabase: Cliente,
  idNaFonte: string,
  para: StatusDoItem,
  numeros: NumerosDoProgresso | null = null,
): Promise<MudancaDeXp | null> {
  return mudarItemMedindoOXp(supabase, idNaFonte, { status: para, ...numeros });
}

/**
 * Grava o progresso (QL-10). O banco confere os limites, a mídia e o status, e grava junto
 * quanto o progresso avançou no ano. Devolve o XP, como `mudarStatus`: o progresso não dá XP, mas
 * terminar uma temporada pode descobrir uma conquista (QL-06).
 */
export async function registrarProgresso(supabase: Cliente, idNaFonte: string, campos: CamposDoProgresso): Promise<MudancaDeXp | null> {
  return mudarItemMedindoOXp(supabase, idNaFonte, campos);
}

/** Dá ou troca a nota (QL-04). O banco aceita só de 1 a 10, e só em item concluído. Devolve o XP, como `mudarStatus`. */
export async function darNota(supabase: Cliente, idNaFonte: string, nota: number): Promise<MudancaDeXp | null> {
  return mudarItemMedindoOXp(supabase, idNaFonte, { nota });
}

/** Tira a sessão de um dia, no "Desfazer" do "Assisti de novo" (QL-06). Devolve se o banco respondeu. */
export async function desfazerVerDeNovo(supabase: Cliente, idNaFonte: string, dia: string): Promise<boolean> {
  const { error } = await supabase.rpc("desfazer_ver_de_novo", { item: idNaFonte, dia_da_sessao: dia });
  if (error) console.error("[Backlog] não deu para desfazer a sessão", { codigo: error.code });
  // Se ela já não estava lá (outra aba desfez), está como a pessoa pediu.
  return !error;
}

/**
 * Grava o dia que a pessoa disse para o status de agora (QL-04). Não passa por `mudar_item`: a data
 * não dá nem tira XP. O banco confere o status, o primeiro dia e que não é depois de hoje no fuso da
 * conta. Devolve se deu certo.
 */
export async function mudarData(supabase: Cliente, idNaFonte: string, data: string): Promise<boolean> {
  const mudado = await supabase.from(TABELA).update({ data_do_status: data }).eq("id_na_fonte", idNaFonte).select("id_na_fonte");
  if (mudado.error) console.error("[Backlog] não deu para mudar a data do status", { codigo: mudado.error.code });
  // Sem erro e sem linha: o item não é de quem pediu (o RLS não deixa nem achar).
  return !mudado.error && (mudado.data ?? []).length === 1;
}

/** Marca ou desmarca o favorito (QL-04), em qualquer status. */
export async function marcarFavorito(supabase: Cliente, idNaFonte: string, favorito: boolean): Promise<boolean> {
  const { data, error } = await supabase.from(TABELA).update({ favorito }).eq("id_na_fonte", idNaFonte).select("id_na_fonte");
  if (error) console.error("[Backlog] não deu para mudar o favorito", { codigo: error.code });
  // Sem erro e sem linha: o item não é de quem pediu (o RLS não deixa nem achar).
  return !error && (data ?? []).length === 1;
}
