// As imagens próprias do cartão (QL-13, fatia 3): a foto do avatar e a do fundo. A pessoa escolhe um arquivo
// do aparelho, enquadra e salva; o app guarda só uma cópia menor, feita no próprio aparelho.

/** Os tipos de arquivo que a pessoa pode escolher. */
export const TIPOS_DE_IMAGEM = ["image/jpeg", "image/png", "image/webp"] as const;

/** O maior arquivo que a pessoa pode escolher: 5 MB. A cópia que o app guarda é bem menor. */
export const TAMANHO_MAXIMO = 5 * 1024 * 1024;

/** O que impede de usar o arquivo escolhido. */
export type ProblemaDoArquivo = "tipo" | "grande";

/** Se dá para usar o arquivo: uma imagem JPG, PNG ou WebP de até 5 MB. */
export function conferirArquivo(arquivo: { tipo: string; tamanho: number }): ProblemaDoArquivo | null {
  if (!(TIPOS_DE_IMAGEM as readonly string[]).includes(arquivo.tipo)) return "tipo";
  if (arquivo.tamanho > TAMANHO_MAXIMO) return "grande";
  return null;
}
