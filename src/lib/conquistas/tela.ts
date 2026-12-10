// O que a tela mostra de cada conquista (QL-06): o nome, a regra, a cor e o desenho da placa.
// As regras estão em docs/regras-do-jogo.md (Conquistas); a placa é o formato A do wireframe do
// Perfil, escolhido pelo Renato em 01/12/2026 (docs/identidade-visual.md).
import { dataNoFuso, type Relogio } from "@/domain/backlog/texto-do-status";
import { CONQUISTAS, placar, type Conquista, type Historico, type Placar } from "@/domain/conquistas/conquistas";
import type { NomeDoIcone } from "@/lib/icones";

/** A cor da placa: a da mídia; as gerais em creme; a das notas na cor da estrela. */
export type CorDaConquista = "creme" | "filme" | "serie" | "livro" | "jogo" | "estrela";

export type ConquistaNaTela = {
  nome: string;
  /** O nível da conquista ("I"), que aparece no canto da placa. */
  nivel: string | null;
  regra: string;
  cor: CorDaConquista;
  /** O desenho da placa; o do Multiverso é próprio, com as quatro cores. */
  icone: NomeDoIcone | "multiverso";
};

/** As dez conquistas, na ordem das regras do jogo. */
export const CONQUISTAS_NA_TELA: Record<Conquista, ConquistaNaTela> = {
  "primeiro-passo": { nome: "Primeiro Passo", nivel: null, regra: "Concluir o primeiro item", cor: "creme", icone: "bandeira" },
  maratonista: { nome: "Maratonista", nivel: null, regra: "Concluir 3 itens em 7 dias corridos", cor: "creme", icone: "raio" },
  "cinefilo-1": { nome: "Cinéfilo", nivel: "I", regra: "Concluir 10 filmes", cor: "filme", icone: "claquete" },
  "seriador-1": { nome: "Seriador", nivel: "I", regra: "Concluir 5 séries", cor: "serie", icone: "tv" },
  "leitor-1": { nome: "Leitor", nivel: "I", regra: "Concluir 5 livros", cor: "livro", icone: "livro" },
  "zerador-1": { nome: "Zerador", nivel: "I", regra: "Concluir 5 jogos", cor: "jogo", icone: "controle" },
  multiverso: {
    nome: "Multiverso",
    nivel: null,
    regra: "Ter ao menos 1 filme, 1 série, 1 livro e 1 jogo concluídos",
    cor: "creme",
    icone: "multiverso",
  },
  critico: { nome: "Crítico", nivel: null, regra: "Avaliar 10 itens", cor: "estrela", icone: "estrela" },
  "missao-cumprida": { nome: "Missão Cumprida", nivel: null, regra: "Completar a primeira side quest", cor: "creme", icone: "mapa" },
  desapego: { nome: "Desapego", nivel: null, regra: "Abandonar um item pela primeira vez", cor: "creme", icone: "porta" },
};

/** Uma conquista no Perfil: desbloqueada, com a data; trancada, com o placar. */
export type ConquistaNoPerfil = {
  conquista: Conquista;
  /** "3 de dezembro", no fuso de quem usa; null quando trancada. */
  data: string | null;
  /** "4 / 10"; null quando desbloqueada. */
  placar: Placar | null;
};

/**
 * As dez conquistas, na ordem das regras do jogo (docs/features/ql-06-conquistas.feature,
 * "Desbloqueadas e trancadas"). O placar segue o estado atual do backlog.
 */
export function conquistasNoPerfil(
  desbloqueadas: ReadonlyMap<Conquista, string>,
  historico: Historico,
  relogio: Relogio,
): ConquistaNoPerfil[] {
  return CONQUISTAS.map((conquista) => {
    const em = desbloqueadas.get(conquista);
    return em === undefined
      ? { conquista, data: null, placar: placar(conquista, historico, relogio) }
      : { conquista, data: dataNoFuso(new Date(em), relogio), placar: null };
  });
}

/** "Cinéfilo I": o nome com o nível, como nas regras do jogo. */
export function nomeDaConquista(conquista: Conquista): string {
  const { nome, nivel } = CONQUISTAS_NA_TELA[conquista];
  return nivel ? `${nome} ${nivel}` : nome;
}
