import { calcularNivel } from "../progressao/nivel";

/** Uma parcela do extrato de XP: positiva ao ganhar, negativa no estorno, com o instante da ação. */
export type ParcelaDeXp = { xp: number; em: string };

/** Um nível a que a pessoa chegou, e quando. */
export type NivelAlcancado = { nivel: number; em: string };

/**
 * Os níveis do histórico, do primeiro ao mais alto: cada um no dia em que a pessoa chegou a ele e não caiu mais. As
 * parcelas da mesma ação contam juntas, e uma ação que sobe dois níveis mostra só o mais alto. O nível 1 é de todos.
 */
export function niveisAlcancados(parcelas: readonly ParcelaDeXp[]): NivelAlcancado[] {
  const porAcao = new Map<number, ParcelaDeXp>();
  for (const { xp, em } of parcelas) {
    const instante = Date.parse(em);
    porAcao.set(instante, { em, xp: (porAcao.get(instante)?.xp ?? 0) + xp });
  }
  const alcancados: NivelAlcancado[] = [];
  let total = 0;
  for (const [, { xp, em }] of [...porAcao].sort(([a], [b]) => a - b)) {
    total += xp;
    const nivel = calcularNivel(Math.max(total, 0));
    while ((alcancados.at(-1)?.nivel ?? 1) > nivel) alcancados.pop();
    for (let novo = (alcancados.at(-1)?.nivel ?? 1) + 1; novo <= nivel; novo++) alcancados.push({ nivel: novo, em });
  }
  return alcancados.filter(({ em }, posicao) => em !== alcancados[posicao + 1]?.em);
}
