// Adicionar um resultado da busca ao backlog (QL-03, docs/features/ql-03-adicionar.feature).
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

/** As colunas que o app pode gravar ao adicionar: só os dados da capa (o banco não aceita outras). */
export type ItemParaGravar = {
  id_na_fonte: string;
  midia: ResultadoDaBusca["midia"];
  titulo: string;
  titulo_original: string | null;
  ano: number | null;
  autoria: string | null;
  capa: string | null;
};

/** A cópia da capa que vai para o backlog. */
export function itemParaGravar(_resultado: ResultadoDaBusca): ItemParaGravar {
  return { id_na_fonte: "", midia: "filme", titulo: "", titulo_original: null, ano: null, autoria: null, capa: null };
}
