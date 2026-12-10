"use server";

// As Server Actions das side quests (QL-07). Cada uma é um endpoint público do app: a sessão vem
// dos cookies, e quem confere a quantidade, o prazo, a mídia e o limite de 3 ativas é o banco.
import { revalidatePath } from "next/cache";
import type { NovaSideQuest, ProblemaDaNovaQuest } from "@/domain/quests/side-quests";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { ERRO_DE_CRIAR, ERRO_DE_DESISTIR, MENSAGEM_DO_PROBLEMA } from "./tela";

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
