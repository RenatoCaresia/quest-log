"use server";

// As Server Actions do backlog, que a tela chama. Cada uma é um endpoint público do app:
// a sessão vem dos cookies, e o banco recusa o que não for da própria pessoa.
import { revalidatePath } from "next/cache";
import { STATUS, type StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { ResultadoDeAdicionar } from "./adicionar";
import { adicionar, mudarStatus, tirar } from "./servidor";

export async function adicionarAoBacklog(
  resultado: ResultadoDaBusca,
): Promise<{ resultado: ResultadoDeAdicionar; status?: StatusDoItem }> {
  return adicionar(await criarClienteDoServidor(), resultado);
}

export async function tirarDoBacklog(idNaFonte: string): Promise<boolean> {
  return tirar(await criarClienteDoServidor(), idNaFonte);
}

/** Muda o status pela página do item (QL-04) e atualiza a página e o Backlog. */
export async function mudarStatusDoItem(idNaFonte: string, para: StatusDoItem): Promise<{ erro?: string }> {
  // A tela só oferece as transições permitidas; quem chamar a ação por fora ainda passa pelo banco.
  if (!(STATUS as readonly string[]).includes(para)) return { erro: ERRO_DE_STATUS };
  const mudou = await mudarStatus(await criarClienteDoServidor(), idNaFonte, para);
  if (!mudou) return { erro: ERRO_DE_STATUS };
  revalidatePath("/backlog", "layout");
  return {};
}

const ERRO_DE_STATUS = "Não deu para mudar o status agora. Tente de novo.";
