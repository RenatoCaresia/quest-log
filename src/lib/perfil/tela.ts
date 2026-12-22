// O que a tela do Perfil escreve sobre a trajetória (QL-13, fatia 5): docs/features/ql-13-perfil.feature.
// As contas estão em src/domain/perfil/trajetoria.ts.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Periodo } from "@/domain/perfil/trajetoria";
import type { ProgressoLido } from "@/domain/perfil/numeros";
import type { Midia } from "@/lib/busca/resultado";
import { nomeDaMidia, notaNaCapa } from "@/lib/busca/tela";
import { nomeDoLugar } from "@/lib/quests/tela-das-metas";

/** "2.400", como o app escreve. */
export const numero = (valor: number) => valor.toLocaleString("pt-BR");

/** A ordem das mídias no Perfil, como nas metas: filmes, séries, livros e jogos. */
export const MIDIAS_DO_PERFIL: readonly Midia[] = ["filme", "serie", "livro", "jogo"];

const contar = (quantas: number, singular: string, plural: string) => `${numero(quantas)} ${quantas === 1 ? singular : plural}`;

/** O que se diz de cada mídia concluída, no singular e no plural. */
const FEITAS: Record<Midia, [string, string]> = {
  filme: ["assistido", "assistidos"],
  serie: ["concluída", "concluídas"],
  livro: ["lido", "lidos"],
  jogo: ["finalizado", "finalizados"],
};

/** "assistido" ou "assistidos", conforme a mídia. */
export const feitas = (quantas: number, midia: Midia) => FEITAS[midia][quantas === 1 ? 0 : 1];

/** "obras concluídas", ou "filmes assistidos" com uma mídia escolhida, sem o número, que a tela mostra maior. */
export function oQueForamConcluidas(quantas: number, midia: Midia | null): string {
  if (midia === null) return quantas === 1 ? "obra concluída" : "obras concluídas";
  return `${quantas === 1 ? nomeDaMidia(midia) : nomeDoLugar(midia).toLowerCase()} ${feitas(quantas, midia)}`;
}

/** "nota média 3,8", ou "sem nota". */
export function notaMedia(media: number | null): string {
  return media === null ? "sem nota" : `nota média ${notaNaCapa(media)}`;
}

/**
 * O detalhe de uma mídia: os episódios das séries, as páginas dos livros e, em filmes e jogos, quantos são do
 * ano de agora. Num ano escolhido, filme e jogo só têm o número, que a tela já mostra: null.
 */
export function detalheDaMidia(
  midia: Midia,
  { periodo, progresso, anoDeAgora, noAnoDeAgora }: { periodo: Periodo; progresso: ProgressoLido; anoDeAgora: number; noAnoDeAgora: number },
): string | null {
  if (midia === "livro") return progresso.paginas === 0 ? "sem páginas registradas" : contar(progresso.paginas, "página", "páginas");
  if (midia === "serie") return progresso.episodios === 0 ? "sem episódios registrados" : contar(progresso.episodios, "episódio", "episódios");
  return periodo === "sempre" ? `${numero(noAnoDeAgora)} em ${anoDeAgora}` : null;
}

/** "Março de 2024", de um mês como "2024-03". */
export function nomeDoMes(mes: string): string {
  const nome = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long" }).format(new Date(`${mes}-01T12:00:00Z`));
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} de ${mes.slice(0, 4)}`;
}

/** "mar": as três primeiras letras, embaixo da pilha. */
export const mesCurto = (mes: string) => nomeDoMes(mes).slice(0, 3).toLowerCase();

/** "2 filmes, 1 livro", na ordem do Perfil, ou "nenhuma obra". */
export function obrasPorMidia(obras: readonly { midia: Midia }[]): string {
  const partes = MIDIAS_DO_PERFIL.flatMap((midia) => {
    const quantas = obras.filter((obra) => obra.midia === midia).length;
    return quantas === 0 ? [] : [contar(quantas, nomeDaMidia(midia), nomeDoLugar(midia).toLowerCase())];
  });
  return partes.join(", ") || "nenhuma obra";
}

/** O que se lê embaixo do nome do mês aberto. */
export function resumoDoMes(obras: readonly { midia: Midia }[], midia: Midia | null): string {
  if (obras.length > 0) return obrasPorMidia(obras);
  return midia === null ? "Nenhuma obra neste mês" : `Nada de ${nomeDoLugar(midia).toLowerCase()} neste mês`;
}

/** "Filmes, em 2026" ou "Todas as mídias, desde sempre". */
export function nomeDoRecorte(midia: Midia | null, periodo: Periodo): string {
  return `${midia === null ? "Todas as mídias" : nomeDoLugar(midia)}, ${periodo === "sempre" ? "desde sempre" : `em ${periodo}`}`;
}

/** "1 obra" ou "2.400 obras". */
export const quantasObras = (quantas: number) => contar(quantas, "obra", "obras");

/** A nota de 1 a 10 em estrelas, curta: "3,5" ou "4". */
export const notaCurta = (nota: number) => (nota / 2).toLocaleString("pt-BR");

const NOMES_DOS_STATUS: Record<StatusDoItem, string> = {
  concluido: "Concluídas",
  em_andamento: "Em andamento",
  quero: "Na lista",
  pausado: "Pausadas",
  abandonado: "Abandonadas",
};

/** Cada status com o número de títulos nele, das concluídas às abandonadas. */
export function linhasDosStatus(status: Record<StatusDoItem, number>): { status: StatusDoItem; nome: string; quantas: number }[] {
  return (Object.keys(NOMES_DOS_STATUS) as StatusDoItem[]).map((cada) => ({ status: cada, nome: NOMES_DOS_STATUS[cada], quantas: status[cada] }));
}
