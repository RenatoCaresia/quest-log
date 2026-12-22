// O histórico do Perfil (QL-13, fatia 8): os marcos da pessoa, prontos para a tela. Critérios em
// docs/features/ql-13-perfil.feature. As regras estão em src/domain/perfil/historico.ts.
import type { Raridade } from "@/domain/conquistas/descobertas";
import type { Relogio } from "@/domain/datas";
import type { ItemDoHistorico, ParcelaDeXp } from "@/domain/perfil/historico";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import type { Midia } from "@/lib/busca/resultado";
import type { Descoberta } from "@/lib/conquistas/servidor";
import type { QuestDeQuemEntrou } from "@/lib/quests/tela";
import type { MetaDeQuemEntrou } from "@/lib/quests/tela-das-metas";

/** Uma obra concluída, com a capa e a data da nota. */
export type ObraDoHistorico = ItemDoHistorico & Pick<ItemDoBacklog, "midia" | "titulo" | "capa">;

/** Uma vez em que a pessoa viu, leu ou jogou de novo, com o dia que o banco anotou. */
export type VezDeNovo = { id: string; dia: string; em: string };

/** Tudo de onde o histórico sai. Nada aqui é um registro próprio: o que foi desfeito some sozinho. */
export type DadosDoHistorico = {
  obras: readonly ObraDoHistorico[];
  deNovo: readonly VezDeNovo[];
  xp: readonly ParcelaDeXp[];
  descobertas: readonly Pick<Descoberta, "id" | "nome" | "raridade" | "em">[];
  quests: readonly QuestDeQuemEntrou[];
  metas: readonly MetaDeQuemEntrou[];
  /** Quando a conta foi criada. */
  criadaEm: string;
};

/** Uma linha do histórico, com o que a tela escreve e o que ela desenha. */
export type LinhaDoHistorico = { chave: string; dia: string; em: string | null; titulo: string; detalhe: string } & (
  | { tipo: "obra" | "de_novo" | "nota"; obra: Pick<ObraDoHistorico, "id" | "midia" | "capa">; nota: number | null }
  | { tipo: "conquista"; raridade: Raridade }
  | { tipo: "nivel" | "entrada"; nivel: number }
  | { tipo: "quest" | "meta"; midia: Midia | null }
);

export type DiaDoHistorico = { dia: string; nome: string; linhas: LinhaDoHistorico[] };

/** O histórico inteiro, por dia. */
export function historicoNaTela(dados: DadosDoHistorico, relogio: Relogio): DiaDoHistorico[] {
  void dados;
  void relogio;
  return [];
}
