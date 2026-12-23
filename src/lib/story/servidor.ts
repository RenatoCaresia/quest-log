// O que o card de story lê no servidor (QL-09): o item de quem entrou e a capa.
import { estrelasDoCard } from "@/domain/story/card";
import { buscarItem } from "@/lib/backlog/servidor";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { capaDoCard } from "./capa";
import type { DadosDoCard } from "./card";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/**
 * O card do item de quem entrou: "nao-achou" se o item não existe, é de outra pessoa ou não está
 * concluído; "falhou" se o banco não respondeu.
 */
export async function dadosDoCard(
  supabase: Cliente,
  idNaFonte: string,
): Promise<DadosDoCard | "nao-achou" | "falhou"> {
  const item = await buscarItem(supabase, idNaFonte);
  if (item === "falhou") return "falhou";
  if (item === null || item.status !== "concluido") return "nao-achou";

  return { titulo: item.titulo, midia: item.midia, capa: await capaDoCard(item.capa), estrelas: estrelasDoCard(item.nota) };
}

