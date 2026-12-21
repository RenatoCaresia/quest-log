import type { CenaDaDescoberta, Estado, Momento, Partitura, Trecho } from "@/lib/conquistas/partitura";

export type PremioDaCena = { tipo: "quest" | "meta"; quantidade: number; xp: number };
export type CenaDasRecompensas = Omit<CenaDaDescoberta, "premios"> & { premios: PremioDaCena[] };
export type MomentoDaCena =
  | Momento
  | { em: number; tipo: "abrir" | "palco"; premio: number }
  | { em: number; tipo: "cai"; titulo: number; dura: number }
  | { em: number; tipo: "pousa"; titulo: number }
  | { em: number; tipo: "trimestre"; qual: number }
  | { em: number; tipo: "falta" }
  | { em: number; tipo: "salto"; nota: number };
export type CenaDaAcao = Omit<Partitura, "momentos"> & { momentos: MomentoDaCena[]; palcos: { em: number; pousos: number[]; contar: Trecho }[] };
export type EstadoDaCena = Estado & { palco: number; titulos: number; xpDoPremio: number };

export function montarCena({ antes }: CenaDasRecompensas): CenaDaAcao {
  return { momentos: [], palcos: [], barra: [], niveis: [{ em: 0, nivel: 0 }], premiosDeAntes: antes, contar: null, auge: 0, fim: 99, notas: [], encaixes: [], puxadas: [] };
}
export function estadoDaCena(_: CenaDaAcao, __: number): EstadoDaCena {
  return { xp: 0, nivel: 0, premios: 0, palco: 0, titulos: 0, xpDoPremio: 0 };
}
