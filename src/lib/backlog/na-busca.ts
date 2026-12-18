// Adicionar pela busca, do lado da tela (QL-03, docs/features/ql-03-adicionar.feature): a capa
// responde na hora, o servidor confirma depois, e o aviso traz o "Desfazer" por 5 segundos.
// Sem React, para testar com um relógio de mentira.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { agendarDeVerdade, type Agendar } from "@/lib/busca/espera";
import type { NoBacklogDaBusca } from "@/lib/busca/rota";
import { deuMaisQueOXpDoTitulo } from "@/lib/progressao/comemoracao";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { progressoDoCard } from "@/lib/progresso/tela";
import type { RespostaDeAdicionar } from "./adicionar";
import { gravacoesDoBacklog } from "./gravacoes";
import type { ItemDoBacklog } from "./lista";

/** Quanto tempo o aviso com o "Desfazer" fica na tela (decisão da QL-03). */
export const TEMPO_DO_AVISO = 5000;

/** O título entrou ou mudou de status; o XP chega depois, com a resposta do servidor. */
type AvisoDeQueDeuCerto = { tipo: "adicionado" | "mudou"; resultado: ResultadoDaBusca; status: StatusDoItem; xp: MudancaDeXp | null };

export type AvisoDoBacklog =
  | AvisoDeQueDeuCerto
  | { tipo: "nao_adicionou"; resultado: ResultadoDaBusca; status: StatusDoItem }
  | { tipo: "nao_desfez" | "nao_mudou"; resultado: ResultadoDaBusca };

/** O que a comemoração da ficha mostra por cima da Busca (decidido em 17/12/2026). */
export type ComemoracaoNaBusca = { resultado: ResultadoDaBusca; status: StatusDoItem; xp: MudancaDeXp };

export type EstadoDoBacklog = {
  /** O que mudou nesta tela, por id do resultado: o status novo, ou null se saiu do backlog. */
  marcas: Record<string, StatusDoItem | null>;
  aviso: AvisoDoBacklog | null;
  /** A primeira está na tela; as outras esperam a vez. */
  comemoracoes: readonly ComemoracaoNaBusca[];
};

export const NADA_MUDOU: EstadoDoBacklog = { marcas: {}, aviso: null, comemoracoes: [] };

/** As ações do servidor (no app, Server Actions; nos testes, de mentira). */
export type AcoesDoBacklog = {
  adicionar: (resultado: ResultadoDaBusca, status: StatusDoItem) => Promise<RespostaDeAdicionar>;
  mudar: (idNaFonte: string, para: StatusDoItem) => Promise<{ erro?: string; xp?: MudancaDeXp }>;
  tirar: (idNaFonte: string) => Promise<boolean>;
};

/** As marcas sem a de um item: a capa volta a mostrar o que a busca disse. */
function semAMarca(marcas: EstadoDoBacklog["marcas"], id: string): EstadoDoBacklog["marcas"] {
  const copia = { ...marcas };
  delete copia[id];
  return copia;
}

type Opcoes = {
  acoes: AcoesDoBacklog;
  aoMudar: (estado: EstadoDoBacklog) => void;
  /** O XP total mudou: o nível, que aparece em outros lugares da tela, precisa ser pedido de novo. */
  aoMudarOXp?: () => void;
  agendar?: Agendar;
  /** Onde os links para o Backlog veem o que ainda está a caminho do servidor. */
  gravacoes?: typeof gravacoesDoBacklog;
};

