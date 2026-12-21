export function biografiaDigitada(texto: string): { texto: string; sobram: number } {
  return { texto, sobram: 0 };
}

export function biografiaParaGuardar(texto: string): { biografia: string | null } | "longa" {
  return { biografia: texto };
}
