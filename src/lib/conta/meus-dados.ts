// O arquivo com tudo o que o app guarda de uma pessoa (QL-12). As linhas vêm da função meus_dados, no
// banco; aqui elas viram um arquivo que se lê sem conhecer as tabelas: a nota em estrelas, o título ao
// lado do id, e sem as partes vazias.

type Linha = Record<string, unknown>;

/** O que a função meus_dados devolve: uma lista por tabela. */
export type DadosDoBanco = {
  conta: { fuso: string | null };
  titulos: Linha[];
  sessoes: Linha[];
  temporadas_terminadas: Linha[];
  progresso: Linha[];
  xp: Linha[];
  side_quests: Linha[];
  metas_anuais: Linha[];
  conquistas: Linha[];
  conquistas_antigas: Linha[];
};

export type Dono = { email: string; criadaEm: string };
type Relogio = { agora: Date; fuso: string };

/** O nome do arquivo, com o dia de hoje no fuso da conta. */
export function nomeDoArquivo({ agora, fuso }: Relogio): string {
  return `${agora.getTime()}${fuso}`;
}

/** O conteúdo do arquivo. */
export function montarMeusDados(dono: Dono, banco: DadosDoBanco, relogio: Relogio): Linha {
  return { dono, banco, relogio };
}
