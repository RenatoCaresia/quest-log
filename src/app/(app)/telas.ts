import type { NomeDoIcone } from "@/lib/icones";
import type { Tela } from "@/lib/navegacao/barra";

type InfoDaTela = { nome: string; href: string; cor: string; icone: NomeDoIcone };

// Nome, endereço, cor e ícone de cada tela da barra. As cores são as das mídias mais o
// ametista do Perfil (docs/identidade-visual.md, seção "Fitas VHS").
export const INFO_DAS_TELAS: Record<Tela, InfoDaTela> = {
  inicio: { nome: "Início", href: "/inicio", cor: "var(--color-filme)", icone: "inicio" },
  backlog: { nome: "Backlog", href: "/backlog", cor: "var(--color-serie)", icone: "backlog" },
  busca: { nome: "Busca", href: "/busca", cor: "var(--color-jogo)", icone: "busca" },
  quests: { nome: "Quests", href: "/quests", cor: "var(--color-livro)", icone: "quests" },
  perfil: { nome: "Perfil", href: "/perfil", cor: "var(--color-ametista)", icone: "perfil" },
};
