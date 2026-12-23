// Quanto o meu gosto combina com o de um amigo (QL-14, docs/features/ql-14-compatibilidade.feature).

/** As notas dos dois para a mesma obra, de 1 a 10, em meias estrelas. */
export type ParDeNotas = { minha: number; dele: number };

export type Resultado =
  | { tipo: "combinam"; porcentagem: number }
  | { tipo: "opostos" }
  | { tipo: "mesma-nota" }
  | { tipo: "faltam"; quantos: number };

export type Comparacao = { emComum: number; parecidas: number; resultado: Resultado };

export const MINIMO_EM_COMUM = 0;

export function combinar(correlacao: number): Resultado {
  return { tipo: "combinam", porcentagem: correlacao };
}

export function notasParecidas(par: ParDeNotas): boolean {
  return par.minha === par.dele;
}

export function compararNotas(pares: ParDeNotas[]): Comparacao {
  return { emComum: pares.length, parecidas: 0, resultado: combinar(0) };
}
