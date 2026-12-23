import type { CartaoNaTela } from "@/lib/conta/imagens";
export type Autor = CartaoNaTela & { id: string; nome: string; meu: boolean; amigo: boolean; xp: number };
export type Linha = {
  id: string;
  obra: string;
  titulo: string;
  capa: string | null;
  autor: Autor;
  nota: number | null;
  texto: string;
  spoiler: boolean;
  criado: string;
  curtidas: number;
  curti: boolean;
  comentarios: number;
};
export type Pagina = { itens: Linha[]; mais: boolean };
export type Mural = Pagina & {
  total: number;
  media: number | null;
  notas: number;
  histograma: number[];
  minha: Linha | null;
};
export type Visita = Pagina & { perfil: Autor };
export type Conversa = Pagina & { conversa: Linha };
export type Filtro = "Todas" | "Amigos" | "Populares" | "Recentes";
export type Consulta = { obra: string; pagina?: number; filtro?: Filtro; perfil?: string; conversa?: string };
export type Acao =
  | {
      tipo: "publicar";
      obra: string;
      titulo: string;
      capa: string | null;
      nota: number | null;
      texto: string;
      spoiler: boolean;
      alvo?: string;
    }
  | { tipo: "comentar" | "editar"; alvo: string; texto: string; spoiler: boolean }
  | { tipo: "curtir"; alvo: string; valor: boolean }
  | { tipo: "excluir"; alvo: string }
  | { tipo: "denunciar"; alvo: string; motivo: string };