export function criarBacklogDaBusca({ acoes, aoMudar, aoMudarOXp, agendar = agendarDeVerdade, gravacoes = gravacoesDoBacklog }: Opcoes) {
  let estado = NADA_MUDOU;
  let cancelarRelogio = () => {};
  // A última gravação de cada item: a seguinte espera ela terminar.
  const gravando = new Map<string, Promise<unknown>>();

  // Os que deram XP nesta tela: tirar um deles muda o nível de novo.
  const deramXp = new Set<string>();

  function mudar(novo: Partial<EstadoDoBacklog>) {
    estado = { ...estado, ...novo };
    aoMudar(estado);
    if ("aviso" in novo || "comemoracoes" in novo) reiniciarRelogio();
  }

  function marcar(id: string, status: StatusDoItem | null) {
    return { ...estado.marcas, [id]: status };
  }

  /** O aviso de que deu certo some sozinho, menos atrás da comemoração; o de falha fica até a próxima ação. */
  function reiniciarRelogio() {
    cancelarRelogio();
    if (!deuCerto(estado.aviso) || estado.comemoracoes.length > 0) return;
    cancelarRelogio = agendar(() => mudar({ aviso: null }), TEMPO_DO_AVISO);
  }

  /** Grava depois do que já estiver a caminho para o mesmo item: tirar antes de ele entrar não apagaria nada. */
  function naVez<T>(id: string, gravar: () => Promise<T>): Promise<T> {
    const anterior = gravando.get(id);
    const pedido = gravacoes.acompanhar(anterior ? anterior.then(gravar, gravar) : gravar());
    gravando.set(id, pedido);
    return pedido;
  }

  /** O XP que chegou: no próprio aviso ou, com mais alguma coisa junto, na comemoração. */
  function contarOXp(tipo: AvisoDeQueDeuCerto["tipo"], resultado: ResultadoDaBusca, status: StatusDoItem, xp: MudancaDeXp | undefined) {
    if (!xp || xp.depois === xp.antes) return;
    deramXp.add(resultado.id);
    aoMudarOXp?.();
    // O XP só saiu, ou a pessoa já desfez ou mudou de novo: não há o que contar.
    if (xp.depois < xp.antes || estado.marcas[resultado.id] !== status) return;
    if (deuMaisQueOXpDoTitulo(xp)) return mudar({ comemoracoes: [...estado.comemoracoes, { resultado, status, xp }] });
    if (estado.aviso && estado.aviso.resultado.id !== resultado.id) return;
    mudar({ aviso: { tipo, resultado, status, xp } });
  }

  return {
    adicionar(resultado: ResultadoDaBusca, status: StatusDoItem = "quero") {
      const { id } = resultado;
      // Um toque duplo: o primeiro já marcou a capa.
      if (estado.marcas[id]) return;
      mudar({ marcas: marcar(id, status), aviso: { tipo: "adicionado", resultado, status, xp: null } });
      // Sem conexão, a própria chamada ao servidor falha: conta como "falhou".
      void naVez(id, () => acoes.adicionar(resultado, status))
        .catch((): RespostaDeAdicionar => ({ resultado: "falhou" }))
        .then((resposta) => {
          if (resposta.resultado === "falhou") {
            mudar({ marcas: semAMarca(estado.marcas, id), aviso: { tipo: "nao_adicionou", resultado, status } });
          } else if (resposta.resultado === "ja_estava") {
            // Não entrou agora: o aviso de que entrou seria mentira, e o Desfazer apagaria o antigo.
            mudar({ marcas: marcar(id, resposta.status ?? "quero"), aviso: null });
          } else contarOXp("adicionado", resultado, status, resposta.xp);
        });
    },
    /** Muda o status de um título que já está no backlog, sem sair da Busca. */
    trocar(resultado: ResultadoDaBusca, de: StatusDoItem, para: StatusDoItem) {
      const { id } = resultado;
      mudar({ marcas: marcar(id, para), aviso: { tipo: "mudou", resultado, status: para, xp: null } });
      void naVez(id, () => acoes.mudar(id, para))
        .catch(() => ({ erro: "sem conexão", xp: undefined }))
        .then((resposta) => {
          if (!resposta.erro) return contarOXp("mudou", resultado, para, resposta.xp);
          if (estado.marcas[id] === para) mudar({ marcas: marcar(id, de), aviso: { tipo: "nao_mudou", resultado } });
        });
    },
    /** Fecha a comemoração da vez. O aviso, que esperava por ela, ganha os 5 segundos dele. */
    fecharComemoracao() {
      mudar({ comemoracoes: estado.comemoracoes.slice(1) });
    },
    /** O mouse ou o foco entraram no aviso: ele não some enquanto estiverem lá (WCAG 2.2.1). */
    segurarAviso() {
      cancelarRelogio();
    },
    /** Saíram: o aviso ganha de novo os 5 segundos inteiros. */
    soltarAviso() {
      reiniciarRelogio();
    },
    fecharAviso() {
      mudar({ aviso: null });
    },
    /**
     * A busca acabou de ser pedida de novo, na volta da ficha: o que ela diz do backlog é mais
     * novo que o marcado aqui. Com uma gravação a caminho, a marca ainda vale.
     */
    esquecerMarcas() {
      if (!gravacoes.pendente()) mudar({ marcas: {} });
    },
    desfazer() {
      if (estado.aviso?.tipo !== "adicionado") return;
      const { resultado, status } = estado.aviso;
      const { id } = resultado;
      mudar({ marcas: marcar(id, null), aviso: null });
      void naVez(id, () => acoes.tirar(id))
        .catch(() => false)
        .then((tirou) => {
          if (!tirou) mudar({ marcas: marcar(id, status), aviso: { tipo: "nao_desfez", resultado } });
          else if (deramXp.delete(id)) aoMudarOXp?.();
        });
    },
  };
}

/** O aviso de que o título entrou ou mudou, e não o de uma falha. */
export function deuCerto(aviso: AvisoDoBacklog | null): aviso is AvisoDeQueDeuCerto {
  return aviso?.tipo === "adicionado" || aviso?.tipo === "mudou";
}

/** O status e o progresso que a busca leva à tela, pelo id; o progresso, nos mesmos status da ficha. */
export function backlogDaBusca(itens: readonly Pick<ItemDoBacklog, "id" | "status" | "progresso">[]): NoBacklogDaBusca {
  const doBacklog: NoBacklogDaBusca = { noBacklog: {}, progressos: {} };
  for (const item of itens) {
    doBacklog.noBacklog[item.id] = item.status;
    const progresso = progressoDoCard(item);
    if (progresso) doBacklog.progressos[item.id] = progresso;
  }
  return doBacklog;
}

/** O status que a capa mostra: o que mudou nesta tela vale mais que o que a busca disse. */
export function statusNaTela(
  id: string,
  daBusca: Record<string, StatusDoItem> | undefined,
  marcas: EstadoDoBacklog["marcas"],
): StatusDoItem | null {
  if (id in marcas) return marcas[id];
  return daBusca?.[id] ?? null;
}
