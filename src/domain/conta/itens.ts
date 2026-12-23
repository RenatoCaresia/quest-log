import type { Midia } from "@/lib/busca/resultado";

/**
 * Os itens do Perfil que se ganham (QL-13, docs/regras-do-jogo.md, "Itens do Perfil"). Quem dá e guarda é o banco,
 * em public.condicoes_dos_itens, com a mesma lista; aqui ficam os nomes e o que a pessoa lê. Um item novo entra nos
 * dois lugares.
 */
export type Condicao = { como: "nivel"; nivel: number } | { como: "meta"; midia: Midia; minimo: number } | { como: "quests"; quantas: number };
export type Parte = "avatar" | "fundo" | "moldura" | "titulo";
export type ItemNaTela<P extends Parte = Parte> = { id: ItemAGanhar<P>; nome: string; ganho: boolean; /** De onde veio ou, trancado, o que falta. */ legenda: string };

const nivel = (n: number): Condicao => ({ como: "nivel", nivel: n });
const meta = (midia: Midia, minimo: number): Condicao => ({ como: "meta", midia, minimo });
const quests = (quantas: number): Condicao => ({ como: "quests", quantas });

export const ITENS_A_GANHAR = [
  { parte: "avatar", id: "fita", nome: "Fita", condicao: nivel(3) },
  { parte: "moldura", id: "carretel", nome: "Carretel", condicao: nivel(5) },
  { parte: "fundo", id: "locadora", nome: "Locadora", condicao: nivel(8) },
  { parte: "moldura", id: "neon", nome: "Neon", condicao: nivel(10) },
  { parte: "avatar", id: "fantasma", nome: "Fantasma", condicao: nivel(12) },
  { parte: "fundo", id: "farol", nome: "Farol", condicao: nivel(15) },
  { parte: "fundo", id: "fora-do-ar", nome: "Fora do ar", condicao: nivel(20) },
  { parte: "avatar", id: "foguete", nome: "Foguete", condicao: nivel(20) },
  { parte: "moldura", id: "ouro", nome: "Ouro", condicao: nivel(30) },
  { parte: "fundo", id: "sala-escura", nome: "Sala escura", condicao: meta("filme", 12) },
  { parte: "titulo", id: "primeira-fila", nome: "Primeira Fila", condicao: meta("filme", 12) },
  { parte: "fundo", id: "barras-de-cor", nome: "Barras de cor", condicao: meta("serie", 4) },
  { parte: "titulo", id: "so-mais-um-episodio", nome: "Só Mais Um Episódio", condicao: meta("serie", 4) },
  { parte: "fundo", id: "luz-de-leitura", nome: "Luz de leitura", condicao: meta("livro", 4) },
  { parte: "titulo", id: "rato-de-sebo", nome: "Rato de Sebo", condicao: meta("livro", 4) },
  { parte: "fundo", id: "fliperama", nome: "Fliperama", condicao: meta("jogo", 3) },
  { parte: "titulo", id: "ultima-ficha", nome: "Última Ficha", condicao: meta("jogo", 3) },
  { parte: "moldura", id: "pelicula", nome: "Película", condicao: quests(1) },
  { parte: "avatar", id: "projetor", nome: "Projetor", condicao: quests(10) },
] as const satisfies readonly { parte: Parte; id: string; nome: string; condicao: Condicao }[];

/** O id de um item que se ganha, de uma parte do cartão. */
export type ItemAGanhar<P extends Parte> = Extract<(typeof ITENS_A_GANHAR)[number], { parte: P }>["id"];

/** Se o que veio de fora é um item que se ganha, daquela parte do cartão. */
export function ehItemAGanhar<P extends Parte>(parte: P, valor: unknown): valor is ItemAGanhar<P> {
  return ITENS_A_GANHAR.some((item) => item.parte === parte && item.id === valor);
}

/** Um item como o banco guarda, "fundo:locadora", com o nome dele. null se ele não existe. */
export function lerItem(chave: string): { parte: Parte; nome: string } | null {
  const item = ITENS_A_GANHAR.find(({ parte, id }) => `${parte}:${id}` === chave);
  return item ? { parte: item.parte, nome: item.nome } : null;
}

