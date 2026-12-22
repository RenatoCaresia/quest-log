// O próximo passo de uma obra em andamento, no Perfil (QL-13, docs/features/ql-13-perfil.feature, fatia 4).
import type { ProgressoDoItem } from "./progresso";
import type { Episodio } from "./serie";

export type PassoDaObra = { tipo: "episodio"; proximo: Episodio } | { tipo: "pagina" } | { tipo: "terminar" } | { tipo: "ficha" };

export function passoDaObra(progresso: ProgressoDoItem | null): PassoDaObra {
  void progresso;
  return { tipo: "ficha" };
}
