import type { Cartao } from "@/domain/conta/cartao";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Raridade } from "@/domain/conquistas/descobertas";
import type { QuemVe } from "@/domain/conta/fotos";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import type { FotoDeOutro } from "@/lib/conta/foto-de-outro";

export type Obra = ResultadoDaBusca & { status: StatusDoItem | null };
/**
 * O cartão que outra pessoa vê. As fotos só vêm para quem pode vê-las (QL-13); para os outros, o banco manda o
 * cartão com a inicial e a fita virgem.
 */
export type Pessoa = Omit<Cartao, "imagemDoAvatar" | "imagemDoFundo"> & {
  chave: string;
  imagemDoAvatar?: FotoDeOutro | null;
  /** Só vem no cartão de um amigo. */
  imagemDoFundo?: FotoDeOutro | null;
  xp?: number;
  /** Os seis do Perfil, na ordem da pessoa. Só vêm no cartão de um amigo que os mostra. */
  favoritos?: Obra[] | null;
};
export type Comentario = { id: string; autor: Pessoa; texto: string; spoiler: boolean; meu: boolean };
export const FILTROS = ["Todas", "Obras", "Conquistas", "Quests"] as const;
export type Filtro = typeof FILTROS[number];
export type Atividade = {
  id: string;
  autor: Pessoa;
  acao: string;
  quando: string;
  obra?: Obra;
  nota?: number;
  temporada?: number;
  raridade?: Raridade;
  titulo?: string;
  nivel?: number;
  capas?: Obra[];
  curti: boolean;
  curtidas: number;
  respostas: Comentario[];
  total: number;
};
export type Indicacao = { id: string; pessoa: Pessoa; obra: Obra; texto: string };
export type Pessoal = { companhia: Record<string, Pessoa[]>; indicacoes: Indicacao[] };
export type Preferencias = { amigos: boolean; obras: boolean; notas: boolean; conquistas: boolean; quests: boolean; favoritos: boolean };
export type Comunidade = {
  amigos: Pessoa[];
  pedidos: Pessoa[];
  solicitados: Pessoa[];
  bloqueados: Pessoa[];
  enviadas: Indicacao[];
  preferencias: Preferencias;
  /** Quem vê as minhas fotos. null para quem já tinha uma foto e ainda não escolheu. */
  fotos: QuemVe | null;
  meuUsuario: string | null;
  atividades: Atividade[];
  ocultas: number;
  mais: boolean;
};
export type Acao = {
  tipo: "pedir" | "aceitar" | "recusar" | "cancelar" | "bloquear" | "desbloquear" | "remover"
    | "curtir" | "descurtir" | "comentar" | "excluir" | "ocultar" | "mostrar" | "denunciar"
    | "dispensar" | "restaurar" | "indicar" | "privacidade" | "reexibir" | "quem_ve_fotos" | "denunciar_foto";
  alvo?: string;
  texto?: string;
  spoiler?: boolean;
  obra?: string;
  preferencias?: Preferencias;
  quem?: QuemVe;
};
/** As abas do cartão de um amigo (QL-14). */
export const ABAS_DO_AMIGO = ["Perfil", "Compatibilidade"] as const;
export type AbaDoAmigo = typeof ABAS_DO_AMIGO[number];
export type JanelaSocial =
  | { tipo: "pessoas" | "privacidade" | "enviadas" }
  | { tipo: "perfil"; pessoa: Pessoa; aba?: AbaDoAmigo }
  | { tipo: "bloquear" | "remover" | "escolher" | "denunciar-foto"; pessoa: Pessoa }
  | { tipo: "opcoes" | "denunciar"; post: Atividade }
  | { tipo: "obra"; obra: Obra }
  | { tipo: "indicar"; obra: Obra; pessoa?: Pessoa };

export function nome(p: Pessoa) {
  return p.nome || (p.usuario ? "@" + p.usuario : "Pessoa do Quest Log");
}

/** Se quem está vendo recebeu alguma foto da pessoa: só aí há o que denunciar. */
export function mostraFoto(p: Pessoa) {
  return !!(p.imagemDoAvatar || p.imagemDoFundo);
}
