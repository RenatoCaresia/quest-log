"use server";

import { revalidatePath } from "next/cache";
import { lerCompatibilidade, type Compatibilidade } from "@/lib/social/compatibilidade";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { Central, Conversa, Pedido } from "./central";
import type { Consulta, RespostaPublica } from "./descobrir";
import { FILTROS, type Acao, type Comunidade, type Filtro, type Obra, type Pessoa, type Pessoal } from "./tipos";

// A conta vem exclusivamente da sessão. O contrato de leitura pessoal não inclui o feed,
// nem comentários ou a lista de pessoas. Falhas sociais não impedem retomar uma obra.
async function consultar<T>(pedido: Record<string, unknown>): Promise<T | null> {
  try {
    const cliente = await criarClienteDoServidor();
    const { data, error } = await cliente.rpc("inicio_social", { pedido });
    if (error) return null;
    return data as T;
  } catch {
    return null;
  }
}

export async function lerPessoal(): Promise<Pessoal | null> {
  return consultar<Pessoal>({ tipo: "pessoal" });
}

export async function lerComunidade({ filtro, limite, comentarios }: { filtro: Filtro; limite: number; comentarios: number }) {
  if (!FILTROS.includes(filtro) || !Number.isSafeInteger(limite) || !Number.isSafeInteger(comentarios)) return null;
  return consultar<Comunidade>({ tipo: "feed", filtro, limite, comentarios });
}

export async function buscarPessoas(termo: string) {
  const q = termo.trim().replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(q)) return [];
  const pessoas = await consultar<Pessoa[]>({ tipo: "pessoas", texto: q });
  if (!pessoas) throw new Error("Não foi possível buscar.");
  return pessoas;
}

export async function buscarObras(termo: string) {
  const obras = await consultar<Obra[]>({ tipo: "catalogo", texto: termo.trim().slice(0, 100) });
  if (!obras) throw new Error("Não foi possível buscar.");
  return obras;
}

/** null se não deu para ler ou se a pessoa não é minha amiga (QL-14). */
export async function compararCom(alvo: string): Promise<Compatibilidade | null> {
  if (typeof alvo !== "string") return null;
  try {
    return await lerCompatibilidade(await criarClienteDoServidor(), alvo);
  } catch {
    return null;
  }
}

export async function agir(acao: Acao) {
  const deuCerto = (await consultar<boolean>({ ...acao })) === true;
  // O Perfil diz quem vê os favoritos e as fotos: muda com a privacidade, a primeira amizade e a última.
  if (deuCerto && ["privacidade", "quem_ve_fotos", "aceitar", "remover", "bloquear"].includes(acao.tipo)) revalidatePath("/perfil");
  // E Minha conta, no "Quem vê o quê".
  if (deuCerto && ["privacidade", "quem_ve_fotos"].includes(acao.tipo)) revalidatePath("/perfil/conta");
  return deuCerto;
}


export async function lerCentral() {
  return (await consultar<Central | false>({ tipo: "central" })) || null;
}

export async function lerConversa(alvo: string) {
  return consultar<Conversa | false>({ tipo: "conversa", alvo });
}

export async function agirNoSino(pedido: Pedido) {
  return (await consultar<boolean>({ ...pedido })) === true;
}


/** A sessão define o autor. Um ambiente sem a nova RPC continua com a busca exata. */
export async function descobrirAmigos({ tipo, valor }: Consulta): Promise<RespostaPublica | null> {
  if (!["busca", "detalhe", "convite", "sugestoes"].includes(tipo) || typeof valor !== "string" || valor.length > 60) {
    throw new Error("Consulta inválida.");
  }
  const cliente = await criarClienteDoServidor();
  const { data, error } = await cliente.rpc("descobrir_amigos", { pedido: { tipo, valor } });
  if (error?.code === "PGRST202" || error?.code === "42883") return null;
  if (error || !data) throw new Error("Não foi possível buscar.");
  return data as RespostaPublica;
}
