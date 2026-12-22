import type { Comentario, Indicacao, Obra, Pessoa } from "./tipos";

export const categorias = {
  comentarios: "Comentários nas minhas atividades",
  respostas: "Respostas aos meus comentários",
  curtidas: "Curtidas",
  pedidos: "Pedidos de amizade",
  aceite: "Amizades aceitas",
  indicacoes: "Indicações de obras",
  grupos: "Quests em conjunto",
};
export type Categoria = keyof typeof categorias;
export type Evento = { id: string; acao: string; minha: boolean; autor: Pessoa; obra: Obra | null; titulo: string };
export type Aviso = {
  id: string;
  tipo: Categoria;
  grupo?: string;
  nome?: string;
  assunto?: "convite" | "aceite" | "inicio" | "conversa" | "conclusao";
  quando: string;
  quem: Pessoa[];
  lida: boolean;
  evento: Evento | null;
  indicacao: Indicacao | null;
};
export type Central = {
  config: Partial<Record<Categoria, boolean>>;
  agora: string;
  fuso: string;
  avisos: Aviso[];
  conversas: { evento: Evento; autor: Pessoa; meu: boolean; quando: string; texto: string }[];
  silencios: Evento[];
};
export type Mensagem = Comentario & { quando: string; para: string | null; gostei: boolean };
export type Conversa = Evento & { curtiram: Pessoa[]; respostas: Mensagem[] };
export type Pedido =
  | { tipo: "ler_avisos"; ate: string; chave?: string; evento?: string }
  | { tipo: "preferencia_aviso"; chave: Categoria; ativa: boolean }
  | { tipo: "silenciar" | "reativar" | "aceitar" | "recusar" | "excluir"; alvo: string }
  | { tipo: "responder"; alvo: string; texto: string; spoiler: boolean; para?: string }
  | { tipo: "gostar" | "desgostar"; alvo: string; comentario: string };
export type Gravar = (pedido: Pedido) => Promise<boolean>;

export function tempo(quando: string, agora: string) {
  const minutos = Math.floor((Date.parse(agora) - Date.parse(quando)) / 60_000);
  if (minutos < 1) return "agora";
  if (minutos < 60) return "há " + minutos + " min";
  if (minutos < 1440) return "há " + Math.floor(minutos / 60) + " h";
  return "há " + Math.floor(minutos / 1440) + " d";
}

// Usa o dia civil do perfil mesmo quando o navegador estiver em outro fuso.
export function agrupar(agora: string, fuso: string) {
  const formato = new Intl.DateTimeFormat("sv-SE", { timeZone: fuso, dateStyle: "short" });
  const dia = (iso: string) => Date.parse(formato.format(new Date(iso)));
  const hoje = dia(agora);
  return (quando: string) => {
    const dias = (hoje - dia(quando)) / 86_400_000;
    return dias === 0 ? "Hoje" : dias === 1 ? "Ontem" : "Anteriores";
  };
}
