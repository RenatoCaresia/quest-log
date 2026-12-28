// Quem vê o quê (QL-12, 26/12/2026): o banco decide, e isto só escreve a regra dele. O cartão público é o de
// resenhas.pessoa (20261223200253_avaliacoes_publicas.sql), e o que os amigos veem, o de social.cartao e
// social.visivel (20261223210000_fotos_para_os_outros.sql e 20261222160000_notificacoes_e_conversas.sql).
import type { QuemVe } from "@/domain/conta/fotos";
import type { CartaoNaTela } from "./imagens";

/** As escolhas de "Quem vê minha atividade?", em Privacidade. */
export type AtividadeVisivel = { amigos: boolean; obras: boolean; notas: boolean; quests: boolean; conquistas: boolean; favoritos: boolean };

/** O cartão como um visitante o recebe: a foto vira a inicial, o fundo próprio vira a fita, e o título é o do nível. */
export function cartaoPublico(cartao: CartaoNaTela): CartaoNaTela & { nome: string } {
  return {
    ...cartao,
    nome: cartao.nome ?? cartao.usuario ?? "Pessoa do Quest Log",
    avatar: cartao.avatar === "imagem" ? null : cartao.avatar,
    fundo: cartao.fundo === "imagem" ? "fita" : cartao.fundo,
    titulo: null,
    imagemDoAvatar: null,
    imagemDoFundo: null,
  };
}

type Dados = {
  /** Quantas avaliações e comentários a pessoa publicou. null se o banco não respondeu. */
  publicadas: number | null;
  temUsuario: boolean;
  atividade: AtividadeVisivel | null;
  /** Quem vê a foto em uso no cartão. undefined sem foto. */
  foto?: QuemVe | null;
  /** Quem não descobriu nenhuma conquista não lê essa palavra (QL-06). */
  temConquistas: boolean;
};

const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/** O que cada um vê hoje, para "Quem vê o quê" em Minha conta. */
export function quemVeOQue({ publicadas, temUsuario, atividade, foto, temConquistas }: Dados): Record<QuemVe, string[]> {
  return {
    todos: [
      publicadas === 0
        ? "Nada ainda. Quando você publicar uma avaliação ou um comentário, eles e o seu cartão ficam abertos."
        : "As avaliações e os comentários que você publicou, e o seu cartão.",
      ...(temUsuario ? ["Quem tem conta também acha você na busca de amigos e vê o seu nome, o @ e o avatar."] : []),
      ...(foto === "todos" ? ["A sua foto aparece só para quem tem conta."] : []),
    ],
    amigos: [oQueOsAmigosVeem(atividade, temConquistas), ...(foto === "amigos" ? ["A sua foto também."] : [])],
    eu: ["O seu diário, a página atual, o último episódio visto e o seu e-mail.", ...(foto === "eu" || foto === null ? ["A sua foto também."] : [])],
  };
}

function oQueOsAmigosVeem(atividade: AtividadeVisivel | null, temConquistas: boolean): string {
  if (!atividade) return "O seu cartão e o que você deixou em Privacidade.";
  const nomes: [keyof AtividadeVisivel, string[]][] = [
    ["obras", ["obras iniciadas e concluídas"]],
    ["notas", ["notas"]],
    ["quests", ["quests"]],
    ["conquistas", temConquistas ? ["conquistas", "níveis"] : ["níveis"]],
    ["favoritos", ["favoritos"]],
  ];
  const visiveis = nomes.flatMap(([parte, escritos]) => (atividade.amigos && atividade[parte] ? escritos : []));
  return visiveis.length ? `O seu cartão e a sua atividade: ${lista.format(visiveis)}.` : "Só o seu cartão. A sua atividade está escondida.";
}
