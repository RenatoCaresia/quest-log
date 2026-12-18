// A data do status é da pessoa (QL-04, docs/features/ql-04-backlog.feature): a ficha, o card e o
// filtro "Concluídos em" mostram o dia que ela disse. O XP, as quests, as metas, as conquistas e a
// ordem do Início continuam no dia do registro, e por isso não passam por aqui.
import { diaNoFuso } from "@/domain/datas";

/** O dia que o item mostra, como "2024-03-03": o que a pessoa disse ou, sem ele, o do registro. */
export function diaDoStatus(item: { statusDesde: string; dataDoStatus: string | null }, fuso: string): string {
  return item.dataDoStatus ?? diaNoFuso(new Date(item.statusDesde), fuso);
}

/** A primeira data que vale. */
export const PRIMEIRO_DIA = "1900-01-01";

/** Um dia que existe, escrito "2024-03-03", de 1º de janeiro de 1900 a hoje. */
export function dataVale(data: string, hoje: string): boolean {
  return diaQueExiste(data) && data >= PRIMEIRO_DIA && data <= hoje;
}

/** "2026-02-29" não existe: lido como data, ele vira outro dia, ou nenhum. */
function diaQueExiste(data: string): boolean {
  const instante = new Date(`${data}T00:00:00Z`);
  return !Number.isNaN(instante.getTime()) && instante.toISOString().slice(0, 10) === data;
}

const UM_DIA = 86_400_000;
const SEIS_SEMANAS = 6 * 7;

/** Só o dia: as contas são em UTC, sem horário de verão no caminho. */
const diaDe = (instante: number) => new Date(instante).toISOString().slice(0, 10);

/** O mês mais perto que ainda vale: de janeiro de 1900 ao de hoje. */
function mesQueVale(mes: string, hoje: string): string {
  const [primeiro, ultimo] = [PRIMEIRO_DIA.slice(0, 7), hoje.slice(0, 7)];
  return mes < primeiro ? primeiro : mes > ultimo ? ultimo : mes;
}

/**
 * As casas de um mês ("2024-03") no calendário, de domingo a sábado: os dias dele, e null nas casas
 * vazias. São sempre seis semanas, para a janela não mudar de altura ao trocar de mês.
 */
export function diasDoMes(mes: string): (string | null)[] {
  const primeiro = new Date(`${mes}-01`);
  return Array.from({ length: SEIS_SEMANAS }, (_, casa) => {
    const dia = diaDe(primeiro.getTime() + (casa - primeiro.getUTCDay()) * UM_DIA);
    return dia.startsWith(mes) ? dia : null;
  });
}

/** O mês vizinho, sem passar de janeiro de 1900 nem do mês de hoje. */
export function mudarDeMes(mes: string, passo: -1 | 1, hoje: string): string {
  const destino = new Date(`${mes}-01`);
  destino.setUTCMonth(destino.getUTCMonth() + passo);
  return mesQueVale(diaDe(destino.getTime()).slice(0, 7), hoje);
}

/** O mesmo mês em outro ano; no ano de agora, no máximo o mês de hoje. */
export function mesNoAno(mes: string, ano: number, hoje: string): string {
  return mesQueVale(`${ano}-${mes.slice(5)}`, hoje);
}

/** As setas do teclado: o dia de destino, ou o mesmo, se o destino não vale. */
export function andarNosDias(dia: string, passo: number, hoje: string): string {
  const destino = diaDe(Date.parse(dia) + passo * UM_DIA);
  return dataVale(destino, hoje) ? destino : dia;
}
