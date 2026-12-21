import type { Midia } from "@/lib/busca/resultado";
import type { ObraDoPremio, PremioCompletado } from "./premio";

/** Só para os testes: títulos inventados que contaram para uma quest ou uma meta. */
export function obrasDeTeste(quantas: number, midia: Midia = "filme"): ObraDoPremio[] {
  return Array.from({ length: quantas }, (_, i) => ({ id: `${midia}-${i + 1}`, midia, titulo: `Título ${i + 1}`, autoria: null, capa: null, mes: i < quantas / 2 ? "março" : "dezembro" }));
}

/** Só para os testes: uma quest de um filme; com `ano`, uma meta. O teste diz o que muda. */
export function premioDeTeste(mudanca: Pick<PremioCompletado, "titulo" | "xp"> & Partial<PremioCompletado>): PremioCompletado {
  const quantidade = mudanca.quantidade ?? 1;
  return { midia: "filme", quantidade, ano: null, obras: obrasDeTeste(quantidade), fato: "9 dias antes do prazo", proximo: null, ...mudanca };
}