const DA_MIDIA: Record<Midia, string> = { filme: "filmes", serie: "séries", livro: "livros", jogo: "jogos" };

function oQueFalta(condicao: Condicao, completadas: number): string {
  switch (condicao.como) {
    case "nivel":
      return `Chegue ao nível ${condicao.nivel}`;
    case "meta":
      return `Complete uma meta de ${condicao.minimo} ${DA_MIDIA[condicao.midia]} ou mais`;
    case "quests":
      return condicao.quantas === 1 ? "Complete uma quest" : `Complete ${condicao.quantas} quests · ${completadas} de ${condicao.quantas}`;
  }
}

function deOndeVeio(condicao: Condicao): string {
  switch (condicao.como) {
    case "nivel":
      return `Nível ${condicao.nivel}`;
    case "meta":
      return `Meta de ${DA_MIDIA[condicao.midia]}`;
    case "quests":
      return condicao.quantas === 1 ? "Primeira quest" : `${condicao.quantas} quests`;
  }
}

/** Os itens de uma parte do cartão, primeiro os ganhos ("fundo:farol") e depois os trancados. */
export function itensDaParte<P extends Parte>(parte: P, ganhos: readonly string[], completadas: number): ItemNaTela<P>[] {
  const itens = ITENS_A_GANHAR.filter((item) => item.parte === parte).map(({ id, nome, condicao }) => {
    const ganho = ganhos.includes(`${parte}:${id}`);
    return { id: id as ItemAGanhar<P>, nome, ganho, legenda: ganho ? deOndeVeio(condicao) : oQueFalta(condicao, completadas) };
  });
  return [...itens.filter((item) => item.ganho), ...itens.filter((item) => !item.ganho)];
}

/** Um aviso dos itens (fatia 10): o que dizer e o caminho até "Editar perfil", na parte do primeiro deles. */
export type AvisoDosItens = { texto: string; href: string };

const NOME_DA_PARTE: Record<Parte, string> = { avatar: "avatar", fundo: "fundo", moldura: "moldura", titulo: "título" };

const conhecidos = (chaves: readonly string[]) => ITENS_A_GANHAR.filter(({ parte, id }) => chaves.includes(`${parte}:${id}`));
const editarNaParte = (parte: Parte) => `/perfil?editar=${parte}`;

/** "Novo no seu perfil: fundo Sala escura e título "Primeira Fila"". null se não há o que dizer. */
export function novoNoPerfil(chaves: readonly string[]): AvisoDosItens | null {
  const itens = conhecidos(chaves);
  if (itens.length === 0) return null;
  const nomes = itens.map(({ parte, nome }) => `${NOME_DA_PARTE[parte]} ${parte === "titulo" ? `"${nome}"` : nome}`);
  const ultimo = nomes.pop();
  return { texto: `Novo no seu perfil: ${nomes.length > 0 ? `${nomes.join(", ")} e ${ultimo}` : ultimo}`, href: editarNaParte(itens[0].parte) };
}

/** Para os itens de antes dos avisos: só quantos são. null se não há nenhum. */
export function jaGanhouParaOPerfil(chaves: readonly string[]): AvisoDosItens | null {
  const itens = conhecidos(chaves);
  if (itens.length === 0) return null;
  return { texto: `Você já ganhou ${itens.length} ${itens.length === 1 ? "item" : "itens"} para o seu perfil`, href: editarNaParte(itens[0].parte) };
}

/** A parte pedida em "/perfil?editar=fundo". null se o endereço não pede nenhuma. */
export function parteDoEndereco(valor: string | null | undefined): Parte | null {
  return ITENS_A_GANHAR.find(({ parte }) => parte === valor)?.parte ?? null;
}

/** Os novos de uma parte do cartão. */
export function novosDaParte(parte: Parte, chaves: readonly string[]): string[] {
  return chaves.filter((chave) => chave.startsWith(`${parte}:`));
}
