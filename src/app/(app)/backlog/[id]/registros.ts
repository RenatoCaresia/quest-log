import { diaDoStatus, dataVale } from "@/domain/backlog/data-do-status";
import { nomeDoStatus } from "@/domain/backlog/status";
import { diaNoFuso } from "@/domain/datas";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { textoDoProgresso } from "@/lib/progresso/tela";

export const TIPOS = ["Memória", "Citação", "Anotação"] as const;
export const LOCAIS = ["Cinema", "Streaming", "Em casa", "Sessão ao ar livre", "Outro"];
export const FORMATOS = ["Físico", "Digital", "Audiolivro"];

export type Registro = { id: string; dia: string; tipo: string; texto: string; onde: string };
export type Evento = { dia: string; texto: string; chave: string };
export type Caderno = { escolha: string; registros: Registro[]; eventos: Evento[]; repeticoes: string[] };
export const vazio: Caderno = { escolha: "", registros: [], eventos: [], repeticoes: [] };

export function chaveDaFicha(conta: string, item: Pick<ItemDoBacklog, "id" | "adicionadoEm">) {
  return JSON.stringify(["quest-log:ficha:1", conta, item.id, item.adicionadoEm]);
}

export function lerCaderno(texto: string | null): Caderno {
  if (texto === null) return vazio;
  const valor: Caderno = JSON.parse(texto);
  const dia = (s: string) => typeof s === "string" && dataVale(s, "9999-12-31");
  if (
    typeof valor.escolha !== "string" ||
    !Array.isArray(valor.registros) || !valor.registros.every((r) =>
      dia(r.dia) && [r.id, r.texto, r.onde].every((s) => typeof s === "string") && TIPOS.some((t) => t === r.tipo)) ||
    !Array.isArray(valor.eventos) || !valor.eventos.every((e) => dia(e.dia) && typeof e.texto === "string" && typeof e.chave === "string") ||
    !Array.isArray(valor.repeticoes) || !valor.repeticoes.every(dia)
  ) throw new Error("Não foi possível ler os registros.");
  return valor;
}

export function contexto(item: ItemDoBacklog, escolha: string) {
  const p = item.progresso;
  if ((p?.midia === "livro" && p.pagina) || (p?.midia === "serie" && p.onde)) return textoDoProgresso(p);
  return item.midia === "filme" ? escolha : "";
}

function situacao(item: ItemDoBacklog, fuso: string): Evento {
  return {
    dia: diaDoStatus(item, fuso),
    texto: item.status === "quero" ? "Na lista" : nomeDoStatus(item.status, item.midia),
    chave: "status:" + item.statusDesde,
  };
}

/** Só compara respostas confirmadas pelo servidor. A data editada substitui a do mesmo status. */
export function acompanhar(caderno: Caderno, antes: ItemDoBacklog, item: ItemDoBacklog, fuso: string, hoje: string): Caderno {
  const eventos = [...caderno.eventos];
  if (antes.status !== item.status && antes.status !== "quero") eventos.unshift(situacao(antes, fuso));
  const onde = contexto(item, "");
  if (onde && onde !== contexto(antes, "")) eventos.unshift({ chave: "progresso", dia: hoje, texto: onde });
  if (item.nota && item.nota !== antes.nota) {
    const estrelas = (item.nota / 2).toLocaleString("pt-BR");
    eventos.unshift({ chave: "nota", dia: hoje, texto: "Avaliei com " + estrelas + (item.nota === 2 ? " estrela" : " estrelas") });
  }
  return eventos.length === caderno.eventos.length ? caderno : { ...caderno, eventos };
}

export function historico(caderno: Caderno, item: ItemDoBacklog, fuso: string) {
  const deNovo = { livro: "Li de novo", jogo: "Joguei de novo", filme: "Assisti de novo", serie: "Assisti de novo" };
  const adicao = diaNoFuso(new Date(item.adicionadoEm), fuso);
  const atual = situacao(item, fuso);
  return [
    ...caderno.registros.map((r) => ({ dia: r.dia, texto: r.tipo + " guardada" + (r.onde ? " · " + r.onde : "") })),
    ...caderno.repeticoes.map((dia) => ({ dia, texto: deNovo[item.midia] })),
    ...caderno.eventos.filter((e) => e.chave !== atual.chave),
    ...(item.status === "quero" && atual.dia === adicao ? [] : [atual]),
    { dia: adicao, texto: "Adicionei à lista" },
  ].sort((a, b) => b.dia.localeCompare(a.dia));
}

export function ritmoDaLeitura(pagina: number, total: number, inicio: string, hoje: string) {
  const dias = 1 + (Date.parse(hoje) - Date.parse(inicio)) / 86400000;
  if (dias < 1 || !Number.isFinite(dias) || pagina <= 0 || total <= pagina) return null;
  const media = pagina / dias;
  return { media: media.toLocaleString("pt-BR", { maximumFractionDigits: 1 }), dias: Math.ceil((total - pagina) / media) };
}
