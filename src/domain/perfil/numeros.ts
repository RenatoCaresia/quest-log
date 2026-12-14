// Os números do Perfil (QL-08, decididos em 14/12/2026): docs/features/ql-08-inicio-e-perfil.feature.
import type { Relogio } from "@/domain/backlog/texto-do-status";
import { STATUS, type StatusDoItem } from "@/domain/backlog/status";
import { concluidosNoAno, periodoDoAno } from "@/domain/quests/metas";
import { diaNoFuso, type ItemParaQuests } from "@/domain/quests/side-quests";
import type { Midia } from "@/lib/busca/resultado";

/** Um item do backlog como o Perfil conta: a mídia, o status, a primeira conclusão e a nota (de 1 a 10). */
export type ItemDoPerfil = ItemParaQuests & { nota: number | null };

/** Os números de uma mídia: o total no backlog, os concluídos, os concluídos no ano e a média das notas. */
export type NumerosDaMidia = { noBacklog: number; concluidos: number; concluidosNoAno: number; media: number | null };

/** Os números do Perfil no ano de hoje, no fuso de quem usa. */
export type NumerosDoPerfil = { ano: number; midias: Record<Midia, NumerosDaMidia>; status: Record<StatusDoItem, number> };

/**
 * A média das notas que a pessoa deu, em estrelas, com uma casa e a metade para cima (3,75 fica
 * 3,8). As notas vêm como o banco guarda, de 1 a 10 (cada ponto é meia estrela). null sem nenhuma.
 */
export function mediaDasNotas(notas: readonly number[]): number | null {
  if (notas.length === 0) return null;
  const soma = notas.reduce((total, nota) => total + nota, 0);
  // Em décimos de estrela: a soma em meias estrelas vezes 10, dividida por 2 por nota. A conta
  // começa em inteiros, para a metade exata (37,5) não virar 37,4999… e arredondar para baixo.
  return Math.round((soma * 10) / (2 * notas.length)) / 10;
}

/** Os números de cada mídia e de cada status, com os do ano de hoje. */
export function numerosDoPerfil(itens: readonly ItemDoPerfil[], relogio: Relogio): NumerosDoPerfil {
  const ano = Number(diaNoFuso(relogio.agora, relogio.fuso).slice(0, 4));
  const periodo = periodoDoAno(ano, relogio.fuso);
  const daMidia = (midia: Midia): NumerosDaMidia => {
    const desta = itens.filter((item) => item.midia === midia);
    return {
      noBacklog: desta.length,
      concluidos: desta.filter((item) => item.status === "concluido").length,
      // O ano de uma conclusão é o da primeira, como nas metas (QL-07).
      concluidosNoAno: concluidosNoAno({ midia, ...periodo }, desta),
      media: mediaDasNotas(desta.flatMap((item) => (item.nota === null ? [] : [item.nota]))),
    };
  };
  const doStatus = (status: StatusDoItem) => itens.filter((item) => item.status === status).length;
  return {
    ano,
    midias: { filme: daMidia("filme"), serie: daMidia("serie"), jogo: daMidia("jogo"), livro: daMidia("livro") },
    status: Object.fromEntries(STATUS.map((status) => [status, doStatus(status)])) as Record<StatusDoItem, number>,
  };
}

/** As páginas lidas e os episódios vistos de um período. */
export type ProgressoLido = { paginas: number; episodios: number };

/**
 * Os anos que o desde sempre soma: do ano em que a conta foi criada até o de hoje, no fuso de
 * quem usa (decidido em 14/12/2026, em docs/regras-do-jogo.md).
 */
export function anosDaConta(criadaEm: Date, relogio: Relogio): number[] {
  const anoNoFuso = (instante: Date) => Number(diaNoFuso(instante, relogio.fuso).slice(0, 4));
  const hoje = anoNoFuso(relogio.agora);
  // O relógio do servidor pode estar uns segundos atrás do Supabase: o ano de hoje sempre conta.
  const primeiro = Math.min(anoNoFuso(criadaEm), hoje);
  return Array.from({ length: hoje - primeiro + 1 }, (_, indice) => primeiro + indice);
}

/** As páginas e os episódios desde sempre: a soma dos anos da conta. */
export function progressoDesdeSempre(porAno: readonly ProgressoLido[]): ProgressoLido {
  return porAno.reduce((soma, ano) => ({ paginas: soma.paginas + ano.paginas, episodios: soma.episodios + ano.episodios }), { paginas: 0, episodios: 0 });
}
