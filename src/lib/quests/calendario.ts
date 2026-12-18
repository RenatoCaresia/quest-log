import type { Relogio } from "@/domain/backlog/texto-do-status";
import { diaNoFuso, diasQueFaltam, PRAZO_DA_QUEST, ultimoDiaDeUmaNovaQuest } from "@/domain/quests/side-quests";

type Dia = { data: string; numero: number; prazo: number | null };
type Mes = { titulo: string; dias: Dia[] };

const nomeDoMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

/** O primeiro mês começa na semana de hoje, para os 30 dias iniciais caberem juntos.
 * Depois de achar hoje no fuso da conta, só avançamos datas civis, sem somar horas locais. */
export function mesesDoPrazo(relogio: Relogio): Mes[] {
  const hoje = diaNoFuso(relogio.agora, relogio.fuso);
  const fim = ultimoDiaDeUmaNovaQuest(relogio, PRAZO_DA_QUEST.maximo);
  const meses: Mes[] = [];
  const inicio = new Date(hoje);

  while (inicio.toISOString().slice(0, 10) <= fim) {
    const domingo = new Date(inicio);
    domingo.setUTCDate(inicio.getUTCDate() - inicio.getUTCDay());
    const faltam = diasQueFaltam(relogio, domingo.toISOString().slice(0, 10));

    const dias = Array.from({ length: 6 * 7 }, (_, posicao) => {
      const dia = new Date(domingo);
      dia.setUTCDate(domingo.getUTCDate() + posicao);
      const prazo = faltam + posicao + 1;
      return {
        data: dia.toISOString().slice(0, 10),
        numero: dia.getUTCDate(),
        prazo: prazo >= PRAZO_DA_QUEST.minimo && prazo <= PRAZO_DA_QUEST.maximo ? prazo : null,
      };
    });

    meses.push({ titulo: nomeDoMes.format(inicio), dias });
    inicio.setUTCMonth(inicio.getUTCMonth() + 1, 1);
  }
  return meses;
}
