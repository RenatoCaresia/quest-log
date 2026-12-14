// O que o card de story lê no servidor (QL-09): o item de quem entrou e a capa.
import { estrelasDoCard } from "@/domain/story/card";
import { buscarItem } from "@/lib/backlog/servidor";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { DadosDoCard } from "./card";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** Quanto o card espera pela capa antes de sair sem ela. */
const ESPERA_DA_CAPA_MS = 4000;

/**
 * A capa como dados (data URL), para o card não depender da fonte na hora de desenhar. Se ela
 * não vier a tempo, ou não for uma imagem, o card sai sem capa, com o bloco da mídia.
 */
export async function capaEmDados(endereco: string | null, buscar: typeof fetch = fetch): Promise<string | null> {
  if (!endereco) return null;
  try {
    const resposta = await buscar(endereco, { signal: AbortSignal.timeout(ESPERA_DA_CAPA_MS) });
    const tipo = resposta.headers.get("content-type") ?? "";
    if (!resposta.ok || !/^image\/(jpeg|png|webp)/.test(tipo)) return null;
    const bytes = Buffer.from(await resposta.arrayBuffer());
    return `data:${tipo.split(";")[0]};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * O card do item de quem entrou: "nao-achou" se o item não existe, é de outra pessoa ou não está
 * concluído; "falhou" se o banco não respondeu.
 */
export async function dadosDoCard(
  supabase: Cliente,
  idNaFonte: string,
  buscar: typeof fetch = fetch,
): Promise<DadosDoCard | "nao-achou" | "falhou"> {
  const item = await buscarItem(supabase, idNaFonte);
  if (item === "falhou") return "falhou";
  if (item === null || item.status !== "concluido") return "nao-achou";

  return { titulo: item.titulo, midia: item.midia, capa: await capaEmDados(item.capa, buscar), estrelas: estrelasDoCard(item.nota) };
}

