// O histórico do Perfil (QL-13, fatia 8): os marcos da pessoa, prontos para a tela. Critérios em
// docs/features/ql-13-perfil.feature. As regras estão em src/domain/perfil/historico.ts.
import type { Raridade } from "@/domain/conquistas/descobertas";
import { diaNoFuso, type Relogio } from "@/domain/datas";
import { marcosDasObras, niveisAlcancados, nomeDoDia, porDia, type ItemDoHistorico, type ParcelaDeXp } from "@/domain/perfil/historico";
import { tituloDoNivel } from "@/domain/progressao/nivel";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import type { Midia } from "@/lib/busca/resultado";
import type { Descoberta } from "@/lib/conquistas/servidor";
import { NOME_DA_RARIDADE } from "@/lib/conquistas/tela";
import { tituloDaQuest, xp, type QuestDeQuemEntrou } from "@/lib/quests/tela";
import { tituloDaMeta, type MetaDeQuemEntrou } from "@/lib/quests/tela-das-metas";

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

/** O que a pessoa fez com cada mídia, da primeira vez e de novo. */
const FEZ: Record<Midia, { umaVez: string; deNovo: string }> = {
  filme: { umaVez: "Assistiu ao filme", deNovo: "Assistiu de novo" },
  serie: { umaVez: "Terminou a série", deNovo: "Assistiu de novo" },
  livro: { umaVez: "Leu o livro", deNovo: "Leu de novo" },
  jogo: { umaVez: "Finalizou o jogo", deNovo: "Jogou de novo" },
};

/**
 * O histórico inteiro, do dia mais recente ao mais antigo. As obras ficam no dia que a pessoa disse; o que o app deu,
 * no dia em que deu. No mesmo instante, a obra vem antes do que ela rendeu.
 */
export function historicoNaTela(dados: DadosDoHistorico, relogio: Relogio): DiaDoHistorico[] {
  const quando = (em: string) => ({ dia: diaNoFuso(new Date(em), relogio.fuso), em });
  const obras = new Map(dados.obras.map((obra) => [obra.id, obra]));
  const daObra = (id: string) => {
    // Os marcos saem destas mesmas obras; uma vez de novo de outra obra não tem o que mostrar.
    const obra = obras.get(id);
    return obra ? [{ midia: obra.midia, titulo: obra.titulo, obra: { id, midia: obra.midia, capa: obra.capa } }] : [];
  };
  const linhas: LinhaDoHistorico[] = [
    ...marcosDasObras(dados.obras, relogio.fuso).flatMap(({ tipo, id, dia, em, nota }) =>
      daObra(id).map(({ midia, titulo, obra }) => ({ chave: `${tipo}:${id}`, tipo, dia, em, titulo, detalhe: tipo === "nota" ? "Deu a nota" : FEZ[midia].umaVez, obra, nota })),
    ),
    ...dados.deNovo.flatMap(({ id, dia, em }) =>
      daObra(id).map(({ midia, titulo, obra }) => ({ chave: `de_novo:${id}:${dia}`, tipo: "de_novo" as const, dia, em, titulo, detalhe: FEZ[midia].deNovo, obra, nota: null })),
    ),
    ...dados.descobertas.map(({ id, nome, raridade, em }) => ({
      chave: `conquista:${id}`, tipo: "conquista" as const, ...quando(em), titulo: nome, detalhe: `Conquista ${NOME_DA_RARIDADE[raridade].uma}`, raridade,
    })),
    ...dados.quests.flatMap((quest) => completada("quest", quest, tituloDaQuest(quest), quando)),
    ...dados.metas.flatMap((meta) => completada("meta", meta, `${tituloDaMeta(meta)} em ${meta.ano}`, quando)),
    ...niveisAlcancados(dados.xp).map(({ nivel, em }) => ({
      chave: `nivel:${nivel}`, tipo: "nivel" as const, ...quando(em), titulo: `Nível ${nivel}`, detalhe: `Subiu de nível · ${tituloDoNivel(nivel)}`, nivel,
    })),
    { chave: "entrada", tipo: "entrada", ...quando(dados.criadaEm), titulo: "Você entrou no Quest Log", detalhe: "Sua história começa aqui", nivel: 1 },
  ];
  return porDia(linhas).map(({ dia, linhas: doDia }) => ({ dia, nome: nomeDoDia(dia, relogio), linhas: doDia }));
}

/** A linha de uma quest ou de uma meta, só se ela está completada agora. */
function completada(
  tipo: "quest" | "meta",
  { id, midia, andamento: { completadaEm, recompensa } }: Pick<QuestDeQuemEntrou, "id" | "midia" | "andamento"> | Pick<MetaDeQuemEntrou, "id" | "midia" | "andamento">,
  titulo: string,
  quando: (em: string) => { dia: string; em: string },
): LinhaDoHistorico[] {
  if (completadaEm === null) return [];
  return [{ chave: `${tipo}:${id}`, tipo, ...quando(completadaEm), titulo, detalhe: `${tipo === "quest" ? "Quest completada" : "Meta alcançada"} · +${xp(recompensa ?? 0)}`, midia }];
}
