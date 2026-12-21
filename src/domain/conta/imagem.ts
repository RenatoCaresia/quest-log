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

/** O pedaço da imagem que aparece: o ponto do centro, em % da largura e da altura, e o zoom. */
export type Enquadramento = { x: number; y: number; zoom: number };

/** A imagem recém-importada aparece inteira, pelo meio. */
export const ENQUADRAMENTO_INICIAL: Enquadramento = { x: 50, y: 50, zoom: 1 };

export const ZOOM_MINIMO = 1;
export const ZOOM_MAXIMO = 3;

const entre = (menor: number, valor: number, maior: number) => Math.min(maior, Math.max(menor, valor));

/** Move o pedaço que aparece, sem passar da borda da imagem. */
export function moverImagem(enquadramento: Enquadramento, dx: number, dy: number): Enquadramento {
  return { ...enquadramento, x: entre(0, enquadramento.x + dx, 100), y: entre(0, enquadramento.y + dy, 100) };
}

/** Muda o zoom, de 1 (a imagem inteira) a 3. */
export function mudarZoom(enquadramento: Enquadramento, zoom: number): Enquadramento {
  return { ...enquadramento, zoom: entre(ZOOM_MINIMO, zoom, ZOOM_MAXIMO) };
}

/** Onde a imagem vai: o avatar, redondo e pequeno, ou o fundo do cartão, largo. */
export type LugarDaImagem = "avatar" | "fundo";

/** O lado maior da cópia, em pixels: o bastante para o cartão numa tela de alta densidade. */
export const LADO_MAXIMO: Record<LugarDaImagem, number> = { avatar: 512, fundo: 1600 };

/** As medidas da cópia que o app guarda, sem aumentar uma imagem pequena. */
export function medidasDaCopia(medidas: { largura: number; altura: number }, lugar: LugarDaImagem): { largura: number; altura: number } {
  const escala = Math.min(1, LADO_MAXIMO[lugar] / Math.max(medidas.largura, medidas.altura));
  return { largura: Math.round(medidas.largura * escala), altura: Math.round(medidas.altura * escala) };
}

/** Uma imagem guardada: o caminho no balde, dentro da pasta da conta, e o pedaço que aparece. */
export type ImagemPropria = Enquadramento & { caminho: string };

/** O caminho de uma imagem nova: a pasta da conta, o lugar e um nome que não se repete. */
export function caminhoDaImagem(usuarioId: string, lugar: LugarDaImagem, id: string): string {
  return `${usuarioId}/${lugar}-${id}.jpg`;
}

/** Se o caminho é de uma imagem desta conta, para este lugar. O que vem da tela não escolhe a conta. */
export function ehCaminhoDaConta(caminho: string, usuarioId: string, lugar: LugarDaImagem): boolean {
  const [pasta, nome, ...resto] = caminho.split("/");
  return pasta === usuarioId && resto.length === 0 && new RegExp(`^${lugar}-${UUID}\\.jpg$`).test(nome ?? "");
}

const UUID = "[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}";

/** As imagens guardadas de uma conta: a do avatar e a do fundo, mesmo quando o cartão usa um desenho. */
export type ImagensDaConta = { imagemDoAvatar: ImagemPropria | null; imagemDoFundo: ImagemPropria | null };

/** Os caminhos que saem do balde depois de salvar: os das imagens trocadas ou apagadas. */
export function imagensParaApagar(antes: ImagensDaConta, depois: ImagensDaConta): string[] {
  const ficam = new Set([depois.imagemDoAvatar?.caminho, depois.imagemDoFundo?.caminho]);
  return [antes.imagemDoAvatar?.caminho, antes.imagemDoFundo?.caminho].filter((caminho): caminho is string => caminho !== undefined && !ficam.has(caminho));
}
