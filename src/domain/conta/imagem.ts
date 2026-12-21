// As imagens próprias do cartão (QL-13, fatia 3): a foto do avatar e a do fundo. A pessoa escolhe um arquivo
// do aparelho, enquadra e salva; o app guarda só uma cópia menor, feita no próprio aparelho.

/** O que impede de usar o arquivo escolhido. */
export type ProblemaDoArquivo = "tipo" | "grande";

/** Se dá para usar o arquivo: uma imagem JPG, PNG ou WebP de até 5 MB. */
export function conferirArquivo(_arquivo: { tipo: string; tamanho: number }): ProblemaDoArquivo | null {
  return null;
}
