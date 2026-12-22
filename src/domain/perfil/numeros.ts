// A média das notas e o progresso por ano, que a trajetória do Perfil mostra (docs/features/ql-13-perfil.feature).
import { diaNoFuso, type Relogio } from "@/domain/datas";

/**
 * A média das notas que a pessoa deu, em estrelas, com uma casa e a metade para cima (3,75 fica
 * 3,8). As notas vêm como o banco guarda, de 1 a 10 (cada ponto é meia estrela). null sem nenhuma.
 */
export function mediaDasNotas(notas: readonly number[]): number | null {
  if (notas.length === 0) return null;
  const soma = notas.reduce((total, nota) => total + nota, 0);
  // Em décimos de estrela: a soma em meias estrelas vezes 10, dividida por 2 por nota. A conta
  // começa em inteiros, para a metade exata (37,5) não virar 37,4999… e arredondar para baixo.
  return Math.round((soma * 10) / (2 * notas.length)) / 10;
}

/** As páginas lidas e os episódios vistos de um período. */
export type ProgressoLido = { paginas: number; episodios: number };

/**
 * Os anos que o desde sempre soma: do ano em que a conta foi criada até o de hoje, no fuso de
 * quem usa (decidido em 14/12/2026, em docs/regras-do-jogo.md).
 */
export function anosDaConta(criadaEm: Date, relogio: Relogio): number[] {
  const anoNoFuso = (instante: Date) => Number(diaNoFuso(instante, relogio.fuso).slice(0, 4));
  const hoje = anoNoFuso(relogio.agora);
  // O relógio do servidor pode estar uns segundos atrás do Supabase: o ano de hoje sempre conta.
  const primeiro = Math.min(anoNoFuso(criadaEm), hoje);
  return Array.from({ length: hoje - primeiro + 1 }, (_, indice) => primeiro + indice);
}

/** As páginas e os episódios desde sempre: a soma dos anos da conta. */
export function progressoDesdeSempre(porAno: readonly ProgressoLido[]): ProgressoLido {
  return porAno.reduce((soma, ano) => ({ paginas: soma.paginas + ano.paginas, episodios: soma.episodios + ano.episodios }), { paginas: 0, episodios: 0 });
}
