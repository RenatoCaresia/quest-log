import type { Avatar } from "@/domain/conta/avatar";
import type { Midia } from "@/lib/busca/resultado";
import type { FotoDeOutro } from "@/lib/conta/foto-de-outro";

export type Pessoa = { chave: string; nome: string | null; usuario: string; avatar: Avatar | "imagem" | null; imagemDoAvatar?: FotoDeOutro | null };
export type Membro = Pessoa & { criador: boolean; aceito: boolean; feitos: number; andamento: boolean };
export type Obra = { id: string; titulo: string; capa: string | null; midia: Midia };
export type Fala = { id: string; autor: string; texto: string; spoiler: boolean; em: string };
export type Grupo = {
  id: string; nome: string; midia: Midia | "todas"; obra: Obra | null; criador: boolean; convite: boolean;
  estado: "espera" | "ativa" | "vencida" | "encerrada" | "concluida";
  dias: number; inicio: string | null; prazo: string | null; meta: number; feitos: number; xp: number; equipe: Membro[];
  mensagens: Fala[]; mudo: boolean; publicar: boolean; publicada: boolean;
};
export type Painel = {
  eu: string; usuario: string | null; privado: boolean; amigos: Pessoa[]; quests: Grupo[];
  fuso: string; agora: string; id?: string;
};
export type Nova = {
  acao: "criar"; amigos: string[]; midia: Grupo["midia"]; meta: number; dias: number; nome: string; obra?: string;
};
export type Pedido = Nova | { acao: "aceitar" | "recusar" | "sair" | "iniciar"; id: string }
  | { acao: "falar"; id: string; texto: string; spoiler: boolean }
  | { acao: "silenciar" | "publicar"; id: string; valor: boolean };
export type Alterar = (p: Pedido) => Promise<boolean>;
export type Buscar = (termo: string) => Promise<Obra[]>;
export const midias = { filme: "Filmes", serie: "Séries", livro: "Livros", jogo: "Jogos", todas: "Obras" };
export const nome = (p: Pessoa) => p.nome || "@" + p.usuario;
