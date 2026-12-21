import { dataDoDia, diaNoFuso, type Relogio } from "../datas";

/**
 * Desde quando a pessoa está no app (QL-13), no fuso dela: "3 de março de 2024", ou "hoje". O ano aparece
 * sempre, porque aqui ele é a notícia.
 */
export function desdeQuando(criadaEm: Date, relogio: Relogio): string {
  const dia = diaNoFuso(criadaEm, relogio.fuso);
  if (dia === diaNoFuso(relogio.agora, relogio.fuso)) return "hoje";
  const texto = dataDoDia(dia, relogio);
  const ano = dia.slice(0, 4);
  return texto.endsWith(ano) ? texto : `${texto} de ${ano}`;
}
