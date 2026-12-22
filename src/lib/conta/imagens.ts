// As imagens próprias do cartão no Supabase Storage (QL-13, fatia 3). O balde é privado, com uma pasta por
// conta, e as regras dele estão no banco (20261222140000_imagens_do_perfil.sql): cada pessoa envia, lê e
// apaga só na própria pasta. Tudo aqui roda com a sessão de quem entrou.
import type { Cartao } from "@/domain/conta/cartao";
import { caminhoDaImagem, type ImagemPropria, type LugarDaImagem } from "@/domain/conta/imagem";
import type { Cliente } from "@/lib/quests/servidor";
import { BALDE_DAS_IMAGENS } from "./balde-das-imagens";

/**
 * Por quanto tempo o endereço de uma imagem vale, em segundos. A página que ficar aberta mais que isso perde a
 * imagem até recarregar; um endereço que vaza deixa de abrir no dia seguinte.
 */
const VALIDADE_DO_ENDERECO = 12 * 60 * 60;

/** Uma imagem como a tela mostra: a guardada, com o endereço que expira. Vazio se o Storage não respondeu. */
export type ImagemNaTela = ImagemPropria & { url: string };

/** O cartão como a tela mostra, com os endereços das imagens. */
export type CartaoNaTela = Omit<Cartao, "imagemDoAvatar" | "imagemDoFundo"> & {
  imagemDoAvatar: ImagemNaTela | null;
  imagemDoFundo: ImagemNaTela | null;
};

/** A imagem que veio do banco, ou null. O banco já garante o formato; isto só dá o tipo. */
export function imagemGuardada(valor: unknown): ImagemPropria | null {
  if (!valor || typeof valor !== "object") return null;
  const { caminho, x, y, zoom } = valor as Record<string, unknown>;
  if (typeof caminho !== "string" || typeof x !== "number" || typeof y !== "number" || typeof zoom !== "number") return null;
  return { caminho, x, y, zoom };
}

/** As imagens do cartão com os endereços que expiram, numa chamada só. */
export async function comOsEnderecos(
  supabase: Cliente,
  imagens: { imagemDoAvatar: ImagemPropria | null; imagemDoFundo: ImagemPropria | null },
): Promise<{ imagemDoAvatar: ImagemNaTela | null; imagemDoFundo: ImagemNaTela | null }> {
  const caminhos = [imagens.imagemDoAvatar?.caminho, imagens.imagemDoFundo?.caminho].filter((caminho): caminho is string => !!caminho);
  const enderecos = new Map<string, string>();
  if (caminhos.length) {
    const { data, error } = await supabase.storage.from(BALDE_DAS_IMAGENS).createSignedUrls(caminhos, VALIDADE_DO_ENDERECO);
    if (error) console.error("[Conta] não deu para abrir as imagens do cartão", { mensagem: error.message });
    for (const assinado of data ?? []) if (assinado.path && assinado.signedUrl) enderecos.set(assinado.path, assinado.signedUrl);
  }
  const naTela = (imagem: ImagemPropria | null) => (imagem ? { ...imagem, url: enderecos.get(imagem.caminho) ?? "" } : null);
  return { imagemDoAvatar: naTela(imagens.imagemDoAvatar), imagemDoFundo: naTela(imagens.imagemDoFundo) };
}

/** Um lugar na pasta da conta para uma imagem nova, com a licença de enviar uma vez. null se o Storage recusou. */
export async function lugarParaEnviar(supabase: Cliente, usuarioId: string, lugar: LugarDaImagem): Promise<{ caminho: string; token: string } | null> {
  const caminho = caminhoDaImagem(usuarioId, lugar, crypto.randomUUID());
  const { data, error } = await supabase.storage.from(BALDE_DAS_IMAGENS).createSignedUploadUrl(caminho);
  if (error || !data) {
    console.error("[Conta] não deu para preparar o envio da imagem", { mensagem: error?.message });
    return null;
  }
  return { caminho, token: data.token };
}

/** Tira imagens do balde. false se o Storage não respondeu: elas ficam lá, sem aparecer em lugar nenhum. */
export async function apagarImagens(supabase: Cliente, caminhos: string[]): Promise<boolean> {
  if (!caminhos.length) return true;
  const { error } = await supabase.storage.from(BALDE_DAS_IMAGENS).remove(caminhos);
  if (error) console.error("[Conta] não deu para apagar imagens do cartão", { quantas: caminhos.length, mensagem: error.message });
  return !error;
}

/** Tira do balde todas as imagens da conta, antes de excluí-la: o banco não apaga os arquivos sozinho. */
export async function apagarTodasAsImagens(supabase: Cliente, usuarioId: string): Promise<boolean> {
  const { data, error } = await supabase.storage.from(BALDE_DAS_IMAGENS).list(usuarioId, { limit: 1000 });
  if (error) {
    console.error("[Conta] não deu para ver as imagens antes de excluir", { mensagem: error.message });
    return false;
  }
  return apagarImagens(
    supabase,
    data.map((arquivo) => `${usuarioId}/${arquivo.name}`),
  );
}

/** A imagem em texto, para ir dentro do arquivo dos dados. null se ela não abriu. */
export async function imagemEmTexto(supabase: Cliente, caminho: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BALDE_DAS_IMAGENS).download(caminho);
  if (error || !data) {
    console.error("[Conta] não deu para juntar uma imagem aos dados", { mensagem: error?.message });
    return null;
  }
  return `data:image/jpeg;base64,${Buffer.from(await data.arrayBuffer()).toString("base64")}`;
}
