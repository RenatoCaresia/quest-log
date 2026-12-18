// O que a tela da busca escreve sobre os resultados (QL-02, docs/features/ql-02-busca.feature).
import { nomeDoStatus, type StatusDoItem } from "@/domain/backlog/status";
import type { RespostaDoEmAlta } from "./emAlta";
import type { Midia, ResultadoDaBusca } from "./resultado";

/** A nota no selo redondo da capa: "4,3", ou "sem nota" com menos de 5 avaliações. */
export function notaNaCapa(nota: number | null): string {
  if (nota === null) return "sem nota";
  return nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** A linha embaixo do título: autor ou estúdio e o ano, com o que a fonte informar. */
export function detalheDaCapa({ autoria, ano }: Pick<ResultadoDaBusca, "autoria" | "ano">): string {
  return [autoria, ano].filter((parte) => parte !== null).join(" · ");
}

/**
 * O título original de um livro que aparece em português, na prévia e na ficha: "Título original:
 * The Name of the Wind". Null quando é o mesmo.
 */
export function linhaDoTituloOriginal({ midia, tituloOriginal }: Pick<ResultadoDaBusca, "midia" | "tituloOriginal">): string | null {
  return midia === "livro" && tituloOriginal ? `Título original: ${tituloOriginal}` : null;
}

/** As mídias por extenso, para os avisos: "filmes e séries", "jogos". */
export function midiasPorExtenso(midias: readonly Midia[]): string {
  return new Intl.ListFormat("pt-BR", { type: "conjunction" }).format(midias.map((midia) => PLURAIS[midia]));
}

const PLURAIS: Record<Midia, string> = { filme: "filmes", serie: "séries", jogo: "jogos", livro: "livros" };

/** O que o leitor de tela anuncia quando a busca termina. */
export function anuncioDaBusca(total: number): string {
  if (total === 0) return "Nenhuma fita encontrada";
  return total === 1 ? "1 fita encontrada" : `${total} fitas encontradas`;
}

/** Quantos resultados cada mídia tem, para os números dos filtros. */
export function contarPorMidia(resultados: readonly ResultadoDaBusca[]): Record<Midia, number> {
  const contagem: Record<Midia, number> = { filme: 0, serie: 0, jogo: 0, livro: 0 };
  for (const { midia } of resultados) contagem[midia]++;
  return contagem;
}

/** O filtro depois de tocar num deles: tocar no mesmo de novo volta a mostrar tudo (null). */
export function proximoFiltro(atual: Midia | null, tocado: Midia): Midia | null {
  return atual === tocado ? null : tocado;
}

/** O resumo ao lado dos filtros: "Tudo · 12 fitas" ou "Só livros · 3". */
export function resumoDaBusca(total: number, filtro: Midia | null, noFiltro: number): string {
  if (filtro) return `Só ${PLURAIS[filtro]} · ${noFiltro}`;
  return `Tudo · ${total} ${total === 1 ? "fita" : "fitas"}`;
}

const SINGULARES: Record<Midia, string> = { filme: "filme", serie: "série", jogo: "jogo", livro: "livro" };

/** A mídia em minúsculas, no singular: "filme", "série", "jogo", "livro". */
export function nomeDaMidia(midia: Midia): string {
  return SINGULARES[midia];
}

/** O que o número do selo conta: resultados na Busca, itens no Backlog. */
export type UnidadeDoFiltro = readonly [singular: string, plural: string];

/** O nome de um filtro para o leitor de tela, já que o número fica num selo só visual. */
export function rotuloDoFiltro(
  midia: Midia,
  quantos: number,
  foraDoAr: boolean,
  [singular, plural]: UnidadeDoFiltro = ["resultado", "resultados"],
): string {
  const nome = pluralComMaiuscula(midia);
  if (foraDoAr) return `${nome}: fora do ar agora`;
  return `${nome}: ${quantos} ${quantos === 1 ? singular : plural}`;
}

/** O aviso discreto quando uma fonte cai, ou null quando todas responderam. */
export function avisoForaDoAr(foraDoAr: readonly Midia[]): string | null {
  if (foraDoAr.length === 0) return null;
  if (foraDoAr.length === TODAS_AS_MIDIAS) return "Não deu para buscar agora. Confira a sua conexão.";
  return `Não conseguimos buscar ${midiasPorExtenso(foraDoAr)} agora. Mostrando o resto.`;
}

const TODAS_AS_MIDIAS = Object.keys(PLURAIS).length;

/**
 * A dica no fim da lista quando a Open Library responde sem nenhum livro: ela nem sempre tem a
 * edição brasileira, e o título original ou o autor acham o livro. Null quando há livro ou
 * quando a Open Library está fora do ar, que o aviso de fora do ar já explica.
 */
export function dicaDosLivros(
  resultados: readonly Pick<ResultadoDaBusca, "midia">[],
  foraDoAr: readonly Midia[],
): string | null {
  if (foraDoAr.includes("livro") || resultados.some(({ midia }) => midia === "livro")) return null;
  return "Não achou o livro? Busque pelo título original ou pelo nome do autor.";
}

/** O nome do botão "Adicionar" de uma capa. Começa pelo texto que se vê no botão. */
export function rotuloDoAdicionar({ titulo, midia }: Pick<ResultadoDaBusca, "titulo" | "midia">): string {
  return `Adicionar ${titulo} (${SINGULARES[midia]}) ao backlog`;
}

/** O selo da capa que já está no backlog, com o status atual: "No backlog · Lendo". */
export function seloDoBacklog(status: StatusDoItem, midia: Midia): string {
  return `No backlog · ${nomeDoStatus(status, midia)}`;
}

/** O nome do selo, que leva ao Backlog. Contém o texto do selo, como pede a WCAG 2.5.3. */
export function rotuloDoSelo({ titulo, midia }: Pick<ResultadoDaBusca, "titulo" | "midia">, status: StatusDoItem): string {
  return `${titulo} (${SINGULARES[midia]}), ${seloDoBacklog(status, midia).replace("No", "no")}: ver o backlog`;
}

/** O nome de uma linha da página do computador: o que se vê nela e o que acontece ao escolher. */
export function rotuloDaLinha(resultado: ResultadoDaBusca, status: StatusDoItem | null): string {
  const { titulo, midia, nota } = resultado;
  const estado = status ? seloDoBacklog(status, midia).replace("No", "no") : nota === null ? "sem nota" : `nota ${notaNaCapa(nota)}`;
  const partes = [titulo, SINGULARES[midia], detalheDaCapa(resultado), estado].filter(Boolean).join(", ");
  return `${partes}: ${status ? "abrir a ficha" : "ver na prévia"}`;
}

/** "14 resultados", em cima da lista do computador; "9 itens", no Backlog. */
export function quantosResultados(total: number, [singular, plural]: UnidadeDoFiltro = ["resultado", "resultados"]): string {
  return `${total} ${total === 1 ? singular : plural}`;
}

/** O nome da seta ao lado do "Adicionar" ou do selo, que abre os outros status (17/12/2026). */
export function rotuloDaSeta({ titulo, midia }: Pick<ResultadoDaBusca, "titulo" | "midia">, status: StatusDoItem | null): string {
  const nome = `${titulo} (${SINGULARES[midia]})`;
  return status ? `Mudar o status de ${nome}` : `Adicionar ${nome} com outro status`;
}

/** O aviso depois de adicionar, que o leitor de tela também anuncia. */
export function avisoDeAdicionado({ titulo, midia }: Pick<ResultadoDaBusca, "titulo" | "midia">, status: StatusDoItem): string {
  return `${titulo} entrou no backlog como ${nomeDoStatus(status, midia)}.`;
}

/** O aviso depois de mudar o status sem sair da Busca. */
export function avisoDeMudado({ titulo, midia }: Pick<ResultadoDaBusca, "titulo" | "midia">, status: StatusDoItem): string {
  return `${titulo} mudou para ${nomeDoStatus(status, midia)}.`;
}

/** Um pedaço do "Em alta" na tela: a fileira de uma mídia, ou o aviso no lugar das que falharam. */
export type BlocoDoEmAlta =
  | { tipo: "fileira"; midia: Midia; resultados: readonly ResultadoDaBusca[] }
  | { tipo: "aviso"; texto: string };

/**
 * O "Em alta" na ordem filmes, séries, jogos e livros (QL-11). O aviso fica no lugar das
 * fileiras que falharam, um só para as mídias vizinhas ("filmes e séries", quando o TMDB cai).
 */
export function blocosDoEmAlta(resposta: Pick<RespostaDoEmAlta, "fileiras" | "foraDoAr">): BlocoDoEmAlta[] {
  if (resposta.foraDoAr.length === TODAS_AS_MIDIAS) return [{ tipo: "aviso", texto: "Não deu para ver o que está em alta agora." }];
  const blocos: BlocoDoEmAlta[] = [];
  // As mídias fora do ar em seguida, esperando o aviso que vai no lugar delas.
  let semFonte: Midia[] = [];
  const avisarDasQueFaltaram = () => {
    if (semFonte.length === 0) return;
    blocos.push({ tipo: "aviso", texto: `Não deu para ver o que está em alta em ${midiasPorExtenso(semFonte)} agora.` });
    semFonte = [];
  };
  for (const midia of ORDEM_DAS_MIDIAS) {
    if (resposta.foraDoAr.includes(midia)) {
      semFonte.push(midia);
      continue;
    }
    avisarDasQueFaltaram();
    const fileira = resposta.fileiras.find((candidata) => candidata.midia === midia);
    if (fileira) blocos.push({ tipo: "fileira", midia, resultados: fileira.resultados });
  }
  avisarDasQueFaltaram();
  return blocos;
}

const ORDEM_DAS_MIDIAS = Object.keys(PLURAIS) as Midia[];

/** O título de uma fileira do "Em alta" ("Filmes") e o nome da lista para o leitor de tela. */
export function nomesDaFileira(midia: Midia): { titulo: string; lista: string } {
  const titulo = pluralComMaiuscula(midia);
  return { titulo, lista: `${titulo} em alta` };
}

/** "Filmes", "Séries", "Jogos", "Livros". */
function pluralComMaiuscula(midia: Midia): string {
  return PLURAIS[midia].charAt(0).toUpperCase() + PLURAIS[midia].slice(1);
}
