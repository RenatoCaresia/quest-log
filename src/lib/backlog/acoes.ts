"use server";

// As Server Actions do backlog, que a tela chama. Cada uma é um endpoint público do app:
// a sessão vem dos cookies, e o banco recusa o que não for da própria pessoa.
import { revalidatePath } from "next/cache";
import { notaValida } from "@/domain/backlog/nota";
import { STATUS, type StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { ResultadoDeAdicionar } from "./adicionar";
import { adicionar, darNota, marcarFavorito, mudarStatus, tirar } from "./servidor";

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

/** Dá ou troca a nota pela página do item (QL-04). */
export async function darNotaAoItem(idNaFonte: string, nota: number): Promise<{ erro?: string }> {
  if (!notaValida(nota)) return { erro: ERRO_DA_NOTA };
  const deu = await darNota(await criarClienteDoServidor(), idNaFonte, nota);
  if (!deu) return { erro: ERRO_DA_NOTA };
  revalidatePath("/backlog", "layout");
  return {};
}

/** Marca ou desmarca o favorito, no card ou na página do item (QL-04). */
export async function marcarFavoritoDoItem(idNaFonte: string, favorito: boolean): Promise<{ erro?: string }> {
  if (typeof favorito !== "boolean") return { erro: ERRO_DO_FAVORITO };
  const deu = await marcarFavorito(await criarClienteDoServidor(), idNaFonte, favorito);
  if (!deu) return { erro: ERRO_DO_FAVORITO };
  revalidatePath("/backlog", "layout");
  return {};
}

const ERRO_DE_STATUS = "Não deu para mudar o status agora. Tente de novo.";
const ERRO_DA_NOTA = "Não deu para salvar a nota agora. Tente de novo.";
const ERRO_DO_FAVORITO = "Não deu para mudar o favorito agora. Tente de novo.";
