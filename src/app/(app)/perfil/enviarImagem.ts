import type { LugarDaImagem } from "@/domain/conta/imagem";
import { BALDE_DAS_IMAGENS } from "@/lib/conta/balde-das-imagens";
import { criarClienteDoNavegador } from "@/lib/supabase/navegador";
import { prepararEnvioDaImagem } from "./acoes";

/**
 * Envia a cópia de uma imagem nova para a pasta da conta e devolve o caminho dela, ou null se não deu. O
 * servidor escolhe o caminho e dá uma licença que vale uma vez; o arquivo vai direto do aparelho para o
 * Storage, que confere o tipo e o tamanho de novo.
 */
export async function enviarImagem(lugar: LugarDaImagem, copia: Blob): Promise<string | null> {
  const licenca = await prepararEnvioDaImagem(lugar).catch(() => null);
  if (!licenca) return null;
  const { error } = await criarClienteDoNavegador()
    .storage.from(BALDE_DAS_IMAGENS)
    .uploadToSignedUrl(licenca.caminho, licenca.token, copia, { contentType: "image/jpeg" });
  return error ? null : licenca.caminho;
}
