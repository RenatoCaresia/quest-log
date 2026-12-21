import { nomeDoStatus, type StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";
import { lerCaderno, type Caderno, type Evento, type Registro } from "./registros";

export type DiarioDaConta = Omit<Caderno, "repeticoes"> & { versao: number; importados: string[] };
export const inicial: DiarioDaConta = { versao: 0, escolha: "", registros: [], eventos: [], importados: [] };
export type Mudanca =
  | { acao: "guardar"; registro: Registro; novo: boolean }
  | { acao: "excluir"; id: string }
  | { acao: "escolher"; escolha: string }
  | { acao: "importar"; texto: string };

export type Atividade = { dia: string } & (
  | { status: StatusDoItem }
  | { pagina: number; total: number | null }
  | { temporada: number; episodio: number }
  | { nota: number }
);
export type DadosDaFicha = { diario: DiarioDaConta; atividades: Atividade[]; repeticoes: string[] };

export function descrever(atividade: Atividade, midia: Midia): Evento {
  const { dia } = atividade;
  if ("status" in atividade) return { dia, chave: "status", texto: nomeDoStatus(atividade.status, midia) };
  if ("nota" in atividade) {
    const estrelas = (atividade.nota / 2).toLocaleString("pt-BR");
    return { dia, chave: "nota", texto: "Avaliei com " + estrelas + (atividade.nota === 2 ? " estrela" : " estrelas") };
  }
  const texto = "pagina" in atividade
    ? "Página " + atividade.pagina.toLocaleString("pt-BR") + (atividade.total ? " de " + atividade.total.toLocaleString("pt-BR") : "")
    : "T" + atividade.temporada + " E" + atividade.episodio;
  return { dia, chave: "progresso", texto };
}

function ordenar(registros: Registro[]) {
  return registros.sort((a, b) => b.dia.localeCompare(a.dia));
}

/** Junta somente o conteúdo do aparelho que a pessoa escolheu importar. As sessões já estão
 * no banco, inclusive o Desfazer. Reimportar uma cópia antiga não ressuscita uma exclusão. */
function importar(atual: DiarioDaConta, texto: string): DiarioDaConta {
  const local = lerCaderno(texto);
  const ids = new Set(atual.importados);
  const registros = [...atual.registros];
  for (const r of local.registros) {
    if (ids.has(r.id)) continue;
    if (registros.some((salvo) => salvo.id === r.id)) throw Error("registro-repetido");
    registros.push(r);
    ids.add(r.id);
  }
  const chave = (e: Evento) => JSON.stringify([e.chave, e.dia, e.texto]);
  const vistos = new Set(atual.eventos.map(chave));
  const eventos = [...atual.eventos];
  for (const e of local.eventos) {
    if (!vistos.has(chave(e))) eventos.push(e);
    vistos.add(chave(e));
  }
  return { ...atual, escolha: atual.escolha || local.escolha, registros: ordenar(registros), eventos, importados: [...ids] };
}

export function aplicar(atual: DiarioDaConta, mudanca: Mudanca): DiarioDaConta {
  const base = { ...atual, versao: atual.versao + 1 };
  switch (mudanca.acao) {
    case "importar": return importar(base, mudanca.texto);
    case "escolher": return { ...base, escolha: mudanca.escolha };
    case "excluir": return { ...base, registros: atual.registros.filter((r) => r.id !== mudanca.id) };
    case "guardar": {
      const { registro, novo } = mudanca;
      const demais = atual.registros.filter((r) => r.id !== registro.id);
      if (novo !== (demais.length === atual.registros.length)) throw Error("registro-desatualizado");
      return { ...base, registros: ordenar([registro, ...demais]) };
    }
    default: throw Error("acao-invalida");
  }
}
