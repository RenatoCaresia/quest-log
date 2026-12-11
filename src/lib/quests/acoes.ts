"use server";

// As Server Actions das side quests e das metas anuais (QL-07). Cada uma é um endpoint público do
// app: a sessão vem dos cookies, e quem confere as regras de cada uma é o banco.
import { revalidatePath } from "next/cache";
import type { NovaMeta, ProblemaDaNovaMeta } from "@/domain/quests/metas";
import type { NovaSideQuest, ProblemaDaNovaQuest } from "@/domain/quests/side-quests";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { ERRO_DE_CRIAR, ERRO_DE_DESISTIR, MENSAGEM_DO_PROBLEMA } from "./tela";
import { ERRO_DE_APAGAR_META, ERRO_DE_CRIAR_META } from "./tela-das-metas";

/** O que a tela recebe ao criar ou desistir: nada, se deu certo, ou o erro para mostrar. */
export type RespostaDaQuest = { erro?: string };

/** Cria uma side quest de quem entrou e atualiza a tela de Quests. */
export async function criarSideQuest(nova: NovaSideQuest): Promise<RespostaDaQuest> {
  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.rpc("criar_side_quest", { midia: nova.midia, quantidade: nova.quantidade, dias: nova.dias });
  if (error) {
    // O banco diz qual regra a quest quebrou: a tela explica do mesmo jeito que antes de enviar.
    const problema = error.message as ProblemaDaNovaQuest;
    if (error.code === "22023" && Object.hasOwn(MENSAGEM_DO_PROBLEMA, problema)) return { erro: MENSAGEM_DO_PROBLEMA[problema] };
    console.error("[Quests] não deu para criar a quest", { codigo: error.code });
    return { erro: ERRO_DE_CRIAR };
  }
  revalidatePath("/quests");
  return {};
}

/** Desiste de uma quest ativa de quem entrou: ela sai da tela, sem XP, e libera a vaga. */
export async function desistirDaSideQuest(id: string): Promise<RespostaDaQuest> {
  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.rpc("desistir_da_side_quest", { quest: id });
  if (error) {
    console.error("[Quests] não deu para desistir da quest", { codigo: error.code });
    return { erro: ERRO_DE_DESISTIR };
  }
  revalidatePath("/quests");
  return {};
}

/**
 * O que a tela recebe ao criar uma meta: nada, se deu certo; a regra que o banco recusou, para a
 * tela explicar com o que ela sabe ("Você já assistiu 5 filmes em 2026"); ou o erro para mostrar.
 */
export type RespostaDaMeta = { problema?: ProblemaDaNovaMeta; erro?: string };

const PROBLEMAS_DA_META: readonly string[] = ["ano", "ja-existe", "quantidade", "pedir-mais"] satisfies ProblemaDaNovaMeta[];

/** Cria uma meta anual de quem entrou e atualiza a tela de Quests. */
export async function criarMetaAnual(nova: NovaMeta): Promise<RespostaDaMeta> {
  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.rpc("criar_meta_anual", { midia: nova.midia, quantidade: nova.quantidade, ano: nova.ano });
  if (error) {
    if (error.code === "22023" && PROBLEMAS_DA_META.includes(error.message)) return { problema: error.message as ProblemaDaNovaMeta };
    console.error("[Metas] não deu para criar a meta", { codigo: error.code });
    return { erro: ERRO_DE_CRIAR_META };
  }
  revalidatePath("/quests");
  return {};
}

/** Apaga uma meta ativa de quem entrou: o lugar da mídia no ano fica livre, sem XP. */
export async function apagarMetaAnual(id: string): Promise<RespostaDaQuest> {
  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.rpc("apagar_meta_anual", { meta: id });
  if (error) {
    console.error("[Metas] não deu para apagar a meta", { codigo: error.code });
    return { erro: ERRO_DE_APAGAR_META };
  }
  revalidatePath("/quests");
  return {};
}
