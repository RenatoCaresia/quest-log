// O que a tela mostra das conquistas descobertas (QL-06, docs/features/ql-06-conquistas.feature,
// regra "o Perfil guarda só o que eu descobri"). Nada aqui diz quantas faltam, nem que existem outras.
import { dataNoFuso, diaNoFuso, type Relogio } from "@/domain/datas";
import { daMaisRecente, RARIDADES, type Raridade } from "@/domain/conquistas/descobertas";
import type { Descoberta, ObraDaDescoberta } from "./servidor";

/** Uma conquista que a ação acabou de descobrir. */
export type ConquistaDeAgora = Omit<Descoberta, "em">;

export const NOME_DA_RARIDADE: Record<Raridade, { uma: string; varias: string }> = {
  incomum: { uma: "Incomum", varias: "Incomuns" },
  rara: { uma: "Rara", varias: "Raras" },
  epica: { uma: "Épica", varias: "Épicas" },
  lendaria: { uma: "Lendária", varias: "Lendárias" },
};

/** Uma descoberta pronta para a tela, com a data e o XP já escritos. */
export type ConquistaNaTela = {
  id: string;
  nome: string;
  frase: string;
  raridade: Raridade;
  /** "+1.000 XP", o valor do dia em que foi descoberta. */
  xp: string;
  /** "3 de março", no fuso da conta. */
  data: string;
  obras: ObraDaDescoberta[];
};

/** As descobertas na ordem da coleção, da mais recente à mais antiga. */
export function colecaoNaTela(descobertas: readonly Descoberta[], relogio: Relogio): ConquistaNaTela[] {
  return daMaisRecente(descobertas).map(({ id, nome, frase, raridade, xp, obras, em }) => ({
    id,
    nome,
    frase,
    raridade,
    xp: `+${xp.toLocaleString("pt-BR")} XP`,
    data: dataNoFuso(new Date(em), relogio),
    obras,
  }));
}

/** "Ilha de Vidro" ou, quando a conquista pedia uma temporada, "Ilha de Vidro · Temporada 2". */
export function tituloDaObra({ titulo, temporada }: Pick<ObraDaDescoberta, "titulo" | "temporada">): string {
  return temporada === undefined ? titulo : `${titulo} · Temporada ${temporada}`;
}

/** Só o que a tela mostra de cada obra: o id da fonte fica no servidor. */
export function obrasNaTela(obras: readonly ObraDaDescoberta[]): ObraDaDescoberta[] {
  return obras.map(({ midia, titulo, temporada }) => ({ midia, titulo, ...(temporada !== undefined && { temporada }) }));
}

/** O título da telinha: "Conquista desbloqueada" ou "2 conquistas desbloqueadas". */
export function rotuloDaDescoberta(quantas: number): string {
  return quantas === 1 ? "Conquista desbloqueada" : `${quantas.toLocaleString("pt-BR")} conquistas desbloqueadas`;
}

/** "1 descoberta", ao lado do título da seção no Perfil. */
export function textoDaQuantidade(quantas: number): string {
  return `${quantas.toLocaleString("pt-BR")} ${quantas === 1 ? "descoberta" : "descobertas"}`;
}

/** O complemento da quantidade no Perfil: "3 delas em 2026". null sem nenhuma neste ano, no fuso da conta. */
export function textoDoAno(descobertas: readonly Pick<Descoberta, "em">[], relogio: Relogio): string | null {
  const anoDe = (instante: Date) => diaNoFuso(instante, relogio.fuso).slice(0, 4);
  const ano = anoDe(relogio.agora);
  const quantas = descobertas.filter(({ em }) => anoDe(new Date(em)) === ano).length;
  if (quantas === 0) return null;
  return descobertas.length === 1 ? `em ${ano}` : `${quantas.toLocaleString("pt-BR")} delas em ${ano}`;
}

/** O que a coleção diz acima da lista: "4 descobertas", "2 Incomuns" ou "Nenhuma Épica descoberta até agora". */
export function resumoDaColecao(quantas: number, raridade: Raridade | null): string {
  if (raridade === null) return textoDaQuantidade(quantas);
  const { uma, varias } = NOME_DA_RARIDADE[raridade];
  if (quantas === 0) return `Nenhuma ${uma} descoberta até agora`;
  return `${quantas.toLocaleString("pt-BR")} ${quantas === 1 ? uma : varias}`;
}

/** A raridade que o endereço pede. Uma que não existe vale como "todas". */
export function raridadeDoEndereco(parametros: Pick<URLSearchParams, "get">): Raridade | null {
  const pedida = parametros.get("raridade");
  return RARIDADES.find((raridade) => raridade === pedida) ?? null;
}

/** O endereço da coleção, com a raridade escolhida ou com todas. */
export function enderecoDaColecao(raridade: Raridade | null = null): string {
  return raridade === null ? "/perfil/conquistas" : `/perfil/conquistas?raridade=${raridade}`;
}
