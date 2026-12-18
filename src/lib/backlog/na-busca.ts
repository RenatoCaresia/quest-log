// Adicionar pela busca, do lado da tela (QL-03, docs/features/ql-03-adicionar.feature): a capa
// responde na hora, o servidor confirma depois, e o aviso traz o "Desfazer" por 5 segundos.
// Sem React, para testar com um relógio de mentira.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { agendarDeVerdade, type Agendar } from "@/lib/busca/espera";
import type { NoBacklogDaBusca } from "@/lib/busca/rota";
import { progressoDoCard } from "@/lib/progresso/tela";
import type { ResultadoDeAdicionar } from "./adicionar";
import { gravacoesDoBacklog } from "./gravacoes";
import type { ItemDoBacklog } from "./lista";

/** Quanto tempo o aviso com o "Desfazer" fica na tela (decisão da QL-03). */
export const TEMPO_DO_AVISO = 5000;

export type AvisoDoBacklog =
  | { tipo: "adicionado"; resultado: ResultadoDaBusca }
  | { tipo: "nao_adicionou"; resultado: ResultadoDaBusca }
  | { tipo: "nao_desfez"; resultado: ResultadoDaBusca };

export type EstadoDoBacklog = {
  /** O que mudou nesta tela, por id do resultado: o status novo, ou null se saiu do backlog. */
  marcas: Record<string, StatusDoItem | null>;
  aviso: AvisoDoBacklog | null;
};

/** As ações do servidor (no app, Server Actions; nos testes, de mentira). */
export type AcoesDoBacklog = {
  adicionar: (resultado: ResultadoDaBusca) => Promise<{ resultado: ResultadoDeAdicionar; status?: StatusDoItem }>;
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
  agendar?: Agendar;
  /** Onde os links para o Backlog veem o que ainda está a caminho do servidor. */
  gravacoes?: typeof gravacoesDoBacklog;
};

export function criarBacklogDaBusca({ acoes, aoMudar, agendar = agendarDeVerdade, gravacoes = gravacoesDoBacklog }: Opcoes) {
  let estado: EstadoDoBacklog = { marcas: {}, aviso: null };
  let cancelarRelogio = () => {};
  // O pedido de adicionar de cada item, para o Desfazer esperar ele terminar.
  const adicionando = new Map<string, Promise<unknown>>();

  function mudar(novo: Partial<EstadoDoBacklog>) {
    estado = { ...estado, ...novo };
    aoMudar(estado);
    if ("aviso" in novo) reiniciarRelogio();
  }

  /** O aviso de que entrou some sozinho; o de falha fica até a próxima ação. */
  function reiniciarRelogio() {
    cancelarRelogio();
    if (estado.aviso?.tipo !== "adicionado") return;
    cancelarRelogio = agendar(() => mudar({ aviso: null }), TEMPO_DO_AVISO);
  }

  return {
    adicionar(resultado: ResultadoDaBusca) {
      // Um toque duplo: o primeiro já marcou a capa.
      if (estado.marcas[resultado.id]) return;
      mudar({ marcas: { ...estado.marcas, [resultado.id]: "quero" }, aviso: { tipo: "adicionado", resultado } });
      const pedido = (async () => {
        // Sem conexão, a própria chamada ao servidor falha: conta como "falhou".
        const resposta = await gravacoes.acompanhar(acoes.adicionar(resultado)).catch(() => ({ resultado: "falhou" as const }));
        if (resposta.resultado === "falhou") {
          mudar({ marcas: semAMarca(estado.marcas, resultado.id), aviso: { tipo: "nao_adicionou", resultado } });
        }
        if (resposta.resultado === "ja_estava") {
          // Não entrou agora: o aviso "entrou como Quero" seria mentira, e o Desfazer apagaria o antigo.
          mudar({ marcas: { ...estado.marcas, [resultado.id]: resposta.status ?? "quero" }, aviso: null });
        }
      })();
      adicionando.set(resultado.id, pedido);
    },
    trocar(resultado: ResultadoDaBusca, de: StatusDoItem, para: StatusDoItem) {
      void [resultado, de, para];
    },
    fecharComemoracao() {},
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
      const { resultado } = estado.aviso;
      mudar({ marcas: { ...estado.marcas, [resultado.id]: null }, aviso: null });
      void (async () => {
        // Tirar antes de o item entrar não apagaria nada, e ele ficaria no backlog.
        await adicionando.get(resultado.id);
        const tirou = await gravacoes.acompanhar(acoes.tirar(resultado.id)).catch(() => false);
        if (!tirou) mudar({ marcas: { ...estado.marcas, [resultado.id]: "quero" }, aviso: { tipo: "nao_desfez", resultado } });
      })();
    },
  };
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
