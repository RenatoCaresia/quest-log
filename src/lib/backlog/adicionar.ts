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
export function itemParaGravar(resultado: ResultadoDaBusca): ItemParaGravar {
  return {
    id_na_fonte: resultado.id,
    midia: resultado.midia,
    titulo: ate300(resultado.titulo),
    titulo_original: resultado.tituloOriginal && ate300(resultado.tituloOriginal),
    ano: resultado.ano,
    autoria: resultado.autoria && ate300(resultado.autoria),
    capa: resultado.capa,
  };
}

/** O banco recusa textos com mais de 300 letras: cortar é melhor que não deixar adicionar. */
const LIMITE_DOS_TEXTOS = 300;
const ate300 = (texto: string) => texto.slice(0, LIMITE_DOS_TEXTOS);
