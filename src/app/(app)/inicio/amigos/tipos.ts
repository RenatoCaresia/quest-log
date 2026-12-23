import type { Cartao } from "@/domain/conta/cartao";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Raridade } from "@/domain/conquistas/descobertas";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

export type Obra = ResultadoDaBusca & { status: StatusDoItem | null };
/**
 * O cartão que outra pessoa vê. A imagem própria é só de quem a enviou (QL-13): aqui o avatar e o fundo podem
 * dizer "imagem", mas ela não vem junto, e a tela mostra a inicial e a fita virgem.
 */
export type Pessoa = Omit<Cartao, "imagemDoAvatar" | "imagemDoFundo"> & {
  chave: string;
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
  meuUsuario: string | null;
  atividades: Atividade[];
  ocultas: number;
  mais: boolean;
};
export type Acao = {
  tipo: "pedir" | "aceitar" | "recusar" | "cancelar" | "bloquear" | "desbloquear" | "remover"
    | "curtir" | "descurtir" | "comentar" | "excluir" | "ocultar" | "mostrar" | "denunciar"
    | "dispensar" | "restaurar" | "indicar" | "privacidade" | "reexibir";
  alvo?: string;
  texto?: string;
  spoiler?: boolean;
  obra?: string;
  preferencias?: Preferencias;
};
export type JanelaSocial =
  | { tipo: "pessoas" | "privacidade" | "enviadas" }
  | { tipo: "perfil" | "bloquear" | "remover" | "escolher"; pessoa: Pessoa }
  | { tipo: "opcoes" | "denunciar"; post: Atividade }
  | { tipo: "obra"; obra: Obra }
  | { tipo: "indicar"; obra: Obra; pessoa?: Pessoa };

export function nome(p: Pessoa) {
  return p.nome || (p.usuario ? "@" + p.usuario : "Pessoa do Quest Log");
}
